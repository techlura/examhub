-- TECHLURA ExamHub Migration 0010: Phase 7 Monetization, Atomic Payment Verification,
-- Subscription Lifecycle Tracking, Plan Visibility, Price Snapshots & Automated Expiry Sweep.
-- Strictly additive & idempotent. Preserves all existing TECHLURA Portal & ExamHub data.

-- 1. Extend examhub_plans with visibility flag (preserves existing custom prices & active states)
ALTER TABLE public.examhub_plans
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. Extend examhub_orders with immutable plan & price snapshots captured at purchase time
ALTER TABLE public.examhub_orders
  ADD COLUMN IF NOT EXISTS plan_name_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS plan_code_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS duration_days_snapshot INTEGER,
  ADD COLUMN IF NOT EXISTS price_inr_snapshot INTEGER;

UPDATE public.examhub_orders o
SET
  plan_name_snapshot = COALESCE(o.plan_name_snapshot, p.name),
  plan_code_snapshot = COALESCE(o.plan_code_snapshot, p.code),
  duration_days_snapshot = COALESCE(o.duration_days_snapshot, p.duration_days),
  price_inr_snapshot = COALESCE(o.price_inr_snapshot, o.amount_inr)
FROM public.examhub_plans p
WHERE o.plan_id = p.id
  AND (
    o.plan_name_snapshot IS NULL
    OR o.plan_code_snapshot IS NULL
    OR o.price_inr_snapshot IS NULL
  );

