-- TECHLURA ExamHub Migration 0013: Phase 2 Billing Security Hardening
-- Strictly additive & idempotent. Does NOT delete existing payment/order records or drop/recreate tables.
-- Fixes:
--   1. Conditional partial unique indexes preventing duplicate pending payments per order_id
--      and per transaction_reference while preserving legitimate retries after payment rejection.
--   2. Atomic order + coupon reservation RPC (examhub_create_order_atomic) locking coupon rows FOR UPDATE
--      with exact case-insensitive equality (no LIKE/ILIKE wildcards) to prevent concurrent coupon overuse.
--   3. Atomic payment submission RPC (examhub_submit_payment_atomic) locking the order FOR UPDATE,
--      rejecting rejected/cancelled/paid/non-pending_payment orders, and preventing concurrent pending duplicates.
--   4. Restricts RPC execution strictly to service_role (REVOKE ALL FROM PUBLIC, anon, authenticated).

BEGIN;

-- 1. Safely add partial unique indexes on examhub_payments ONLY if no historical pending duplicates exist
--    (Preserves all existing payment rows; rejected/cancelled history never conflicts because WHERE status = 'pending')
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.examhub_payments
    WHERE status = 'pending'
    GROUP BY order_id
    HAVING count(*) > 1
  ) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_examhub_payments_one_pending_per_order
      ON public.examhub_payments(order_id)
      WHERE status = 'pending';
  ELSE
    RAISE NOTICE 'Skipped idx_examhub_payments_one_pending_per_order: duplicate pending payments exist for an order_id.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.examhub_payments
    WHERE status = 'pending'
    GROUP BY lower(transaction_reference)
    HAVING count(*) > 1
  ) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_examhub_payments_pending_tx_ref
      ON public.examhub_payments(lower(transaction_reference))
      WHERE status = 'pending';
  ELSE
    RAISE NOTICE 'Skipped idx_examhub_payments_pending_tx_ref: duplicate pending transaction references exist.';
  END IF;
END $$;

