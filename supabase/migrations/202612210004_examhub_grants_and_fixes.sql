-- TECHLURA ExamHub Migration 0004: Explicit PostgreSQL Table & Function Grants
-- Fixes "permission denied for table examhub_*" on Supabase projects where
-- default schema privileges in `public` were tightened/revoked.
-- Strictly scoped ONLY to `examhub_*` objects; does NOT touch any existing
-- TECHLURA Internship Portal tables, functions, users, or certificates.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 1. Service Role: Full access to all ExamHub tables for server-side grading,
--    admin operations, and role verification (RLS is bypassed by service_role).
GRANT ALL ON TABLE
  public.examhub_profiles,
  public.examhub_user_roles,
  public.examhub_school_profiles,
  public.examhub_products,
  public.examhub_plans,
  public.examhub_subscriptions,
  public.examhub_orders,
  public.examhub_payments,
  public.examhub_product_access,
  public.examhub_subjects,
  public.examhub_chapters,
  public.examhub_questions,
  public.examhub_question_options,
  public.examhub_examinations,
  public.examhub_examination_questions,
  public.examhub_exam_attempts,
  public.examhub_exam_answers,
  public.examhub_exam_results,
  public.examhub_notifications,
  public.examhub_audit_logs,
  public.examhub_contact_messages
TO service_role;

-- 2. Authenticated Users (All actions still strictly enforced by RLS policies)
GRANT SELECT, INSERT, UPDATE ON TABLE public.examhub_profiles TO authenticated;
GRANT SELECT, INSERT ON TABLE public.examhub_user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.examhub_school_profiles TO authenticated;
GRANT SELECT, INSERT ON TABLE public.examhub_orders TO authenticated;
GRANT SELECT, INSERT ON TABLE public.examhub_payments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.examhub_exam_answers TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.examhub_notifications TO authenticated;

GRANT SELECT ON TABLE
  public.examhub_products,
  public.examhub_plans,
  public.examhub_subscriptions,
  public.examhub_product_access,
  public.examhub_subjects,
  public.examhub_chapters,
  public.examhub_examinations,
  public.examhub_exam_attempts,
  public.examhub_exam_results,
  public.examhub_audit_logs
TO authenticated;

-- Admin-only tables (RLS restricts SELECT/INSERT/UPDATE/DELETE to examhub_is_admin())
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.examhub_questions,
  public.examhub_question_options,
  public.examhub_examination_questions
TO authenticated;

-- 3. Public / Anon (Landing page catalog & contact form only)
GRANT SELECT ON TABLE
  public.examhub_products,
  public.examhub_plans,
  public.examhub_subjects,
  public.examhub_chapters,
  public.examhub_examinations
TO anon;

GRANT INSERT ON TABLE public.examhub_contact_messages TO anon, authenticated;
GRANT SELECT ON TABLE public.examhub_contact_messages TO authenticated;

-- 4. Helper Functions
GRANT EXECUTE ON FUNCTION public.examhub_is_admin(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.examhub_is_super_admin(UUID) TO authenticated, service_role;
