-- TECHLURA ExamHub Migration 0002: Row Level Security, Safe Helpers, and Storage
-- Strictly isolates student data, hides answer keys from direct client queries,
-- prevents self-elevation to admin or paid access, and protects payment proofs.

-- 1. Security Helper Functions
CREATE OR REPLACE FUNCTION public.examhub_is_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.examhub_user_roles
    WHERE user_id = check_user_id
      AND role IN ('admin', 'super_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.examhub_is_super_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.examhub_user_roles
    WHERE user_id = check_user_id
      AND role = 'super_admin'
  );
$$;

-- Trigger to prevent students from mutating their own account_status or suspended_reason
CREATE OR REPLACE FUNCTION public.examhub_guard_profile_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.examhub_is_admin(auth.uid()) THEN
    IF NEW.account_status IS DISTINCT FROM OLD.account_status
       OR NEW.suspended_reason IS DISTINCT FROM OLD.suspended_reason THEN
      RAISE EXCEPTION 'Unauthorized modification of account status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_examhub_guard_profile_status ON public.examhub_profiles;
CREATE TRIGGER trg_examhub_guard_profile_status
  BEFORE UPDATE ON public.examhub_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.examhub_guard_profile_status();

-- 2. Enable RLS on all ExamHub tables
ALTER TABLE public.examhub_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_school_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_product_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_examination_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_exam_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_contact_messages ENABLE ROW LEVEL SECURITY;

-- 3. Policies: examhub_profiles
DROP POLICY IF EXISTS "examhub_profiles_select_own_or_admin" ON public.examhub_profiles;
CREATE POLICY "examhub_profiles_select_own_or_admin"
  ON public.examhub_profiles FOR SELECT
  USING (auth.uid() = id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_profiles_insert_own" ON public.examhub_profiles;
CREATE POLICY "examhub_profiles_insert_own"
  ON public.examhub_profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND account_status = 'active');

DROP POLICY IF EXISTS "examhub_profiles_update_own_or_admin" ON public.examhub_profiles;
CREATE POLICY "examhub_profiles_update_own_or_admin"
  ON public.examhub_profiles FOR UPDATE
  USING (auth.uid() = id OR public.examhub_is_admin())
  WITH CHECK (auth.uid() = id OR public.examhub_is_admin());

-- 4. Policies: examhub_user_roles (NO public admin registration)
DROP POLICY IF EXISTS "examhub_user_roles_select_own_or_admin" ON public.examhub_user_roles;
CREATE POLICY "examhub_user_roles_select_own_or_admin"
  ON public.examhub_user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_user_roles_insert_student_only" ON public.examhub_user_roles;
CREATE POLICY "examhub_user_roles_insert_student_only"
  ON public.examhub_user_roles FOR INSERT
  WITH CHECK (
    (auth.uid() = user_id AND role = 'student')
    OR public.examhub_is_super_admin()
  );

DROP POLICY IF EXISTS "examhub_user_roles_manage_super_admin" ON public.examhub_user_roles;
CREATE POLICY "examhub_user_roles_manage_super_admin"
  ON public.examhub_user_roles FOR UPDATE
  USING (public.examhub_is_super_admin())
  WITH CHECK (public.examhub_is_super_admin());

DROP POLICY IF EXISTS "examhub_user_roles_delete_super_admin" ON public.examhub_user_roles;
CREATE POLICY "examhub_user_roles_delete_super_admin"
  ON public.examhub_user_roles FOR DELETE
  USING (public.examhub_is_super_admin());

-- 5. Policies: examhub_school_profiles
DROP POLICY IF EXISTS "examhub_school_profiles_own_or_admin" ON public.examhub_school_profiles;
CREATE POLICY "examhub_school_profiles_own_or_admin"
  ON public.examhub_school_profiles FOR ALL
  USING (auth.uid() = user_id OR public.examhub_is_admin())
  WITH CHECK (auth.uid() = user_id OR public.examhub_is_admin());