-- 2. Atomic Order + Coupon Reservation RPC (prevents concurrent coupon limit overuse & ILIKE wildcard abuse)
CREATE OR REPLACE FUNCTION public.examhub_create_order_atomic(
  p_user_id UUID,
  p_plan_id UUID,
  p_order_reference TEXT,
  p_coupon_code TEXT DEFAULT NULL,
  p_campaign_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role TEXT := COALESCE(
    NULLIF(current_setting('request.jwt.claim.role', TRUE), ''),
    CASE
      WHEN NULLIF(current_setting('request.jwt.claims', TRUE), '') IS NOT NULL
      THEN current_setting('request.jwt.claims', TRUE)::jsonb ->> 'role'
      ELSE ''
    END,
    ''
  );
  v_plan public.examhub_plans%ROWTYPE;
  v_coupon public.examhub_coupons%ROWTYPE;
  v_campaign public.examhub_campaigns%ROWTYPE;
  v_order public.examhub_orders%ROWTYPE;
  v_clean_coupon TEXT;
  v_campaign_id UUID := NULL;
  v_total_used INTEGER := 0;
  v_user_used INTEGER := 0;
  v_raw_discount INTEGER := 0;
  v_discount_inr INTEGER := 0;
  v_final_inr INTEGER := 0;
  v_coupon_id UUID := NULL;
  v_coupon_snapshot TEXT := NULL;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_jwt_role IN ('anon', 'authenticated') OR current_user IN ('anon', 'authenticated') THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 403, 'error', 'Service authorization required');
  END IF;

  IF p_user_id IS NULL OR p_plan_id IS NULL OR NULLIF(trim(COALESCE(p_order_reference, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'Invalid order request');
  END IF;

  SELECT * INTO v_plan
  FROM public.examhub_plans
  WHERE id = p_plan_id
    AND is_active = TRUE;

  IF NOT FOUND OR COALESCE(v_plan.is_visible, TRUE) = FALSE THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 404, 'error', 'Plan not found or currently unavailable');
  END IF;

  IF v_plan.price_inr <= 0 THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'Free plan is already active for all registered students');
  END IF;

  v_final_inr := v_plan.price_inr;

  -- Validate optional campaignId against active status, start/end date window, and applicable plans
  IF p_campaign_id IS NOT NULL THEN
    SELECT * INTO v_campaign
    FROM public.examhub_campaigns
    WHERE id = p_campaign_id;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 404, 'error', 'Promotional campaign not found.');
    END IF;

    IF NOT v_campaign.is_active THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'This promotional campaign is currently inactive.');
    END IF;

    IF v_campaign.starts_at IS NOT NULL AND v_now < v_campaign.starts_at THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'This promotional campaign has not started yet.');
    END IF;

    IF v_campaign.expires_at IS NOT NULL AND v_now >= v_campaign.expires_at THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'This promotional campaign has expired.');
    END IF;

    IF cardinality(v_campaign.applicable_plan_codes) > 0
       AND NOT (v_plan.code = ANY (v_campaign.applicable_plan_codes)) THEN
      RETURN jsonb_build_object(
        'ok', FALSE,
        'httpStatus', 400,
        'error', 'This promotional campaign does not apply to ' || replace(v_plan.code, '_', ' ') || '.'
      );
    END IF;

    v_campaign_id := v_campaign.id;
  END IF;

  v_clean_coupon := NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), '');

  IF v_clean_coupon IS NOT NULL THEN
    -- Exact upper(code) lookup + FOR UPDATE serializes concurrent checkouts on this coupon
    SELECT * INTO v_coupon
    FROM public.examhub_coupons
    WHERE upper(code) = v_clean_coupon
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 404, 'error', 'Coupon code not found.');
    END IF;

    IF NOT v_coupon.is_active THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'This coupon code is currently inactive.');
    END IF;

    IF v_coupon.starts_at IS NOT NULL AND v_now < v_coupon.starts_at THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'This coupon campaign has not started yet.');
    END IF;

    IF v_coupon.expires_at IS NOT NULL AND v_now >= v_coupon.expires_at THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'This coupon code has expired.');
    END IF;

    IF cardinality(v_coupon.applicable_plan_codes) > 0
       AND NOT (v_plan.code = ANY (v_coupon.applicable_plan_codes)) THEN
      RETURN jsonb_build_object(
        'ok', FALSE,
        'httpStatus', 400,
        'error', 'This coupon does not apply to ' || replace(v_plan.code, '_', ' ') || '.'
      );
    END IF;

    SELECT count(*)::integer INTO v_total_used
    FROM public.examhub_coupon_redemptions
    WHERE coupon_id = v_coupon.id
      AND status IN ('reserved', 'redeemed');

    IF v_coupon.max_total_redemptions IS NOT NULL AND v_total_used >= v_coupon.max_total_redemptions THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 409, 'error', 'This coupon has reached its maximum total redemption limit.');
    END IF;

    SELECT count(*)::integer INTO v_user_used
    FROM public.examhub_coupon_redemptions
    WHERE coupon_id = v_coupon.id
      AND user_id = p_user_id
      AND status IN ('reserved', 'redeemed');

    IF v_user_used >= v_coupon.per_student_limit THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 409, 'error', 'You have already reached the usage limit for this coupon.');
    END IF;

    IF v_coupon.discount_type = 'percentage' THEN
      v_raw_discount := floor((v_plan.price_inr * LEAST(100, GREATEST(0, v_coupon.discount_value))) / 100.0)::integer;
      IF v_coupon.max_discount_inr IS NOT NULL AND v_coupon.max_discount_inr > 0 THEN
        v_raw_discount := LEAST(v_raw_discount, v_coupon.max_discount_inr);
      END IF;
    ELSE
      v_raw_discount := GREATEST(0, v_coupon.discount_value);
    END IF;

    v_discount_inr := GREATEST(0, LEAST(v_raw_discount, GREATEST(0, v_plan.price_inr - 1)));
    v_final_inr := v_plan.price_inr - v_discount_inr;

    IF v_discount_inr <= 0 THEN
      RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'This coupon produces zero eligible discount on the selected plan.');
    END IF;

    v_coupon_id := v_coupon.id;
    v_coupon_snapshot := v_coupon.code;

    IF v_campaign_id IS NULL THEN
      SELECT id INTO v_campaign_id
      FROM public.examhub_campaigns
      WHERE coupon_id = v_coupon.id
        AND is_active = TRUE
        AND (starts_at IS NULL OR starts_at <= v_now)
        AND (expires_at IS NULL OR expires_at > v_now)
        AND (
          cardinality(applicable_plan_codes) = 0
          OR v_plan.code = ANY (applicable_plan_codes)
        )
      LIMIT 1;
    END IF;
  END IF;

  INSERT INTO public.examhub_orders (
    order_reference,
    user_id,
    plan_id,
    amount_inr,
    currency,
    status,
    payment_gateway,
    plan_name_snapshot,
    plan_code_snapshot,
    duration_days_snapshot,
    price_inr_snapshot,
    original_amount_inr,
    discount_amount_inr,
    coupon_id,
    coupon_code_snapshot,
    campaign_id
  )
  VALUES (
    trim(p_order_reference),
    p_user_id,
    v_plan.id,
    v_final_inr,
    'INR',
    'pending_payment',
    'manual_upi',
    v_plan.name,
    v_plan.code,
    v_plan.duration_days,
    v_final_inr,
    v_plan.price_inr,
    v_discount_inr,
    v_coupon_id,
    v_coupon_snapshot,
    v_campaign_id
  )
  RETURNING * INTO v_order;

  IF v_coupon_id IS NOT NULL AND v_discount_inr > 0 THEN
    INSERT INTO public.examhub_coupon_redemptions (
      coupon_id,
      user_id,
      order_id,
      discount_amount_inr,
      status
    )
    VALUES (
      v_coupon_id,
      p_user_id,
      v_order.id,
      v_discount_inr,
      'reserved'
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'order', to_jsonb(v_order),
    'pricingBreakdown', jsonb_build_object(
      'originalAmountInr', v_plan.price_inr,
      'discountAmountInr', v_discount_inr,
      'finalAmountInr', v_final_inr,
      'couponCode', v_coupon_snapshot
    )
  );