-- 3. Extend examhub_payments with plan reference, student payment date, submitted amount & subscription link
ALTER TABLE public.examhub_payments
  ADD COLUMN IF NOT EXISTS plan_id UUID REFERENCES public.examhub_plans(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS payment_date DATE,
  ADD COLUMN IF NOT EXISTS submitted_amount_inr INTEGER,
  ADD COLUMN IF NOT EXISTS subscription_id UUID;

CREATE INDEX IF NOT EXISTS idx_examhub_payments_tx_ref_lower
  ON public.examhub_payments(lower(transaction_reference), status);

CREATE INDEX IF NOT EXISTS idx_examhub_payments_plan_status
  ON public.examhub_payments(plan_id, status, created_at DESC);

-- 4. Extend examhub_subscriptions with full audit/purchase/renewal traceability & idempotent payment_id uniqueness
ALTER TABLE public.examhub_subscriptions
  ADD COLUMN IF NOT EXISTS payment_id UUID REFERENCES public.examhub_payments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES public.examhub_orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS purchased_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS activated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS renewed_from_subscription_id UUID REFERENCES public.examhub_subscriptions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS amount_paid_inr INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS idx_examhub_subscriptions_unique_payment
  ON public.examhub_subscriptions(payment_id)
  WHERE payment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_examhub_subscriptions_active_expiry
  ON public.examhub_subscriptions(status, expires_at)
  WHERE status = 'active';

-- 5. Deduplication helper index on notifications for lifecycle alerts
ALTER TABLE public.examhub_notifications
  ADD COLUMN IF NOT EXISTS event_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_examhub_notifications_user_event_key
  ON public.examhub_notifications(user_id, event_key)
  WHERE event_key IS NOT NULL;

-- 6. Server-side Subscription Expiry Sweep (safe for cron or scheduled trigger; never deletes historical records)
CREATE OR REPLACE FUNCTION public.examhub_expire_elapsed_subscriptions()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub RECORD;
  v_expired_subs INTEGER := 0;
  v_expired_access INTEGER := 0;
BEGIN
  FOR v_sub IN
    SELECT s.id, s.user_id, s.product_id, COALESCE(p.name, 'Subscription') AS plan_name
    FROM public.examhub_subscriptions s
    LEFT JOIN public.examhub_plans p ON p.id = s.plan_id
    WHERE s.status = 'active'
      AND s.expires_at IS NOT NULL
      AND s.expires_at <= NOW()
  LOOP
    UPDATE public.examhub_subscriptions
    SET status = 'expired'
    WHERE id = v_sub.id AND status = 'active';

    v_expired_subs := v_expired_subs + 1;

    -- Disable product access only if no other active unexpired subscription exists for that product
    IF NOT EXISTS (
      SELECT 1
      FROM public.examhub_subscriptions s2
      WHERE s2.user_id = v_sub.user_id
        AND s2.product_id = v_sub.product_id
        AND s2.status = 'active'
        AND (s2.expires_at IS NULL OR s2.expires_at > NOW())
    ) THEN
      UPDATE public.examhub_product_access
      SET is_active = FALSE
      WHERE user_id = v_sub.user_id
        AND product_id = v_sub.product_id
        AND is_active = TRUE;

      v_expired_access := v_expired_access + 1;
    END IF;

    INSERT INTO public.examhub_notifications (user_id, title, message, category, event_key)
    VALUES (
      v_sub.user_id,
      'Subscription Expired',
      'Your ' || v_sub.plan_name || ' subscription has expired. Renew anytime to restore paid test access while keeping your exam history.',
      'subscription',
      'sub_expired_' || v_sub.id::text
    )
    ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;
  END LOOP;

  -- Safety net: disable any stale product_access whose expires_at elapsed
  UPDATE public.examhub_product_access
  SET is_active = FALSE
  WHERE is_active = TRUE
    AND expires_at IS NOT NULL
    AND expires_at <= NOW();

  RETURN jsonb_build_object(
    'expiredSubscriptions', v_expired_subs,
    'deactivatedProductAccess', v_expired_access
  );
END;
$$;

-- 7. Atomic Payment Verification & Subscription Activation RPC (prevents concurrent double-approval)
CREATE OR REPLACE FUNCTION public.examhub_verify_payment_atomic(
  p_payment_id UUID,
  p_admin_id UUID,
  p_decision TEXT,
  p_rejection_reason TEXT DEFAULT NULL,
  p_admin_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment public.examhub_payments%ROWTYPE;
  v_order public.examhub_orders%ROWTYPE;
  v_plan public.examhub_plans%ROWTYPE;
  v_existing_sub public.examhub_subscriptions%ROWTYPE;
  v_new_sub_id UUID;
  v_now TIMESTAMPTZ := NOW();
  v_base_time TIMESTAMPTZ;
  v_duration_days INTEGER;
  v_expires_at TIMESTAMPTZ;
  v_plan_name TEXT;
BEGIN
  IF p_decision NOT IN ('verified', 'rejected') THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'Invalid decision value');
  END IF;

  -- Row-level lock prevents concurrent double-verification race conditions
  SELECT * INTO v_payment
  FROM public.examhub_payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 404, 'error', 'Payment record not found');
  END IF;

  IF v_payment.status <> 'pending' THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 409, 'error', 'Payment is already ' || v_payment.status);
  END IF;

  SELECT * INTO v_order FROM public.examhub_orders WHERE id = v_payment.order_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'Linked order missing');
  END IF;

  SELECT * INTO v_plan FROM public.examhub_plans WHERE id = COALESCE(v_payment.plan_id, v_order.plan_id);
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'Linked plan missing');
  END IF;

  IF p_decision = 'rejected' THEN
    IF NULLIF(trim(COALESCE(p_rejection_reason, '')), '') IS NULL THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'Rejection reason is required');
    END IF;

    UPDATE public.examhub_payments
    SET
      status = 'rejected',
      verified_by = p_admin_id,
      verified_at = v_now,
      rejection_reason = trim(p_rejection_reason),
      admin_notes = NULLIF(trim(COALESCE(p_admin_notes, '')), '')
    WHERE id = p_payment_id AND status = 'pending';

    UPDATE public.examhub_orders
    SET status = 'rejected'
    WHERE id = v_order.id;

    INSERT INTO public.examhub_notifications (user_id, title, message, category, event_key)
    VALUES (
      v_payment.user_id,
      'Payment Verification Rejected',
      'Payment (' || v_payment.transaction_reference || ') was rejected: ' || trim(p_rejection_reason),
      'payment',
      'pay_rejected_' || p_payment_id::text
    )
    ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;

    INSERT INTO public.examhub_audit_logs (actor_id, action, target_type, target_id, metadata)
    VALUES (
      p_admin_id,
      'payment_rejected',
      'payment',
      p_payment_id::text,
      jsonb_build_object(
        'orderId', v_order.id,
        'txRef', v_payment.transaction_reference,
        'reason', trim(p_rejection_reason)
      )
    );

    RETURN jsonb_build_object('ok', TRUE, 'status', 'rejected');
  END IF;

  -- Approval path: verify amount integrity & duplicate verified transaction references
  IF COALESCE(v_payment.submitted_amount_inr, v_payment.amount_inr) <> v_order.amount_inr THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'httpStatus', 409,
      'error', 'Payment amount does not match the order price snapshot'
    );
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.examhub_payments
    WHERE lower(transaction_reference) = lower(v_payment.transaction_reference)
      AND status = 'verified'
      AND id <> p_payment_id
  ) THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'httpStatus', 409,
      'error', 'Duplicate transaction reference already verified'
    );
  END IF;

  v_duration_days := COALESCE(v_order.duration_days_snapshot, v_plan.duration_days);
  v_plan_name := COALESCE(v_order.plan_name_snapshot, v_plan.name);

  -- Renewal safety: extend from existing active subscription expiry for the same product
  SELECT * INTO v_existing_sub
  FROM public.examhub_subscriptions
  WHERE user_id = v_payment.user_id
    AND product_id = v_plan.product_id
    AND status = 'active'
    AND (expires_at IS NULL OR expires_at > v_now)
  ORDER BY expires_at DESC NULLS LAST
  LIMIT 1
  FOR UPDATE;

  IF FOUND AND v_existing_sub.expires_at IS NOT NULL AND v_existing_sub.expires_at > v_now THEN
    v_base_time := v_existing_sub.expires_at;
  ELSE
    v_base_time := v_now;
  END IF;

  IF v_duration_days IS NOT NULL AND v_duration_days > 0 THEN
    v_expires_at := v_base_time + make_interval(days => v_duration_days);
  ELSE
    v_expires_at := NULL;
  END IF;

  UPDATE public.examhub_payments
  SET
    status = 'verified',
    verified_by = p_admin_id,
    verified_at = v_now,
    admin_notes = NULLIF(trim(COALESCE(p_admin_notes, '')), '')
  WHERE id = p_payment_id AND status = 'pending';

  UPDATE public.examhub_orders
  SET status = 'paid'
  WHERE id = v_order.id;

  IF FOUND AND v_existing_sub.id IS NOT NULL THEN
    -- Preserve historical record of the previous active cycle cleanly while keeping 1 active cycle per product
    UPDATE public.examhub_subscriptions
    SET status = 'cancelled'
    WHERE id = v_existing_sub.id AND status = 'active';
  END IF;

  INSERT INTO public.examhub_subscriptions (
    user_id,
    plan_id,
    product_id,
    status,
    starts_at,
    expires_at,
    payment_id,
    order_id,
    verified_by,
    purchased_at,
    activated_at,
    renewed_from_subscription_id,
    amount_paid_inr
  )
  VALUES (
    v_payment.user_id,
    v_plan.id,
    v_plan.product_id,
    'active',
    v_now,
    v_expires_at,
    v_payment.id,
    v_order.id,
    p_admin_id,
    v_payment.created_at,
    v_now,
    v_existing_sub.id,
    v_payment.amount_inr
  )
  RETURNING id INTO v_new_sub_id;

  UPDATE public.examhub_payments
  SET subscription_id = v_new_sub_id
  WHERE id = p_payment_id;

  INSERT INTO public.examhub_product_access (
    user_id,
    product_id,
    subscription_id,
    granted_at,
    expires_at,
    is_active
  )
  VALUES (
    v_payment.user_id,
    v_plan.product_id,
    v_new_sub_id,
    v_now,
    v_expires_at,
    TRUE
  )
  ON CONFLICT (user_id, product_id) DO UPDATE
  SET
    subscription_id = EXCLUDED.subscription_id,
    granted_at = EXCLUDED.granted_at,
    expires_at = EXCLUDED.expires_at,
    is_active = TRUE;

  INSERT INTO public.examhub_notifications (user_id, title, message, category, event_key)
  VALUES (
    v_payment.user_id,
    'Payment Approved & Subscription Activated',
    'Your UPI payment (' || v_payment.transaction_reference || ') was verified. ' || v_plan_name || ' is active now.',
    'subscription',
    'sub_activated_' || v_new_sub_id::text
  )
  ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;

  INSERT INTO public.examhub_audit_logs (actor_id, action, target_type, target_id, metadata)
  VALUES (
    p_admin_id,
    'payment_verified',
    'payment',
    p_payment_id::text,
    jsonb_build_object(
      'orderId', v_order.id,
      'subscriptionId', v_new_sub_id,
      'planCode', v_plan.code,
      'amountInr', v_payment.amount_inr,
      'txRef', v_payment.transaction_reference,
      'renewedFrom', v_existing_sub.id
    )
  );

  RETURN jsonb_build_object(
    'ok', TRUE,
    'status', 'verified',
    'subscriptionId', v_new_sub_id,
    'expiresAt', v_expires_at
  );
END;
$$;