-- 6. Policies: Catalog (products, plans, subjects, chapters, examinations)
DROP POLICY IF EXISTS "examhub_products_public_read" ON public.examhub_products;
CREATE POLICY "examhub_products_public_read"
  ON public.examhub_products FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_products_admin_write" ON public.examhub_products;
CREATE POLICY "examhub_products_admin_write"
  ON public.examhub_products FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_plans_public_read" ON public.examhub_plans;
CREATE POLICY "examhub_plans_public_read"
  ON public.examhub_plans FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_plans_admin_write" ON public.examhub_plans;
CREATE POLICY "examhub_plans_admin_write"
  ON public.examhub_plans FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_subjects_read" ON public.examhub_subjects;
CREATE POLICY "examhub_subjects_read"
  ON public.examhub_subjects FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_subjects_admin_write" ON public.examhub_subjects;
CREATE POLICY "examhub_subjects_admin_write"
  ON public.examhub_subjects FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_chapters_read" ON public.examhub_chapters;
CREATE POLICY "examhub_chapters_read"
  ON public.examhub_chapters FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_chapters_admin_write" ON public.examhub_chapters;
CREATE POLICY "examhub_chapters_admin_write"
  ON public.examhub_chapters FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_examinations_read" ON public.examhub_examinations;
CREATE POLICY "examhub_examinations_read"
  ON public.examhub_examinations FOR SELECT
  USING (is_published = TRUE OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_examinations_admin_write" ON public.examhub_examinations;
CREATE POLICY "examhub_examinations_admin_write"
  ON public.examhub_examinations FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

-- 7. Policies: Questions & Options (STRICT: Admin-only direct read so students NEVER see is_correct or explanation via REST API before submission; students access sanitized payloads via Next.js server routes)
DROP POLICY IF EXISTS "examhub_questions_admin_only" ON public.examhub_questions;
CREATE POLICY "examhub_questions_admin_only"
  ON public.examhub_questions FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_question_options_admin_only" ON public.examhub_question_options;
CREATE POLICY "examhub_question_options_admin_only"
  ON public.examhub_question_options FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_examination_questions_admin_only" ON public.examhub_examination_questions;
CREATE POLICY "examhub_examination_questions_admin_only"
  ON public.examhub_examination_questions FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

-- 8. Policies: Attempts, Answers, Results
DROP POLICY IF EXISTS "examhub_attempts_select_own_or_admin" ON public.examhub_exam_attempts;
CREATE POLICY "examhub_attempts_select_own_or_admin"
  ON public.examhub_exam_attempts FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_attempts_admin_write" ON public.examhub_exam_attempts;
CREATE POLICY "examhub_attempts_admin_write"
  ON public.examhub_exam_attempts FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_answers_select_own_or_admin" ON public.examhub_exam_answers;
CREATE POLICY "examhub_answers_select_own_or_admin"
  ON public.examhub_exam_answers FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_answers_insert_active_attempt" ON public.examhub_exam_answers;
CREATE POLICY "examhub_answers_insert_active_attempt"
  ON public.examhub_exam_answers FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.examhub_exam_attempts a
      WHERE a.id = attempt_id
        AND a.user_id = auth.uid()
        AND a.status = 'in_progress'
        AND NOW() <= a.expires_at
    )
  );

DROP POLICY IF EXISTS "examhub_answers_update_active_attempt" ON public.examhub_exam_answers;
CREATE POLICY "examhub_answers_update_active_attempt"
  ON public.examhub_exam_answers FOR UPDATE
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.examhub_exam_attempts a
      WHERE a.id = attempt_id
        AND a.user_id = auth.uid()
        AND a.status = 'in_progress'
        AND NOW() <= a.expires_at
    )
  )
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "examhub_results_select_own_or_admin" ON public.examhub_exam_results;
CREATE POLICY "examhub_results_select_own_or_admin"
  ON public.examhub_exam_results FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_results_admin_write" ON public.examhub_exam_results;