END;
$$;

-- 3. Atomic Payment Submission RPC (blocks rejected/cancelled/paid orders & concurrent duplicate pending submissions)
CREATE OR REPLACE FUNCTION public.examhub_submit_payment_atomic(
  p_user_id UUID,
  p_order_id UUID,
  p_plan_id UUID DEFAULT NULL,
  p_amount_paid_inr INTEGER DEFAULT NULL,
  p_payment_date DATE DEFAULT NULL,
  p_transaction_reference TEXT DEFAULT '',
  p_proof_storage_path TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role TEXT := COALESCE(
    NULLIF(current_setting('request.jwt.claim.role', TRUE), ''),
    CASE
      WHEN NULLIF(current_setting('request.jwt.claims', TRUE), '') IS NOT NULL
      THEN current_setting('request.jwt.claims', TRUE)::jsonb ->> 'role'
      ELSE ''
    END,
    ''
  );
  v_order public.examhub_orders%ROWTYPE;
  v_payment public.examhub_payments%ROWTYPE;
  v_existing_tx_status TEXT;
  v_clean_tx_ref TEXT := trim(COALESCE(p_transaction_reference, ''));
BEGIN
  IF v_jwt_role IN ('anon', 'authenticated') OR current_user IN ('anon', 'authenticated') THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 403, 'error', 'Service authorization required');
  END IF;

  IF p_user_id IS NULL OR p_order_id IS NULL OR char_length(v_clean_tx_ref) < 6 THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'Invalid payment submission details');
  END IF;

  -- Serialize concurrent submissions against the same order
  SELECT * INTO v_order
  FROM public.examhub_orders
  WHERE id = p_order_id
    AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 404, 'error', 'Order not found');
  END IF;

  IF v_order.status IN ('paid', 'rejected', 'cancelled') THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'httpStatus', 409,
      'error', 'This order is ' || v_order.status || ' and cannot accept payment submissions. Please start a new order.'
    );
  END IF;

  IF v_order.status <> 'pending_payment' THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'httpStatus', 409,
      'error', 'A payment submission already exists for this order.'
    );
  END IF;

  IF p_plan_id IS NOT NULL AND p_plan_id IS DISTINCT FROM v_order.plan_id THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 400, 'error', 'Selected plan does not match this order.');
  END IF;

  IF p_amount_paid_inr IS NOT NULL AND p_amount_paid_inr <> v_order.amount_inr THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'httpStatus', 400,
      'error', 'Amount paid (₹' || p_amount_paid_inr::text || ') does not match the order price (₹' || v_order.amount_inr::text || ').'
    );
  END IF;

  -- Serialize concurrent duplicate UTR submissions across different orders
  PERFORM pg_advisory_xact_lock(hashtext('examhub_pay_tx:' || lower(v_clean_tx_ref)));

  SELECT status INTO v_existing_tx_status
  FROM public.examhub_payments
  WHERE lower(transaction_reference) = lower(v_clean_tx_ref)
    AND status IN ('pending', 'verified')
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'httpStatus', 409,
      'error',
      CASE
        WHEN v_existing_tx_status = 'verified'
        THEN 'This transaction reference has already been verified.'
        ELSE 'A pending verification request already exists for this transaction reference.'
      END
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.examhub_payments
    WHERE order_id = v_order.id
      AND status IN ('pending', 'verified')
  ) THEN
    RETURN jsonb_build_object('ok', FALSE, 'httpStatus', 409, 'error', 'A payment submission already exists for this order.');
  END IF;

  INSERT INTO public.examhub_payments (
    order_id,
    user_id,
    amount_inr,
    payment_method,
    transaction_reference,
    proof_storage_path,
    status,
    plan_id,
    payment_date,
    submitted_amount_inr
  )
  VALUES (
    v_order.id,
    p_user_id,
    v_order.amount_inr,
    'manual_upi',
    v_clean_tx_ref,
    NULLIF(trim(COALESCE(p_proof_storage_path, '')), ''),
    'pending',
    v_order.plan_id,
    COALESCE(p_payment_date, CURRENT_DATE),
    COALESCE(p_amount_paid_inr, v_order.amount_inr)
  )
  RETURNING * INTO v_payment;

  UPDATE public.examhub_orders
  SET status = 'pending_verification'
  WHERE id = v_order.id;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'payment', to_jsonb(v_payment),
    'order', to_jsonb(v_order)
  );
END;
$$;

-- 4. Lock down execution of both billing RPCs strictly to service_role
REVOKE ALL ON FUNCTION public.examhub_create_order_atomic(UUID, UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.examhub_create_order_atomic(UUID, UUID, TEXT, TEXT, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.examhub_submit_payment_atomic(UUID, UUID, UUID, INTEGER, DATE, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.examhub_submit_payment_atomic(UUID, UUID, UUID, INTEGER, DATE, TEXT, TEXT) TO service_role;

COMMIT;
