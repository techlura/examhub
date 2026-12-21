-- TECHLURA ExamHub Migration 0011: Phase 8 Growth Engine, Referrals, Coupons,
-- Promotional Campaigns, Conversion Funnel Telemetry & Checkout Abandonment.
-- Strictly additive & idempotent. Preserves all Phase 1–7 tables and data.

-- 1. Referral Program Settings (Admin-configurable reward rules)
CREATE TABLE IF NOT EXISTS public.examhub_referral_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reward_amount_inr INTEGER NOT NULL DEFAULT 50 CHECK (reward_amount_inr >= 0 AND reward_amount_inr <= 5000),
  min_purchase_inr INTEGER NOT NULL DEFAULT 99 CHECK (min_purchase_inr >= 0),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.examhub_referral_settings (is_enabled, reward_amount_inr, min_purchase_inr)
SELECT TRUE, 50, 99
WHERE NOT EXISTS (SELECT 1 FROM public.examhub_referral_settings);

-- 2. Unique Referral Codes per Student
CREATE TABLE IF NOT EXISTS public.examhub_referral_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_referral_codes_code_upper
  ON public.examhub_referral_codes(upper(code));

-- 3. Referral Attributions (Strictly 1 referral per referred user/email)
CREATE TABLE IF NOT EXISTS public.examhub_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  referred_email_lower TEXT NOT NULL,
  referred_phone TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'qualified', 'rewarded', 'rejected')),
  qualifying_order_id UUID REFERENCES public.examhub_orders(id) ON DELETE SET NULL,
  qualifying_payment_id UUID REFERENCES public.examhub_payments(id) ON DELETE SET NULL,
  reward_amount_inr INTEGER NOT NULL DEFAULT 0 CHECK (reward_amount_inr >= 0),
  rejection_reason TEXT,
  qualified_at TIMESTAMPTZ,
  rewarded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (referrer_id <> referred_user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_examhub_referrals_email_unique
  ON public.examhub_referrals(lower(referred_email_lower));

CREATE INDEX IF NOT EXISTS idx_examhub_referrals_referrer
  ON public.examhub_referrals(referrer_id, status, created_at DESC);

-- 4. Referral Promotional Credit Ledger (Deduplicated per referral and per verified payment)
CREATE TABLE IF NOT EXISTS public.examhub_referral_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_id UUID NOT NULL UNIQUE REFERENCES public.examhub_referrals(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL UNIQUE REFERENCES public.examhub_payments(id) ON DELETE CASCADE,
  reward_amount_inr INTEGER NOT NULL CHECK (reward_amount_inr >= 0),
  reward_type TEXT NOT NULL DEFAULT 'promotional_credit',
  status TEXT NOT NULL DEFAULT 'credited' CHECK (status IN ('credited', 'redeemed', 'revoked')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_referral_rewards_referrer
  ON public.examhub_referral_rewards(referrer_id, created_at DESC);

-- 5. Coupons
CREATE TABLE IF NOT EXISTS public.examhub_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_inr')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  max_discount_inr INTEGER CHECK (max_discount_inr IS NULL OR max_discount_inr > 0),
  applicable_plan_codes TEXT[] NOT NULL DEFAULT '{}',
  max_total_redemptions INTEGER CHECK (max_total_redemptions IS NULL OR max_total_redemptions > 0),
  per_student_limit INTEGER NOT NULL DEFAULT 1 CHECK (per_student_limit >= 1 AND per_student_limit <= 20),
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_examhub_coupons_code_upper
  ON public.examhub_coupons(upper(code));

-- 6. Coupon Redemptions
CREATE TABLE IF NOT EXISTS public.examhub_coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.examhub_coupons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL UNIQUE REFERENCES public.examhub_orders(id) ON DELETE CASCADE,
  payment_id UUID UNIQUE REFERENCES public.examhub_payments(id) ON DELETE SET NULL,
  discount_amount_inr INTEGER NOT NULL CHECK (discount_amount_inr >= 0),
  status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'redeemed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_coupon_redemptions_lookup
  ON public.examhub_coupon_redemptions(coupon_id, user_id, status);

-- 7. Promotional Campaigns
CREATE TABLE IF NOT EXISTS public.examhub_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  badge_text TEXT,
  applicable_plan_codes TEXT[] NOT NULL DEFAULT '{}',
  coupon_id UUID REFERENCES public.examhub_coupons(id) ON DELETE SET NULL,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  terms_and_conditions TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_campaigns_active
  ON public.examhub_campaigns(is_active, starts_at, expires_at);

-- 8. Extend examhub_orders with immutable coupon & campaign pricing breakdown
ALTER TABLE public.examhub_orders
  ADD COLUMN IF NOT EXISTS coupon_id UUID REFERENCES public.examhub_coupons(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS coupon_code_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS original_amount_inr INTEGER,
  ADD COLUMN IF NOT EXISTS discount_amount_inr INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.examhub_campaigns(id) ON DELETE SET NULL;

-- 9. Privacy-Safe Conversion Funnel Telemetry Events
CREATE TABLE IF NOT EXISTS public.examhub_analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_id TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_name TEXT NOT NULL CHECK (
    event_name IN (
      'landing_viewed',
      'registration_started',
      'registration_completed',
      'pricing_viewed',
      'checkout_started',
      'payment_submitted',
      'payment_approved',
      'subscription_activated'
    )
  ),
  plan_code TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_analytics_events_funnel
  ON public.examhub_analytics_events(event_name, created_at DESC);

-- 10. Attach updated_at triggers
DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'examhub_referral_settings',
    'examhub_referral_codes',
    'examhub_referrals',
    'examhub_referral_rewards',
    'examhub_coupons',
    'examhub_coupon_redemptions',
    'examhub_campaigns'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.examhub_set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- 11. Enable RLS on all new Phase 8 tables
ALTER TABLE public.examhub_referral_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_analytics_events ENABLE ROW LEVEL SECURITY;

-- 12. Strict RLS Policies
DROP POLICY IF EXISTS "examhub_referral_settings_read" ON public.examhub_referral_settings;
CREATE POLICY "examhub_referral_settings_read"
  ON public.examhub_referral_settings FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "examhub_referral_settings_admin_write" ON public.examhub_referral_settings;
CREATE POLICY "examhub_referral_settings_admin_write"
  ON public.examhub_referral_settings FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_referral_codes_own_or_admin" ON public.examhub_referral_codes;
CREATE POLICY "examhub_referral_codes_own_or_admin"
  ON public.examhub_referral_codes FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_referral_codes_admin_write" ON public.examhub_referral_codes;
CREATE POLICY "examhub_referral_codes_admin_write"
  ON public.examhub_referral_codes FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

-- Students see only referrals where THEY are the referrer (other student PII never selected directly by clients)
DROP POLICY IF EXISTS "examhub_referrals_referrer_or_admin" ON public.examhub_referrals;
CREATE POLICY "examhub_referrals_referrer_or_admin"
  ON public.examhub_referrals FOR SELECT
  USING (auth.uid() = referrer_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_referrals_admin_write" ON public.examhub_referrals;
CREATE POLICY "examhub_referrals_admin_write"
  ON public.examhub_referrals FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_referral_rewards_own_or_admin" ON public.examhub_referral_rewards;
CREATE POLICY "examhub_referral_rewards_own_or_admin"
  ON public.examhub_referral_rewards FOR SELECT
  USING (auth.uid() = referrer_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_referral_rewards_admin_write" ON public.examhub_referral_rewards;
CREATE POLICY "examhub_referral_rewards_admin_write"
  ON public.examhub_referral_rewards FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_coupons_active_read" ON public.examhub_coupons;
CREATE POLICY "examhub_coupons_active_read"
  ON public.examhub_coupons FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_coupons_admin_write" ON public.examhub_coupons;
CREATE POLICY "examhub_coupons_admin_write"
  ON public.examhub_coupons FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_coupon_redemptions_own_or_admin" ON public.examhub_coupon_redemptions;
CREATE POLICY "examhub_coupon_redemptions_own_or_admin"
  ON public.examhub_coupon_redemptions FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_coupon_redemptions_admin_write" ON public.examhub_coupon_redemptions;
CREATE POLICY "examhub_coupon_redemptions_admin_write"
  ON public.examhub_coupon_redemptions FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_campaigns_read_active" ON public.examhub_campaigns;
CREATE POLICY "examhub_campaigns_read_active"
  ON public.examhub_campaigns FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_campaigns_admin_write" ON public.examhub_campaigns;
CREATE POLICY "examhub_campaigns_admin_write"
  ON public.examhub_campaigns FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_analytics_events_admin_read" ON public.examhub_analytics_events;
CREATE POLICY "examhub_analytics_events_admin_read"
  ON public.examhub_analytics_events FOR SELECT
  USING (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_analytics_events_insert" ON public.examhub_analytics_events;
CREATE POLICY "examhub_analytics_events_insert"
  ON public.examhub_analytics_events FOR INSERT
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id OR public.examhub_is_admin());

-- 13. Explicit PostgreSQL GRANTs
GRANT ALL ON TABLE
  public.examhub_referral_settings,
  public.examhub_referral_codes,
  public.examhub_referrals,
  public.examhub_referral_rewards,
  public.examhub_coupons,
  public.examhub_coupon_redemptions,
  public.examhub_campaigns,
  public.examhub_analytics_events
TO service_role;

GRANT SELECT ON TABLE
  public.examhub_referral_settings,
  public.examhub_referral_codes,
  public.examhub_referrals,
  public.examhub_referral_rewards,
  public.examhub_coupons,
  public.examhub_coupon_redemptions,
  public.examhub_campaigns
TO authenticated;

GRANT INSERT ON TABLE
  public.examhub_analytics_events
TO authenticated, anon;