CREATE POLICY "examhub_results_admin_write"
  ON public.examhub_exam_results FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

-- 9. Policies: Subscriptions, Orders, Payments, Product Access
DROP POLICY IF EXISTS "examhub_subscriptions_select_own_or_admin" ON public.examhub_subscriptions;
CREATE POLICY "examhub_subscriptions_select_own_or_admin"
  ON public.examhub_subscriptions FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_subscriptions_admin_write" ON public.examhub_subscriptions;
CREATE POLICY "examhub_subscriptions_admin_write"
  ON public.examhub_subscriptions FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_orders_select_own_or_admin" ON public.examhub_orders;
CREATE POLICY "examhub_orders_select_own_or_admin"
  ON public.examhub_orders FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_orders_insert_own" ON public.examhub_orders;
CREATE POLICY "examhub_orders_insert_own"
  ON public.examhub_orders FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'pending_payment');

DROP POLICY IF EXISTS "examhub_orders_admin_update" ON public.examhub_orders;
CREATE POLICY "examhub_orders_admin_update"
  ON public.examhub_orders FOR UPDATE
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_payments_select_own_or_admin" ON public.examhub_payments;
CREATE POLICY "examhub_payments_select_own_or_admin"
  ON public.examhub_payments FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_payments_insert_own_pending" ON public.examhub_payments;
CREATE POLICY "examhub_payments_insert_own_pending"
  ON public.examhub_payments FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "examhub_payments_admin_update" ON public.examhub_payments;
CREATE POLICY "examhub_payments_admin_update"
  ON public.examhub_payments FOR UPDATE
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_product_access_select_own_or_admin" ON public.examhub_product_access;
CREATE POLICY "examhub_product_access_select_own_or_admin"
  ON public.examhub_product_access FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_product_access_admin_write" ON public.examhub_product_access;
CREATE POLICY "examhub_product_access_admin_write"
  ON public.examhub_product_access FOR ALL
  USING (public.examhub_is_admin())
  WITH CHECK (public.examhub_is_admin());

-- 10. Policies: Notifications, Audit Logs, Contact Messages
DROP POLICY IF EXISTS "examhub_notifications_own_read_update" ON public.examhub_notifications;
CREATE POLICY "examhub_notifications_own_read_update"
  ON public.examhub_notifications FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_notifications_own_mark_read" ON public.examhub_notifications;
CREATE POLICY "examhub_notifications_own_mark_read"
  ON public.examhub_notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "examhub_audit_logs_admin_read" ON public.examhub_audit_logs;
CREATE POLICY "examhub_audit_logs_admin_read"
  ON public.examhub_audit_logs FOR SELECT
  USING (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_audit_logs_admin_insert" ON public.examhub_audit_logs;
CREATE POLICY "examhub_audit_logs_admin_insert"
  ON public.examhub_audit_logs FOR INSERT
  WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_contact_messages_public_insert" ON public.examhub_contact_messages;
CREATE POLICY "examhub_contact_messages_public_insert"
  ON public.examhub_contact_messages FOR INSERT
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "examhub_contact_messages_admin_read" ON public.examhub_contact_messages;
CREATE POLICY "examhub_contact_messages_admin_read"
  ON public.examhub_contact_messages FOR SELECT
  USING (public.examhub_is_admin());

-- 11. Supabase Storage Bucket for Payment Proofs (Private)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'examhub-payment-proofs',
  'examhub-payment-proofs',
  FALSE,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "examhub_proofs_upload_own" ON storage.objects;
CREATE POLICY "examhub_proofs_upload_own"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'examhub-payment-proofs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "examhub_proofs_read_own_or_admin" ON storage.objects;
CREATE POLICY "examhub_proofs_read_own_or_admin"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'examhub-payment-proofs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.examhub_is_admin()
    )
  );
