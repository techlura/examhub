-- TECHLURA ExamHub Migration 0001: Core Namespaced Schema
-- All tables are prefixed with `examhub_` so existing TECHLURA Internship Portal
-- tables, functions, users, and certificates remain completely untouched.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger function for updated_at (namespaced for ExamHub)
CREATE OR REPLACE FUNCTION public.examhub_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Profiles (extends auth.users without modifying auth.users or existing portal profiles)
CREATE TABLE IF NOT EXISTS public.examhub_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL,
  student_category TEXT CHECK (student_category IN ('school', 'college')),
  institution_name TEXT,
  class_or_degree TEXT,
  state TEXT NOT NULL,
  phone TEXT,
  account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended')),
  suspended_reason TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_profiles_category ON public.examhub_profiles(student_category);
CREATE INDEX IF NOT EXISTS idx_examhub_profiles_status ON public.examhub_profiles(account_status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_examhub_profiles_email_lower ON public.examhub_profiles(lower(email));

-- 2. User Roles (No public admin registration; roles granted only by DB/super_admin)
CREATE TABLE IF NOT EXISTS public.examhub_user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('student', 'admin', 'super_admin')),
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_examhub_user_roles_user_id ON public.examhub_user_roles(user_id);

-- 3. School Profiles (Board & Class details for School Mode)
CREATE TABLE IF NOT EXISTS public.examhub_school_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  board TEXT NOT NULL CHECK (board IN ('CBSE', 'TN_STATE_BOARD')),
  class_level INTEGER NOT NULL CHECK (class_level BETWEEN 6 AND 12),
  preferred_subjects TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_school_profiles_board_class ON public.examhub_school_profiles(board, class_level);

-- 4. Products (e.g., examhub_pro, placement_pack)
CREATE TABLE IF NOT EXISTS public.examhub_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Plans (Configurable pricing plans)
CREATE TABLE IF NOT EXISTS public.examhub_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.examhub_products(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  price_inr INTEGER NOT NULL CHECK (price_inr >= 0),
  duration_days INTEGER CHECK (duration_days IS NULL OR duration_days > 0),
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_plans_active ON public.examhub_plans(is_active, sort_order);

-- 6. Subscriptions
CREATE TABLE IF NOT EXISTS public.examhub_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.examhub_plans(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES public.examhub_products(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_subscriptions_user_status ON public.examhub_subscriptions(user_id, status, expires_at);

-- 7. Orders
CREATE TABLE IF NOT EXISTS public.examhub_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_reference TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.examhub_plans(id) ON DELETE RESTRICT,
  amount_inr INTEGER NOT NULL CHECK (amount_inr >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'pending_verification', 'paid', 'rejected', 'cancelled')),
  payment_gateway TEXT NOT NULL DEFAULT 'manual_upi',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_orders_user_id ON public.examhub_orders(user_id, created_at DESC);

-- 8. Payments
CREATE TABLE IF NOT EXISTS public.examhub_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.examhub_orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_inr INTEGER NOT NULL CHECK (amount_inr >= 0),
  payment_method TEXT NOT NULL DEFAULT 'manual_upi',
  transaction_reference TEXT NOT NULL,
  proof_storage_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  rejection_reason TEXT,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_payments_status ON public.examhub_payments(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_examhub_payments_user_id ON public.examhub_payments(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_examhub_payments_verified_tx_ref
  ON public.examhub_payments(lower(transaction_reference))
  WHERE status = 'verified';

-- 9. Product Access (Entitlements activated only upon verified payment or admin grant)
CREATE TABLE IF NOT EXISTS public.examhub_product_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.examhub_products(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES public.examhub_subscriptions(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_examhub_product_access_user_active ON public.examhub_product_access(user_id, is_active, expires_at);

-- 10. Subjects
CREATE TABLE IF NOT EXISTS public.examhub_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('school', 'college')),
  board TEXT CHECK (board IN ('CBSE', 'TN_STATE_BOARD', 'ALL')),
  class_level INTEGER CHECK (class_level IS NULL OR (class_level BETWEEN 6 AND 12)),
  college_domain TEXT CHECK (college_domain IN ('aptitude', 'programming', 'placement')),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_subjects_mode ON public.examhub_subjects(mode, college_domain, board, class_level);

-- 11. Chapters / Topics
CREATE TABLE IF NOT EXISTS public.examhub_chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.examhub_subjects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_examhub_chapters_subject ON public.examhub_chapters(subject_id, sort_order);

-- 12. Questions
CREATE TABLE IF NOT EXISTS public.examhub_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.examhub_subjects(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES public.examhub_chapters(id) ON DELETE SET NULL,
  mode TEXT NOT NULL CHECK (mode IN ('school', 'college')),
  board TEXT CHECK (board IN ('CBSE', 'TN_STATE_BOARD', 'ALL')),
  class_level INTEGER CHECK (class_level IS NULL OR (class_level BETWEEN 6 AND 12)),
  college_domain TEXT CHECK (college_domain IN ('aptitude', 'programming', 'placement')),
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  question_type TEXT NOT NULL DEFAULT 'mcq_single' CHECK (question_type IN ('mcq_single')),
  prompt TEXT NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  marks NUMERIC(6,2) NOT NULL DEFAULT 1.00 CHECK (marks > 0),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_questions_filters
  ON public.examhub_questions(mode, subject_id, chapter_id, difficulty, is_published);

-- 13. Question Options
CREATE TABLE IF NOT EXISTS public.examhub_question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.examhub_questions(id) ON DELETE CASCADE,
  option_label TEXT NOT NULL,
  option_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_question_options_qid ON public.examhub_question_options(question_id, sort_order);

-- 14. Examinations
CREATE TABLE IF NOT EXISTS public.examhub_examinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  mode TEXT NOT NULL CHECK (mode IN ('school', 'college')),
  exam_kind TEXT NOT NULL DEFAULT 'mock' CHECK (exam_kind IN ('practice', 'topic_test', 'mock', 'daily_quiz', 'placement_test')),
  board TEXT CHECK (board IN ('CBSE', 'TN_STATE_BOARD', 'ALL')),
  class_level INTEGER CHECK (class_level IS NULL OR (class_level BETWEEN 6 AND 12)),
  subject_id UUID REFERENCES public.examhub_subjects(id) ON DELETE SET NULL,
  chapter_id UUID REFERENCES public.examhub_chapters(id) ON DELETE SET NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 1 AND 300),
  total_questions INTEGER NOT NULL CHECK (total_questions BETWEEN 1 AND 300),
  marks_per_question NUMERIC(6,2) NOT NULL DEFAULT 1.00 CHECK (marks_per_question > 0),
  negative_marks_per_wrong NUMERIC(6,2) NOT NULL DEFAULT 0.00 CHECK (negative_marks_per_wrong >= 0),
  randomize_questions BOOLEAN NOT NULL DEFAULT TRUE,
  randomize_options BOOLEAN NOT NULL DEFAULT TRUE,
  access_tier TEXT NOT NULL DEFAULT 'free' CHECK (access_tier IN ('free', 'premium', 'placement_pack')),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  scheduled_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_examinations_mode_pub
  ON public.examhub_examinations(mode, is_published, access_tier, board, class_level);

-- 15. Examination Questions Mapping
CREATE TABLE IF NOT EXISTS public.examhub_examination_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  examination_id UUID NOT NULL REFERENCES public.examhub_examinations(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.examhub_questions(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  marks_override NUMERIC(6,2) CHECK (marks_override IS NULL OR marks_override > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (examination_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_examhub_exam_questions_exam ON public.examhub_examination_questions(examination_id, sort_order);

-- 16. Exam Attempts
CREATE TABLE IF NOT EXISTS public.examhub_exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  examination_id UUID NOT NULL REFERENCES public.examhub_examinations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'auto_submitted', 'expired')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ,
  question_order UUID[] NOT NULL DEFAULT '{}',
  option_orders JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_attempts_user ON public.examhub_exam_attempts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_examhub_attempts_exam ON public.examhub_exam_attempts(examination_id, status);

-- 17. Exam Answers
CREATE TABLE IF NOT EXISTS public.examhub_exam_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.examhub_exam_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.examhub_questions(id) ON DELETE CASCADE,
  selected_option_id UUID REFERENCES public.examhub_question_options(id) ON DELETE SET NULL,
  marked_for_review BOOLEAN NOT NULL DEFAULT FALSE,
  answered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_examhub_answers_attempt ON public.examhub_exam_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_examhub_answers_user ON public.examhub_exam_answers(user_id);

-- 18. Exam Results
CREATE TABLE IF NOT EXISTS public.examhub_exam_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL UNIQUE REFERENCES public.examhub_exam_attempts(id) ON DELETE CASCADE,
  examination_id UUID NOT NULL REFERENCES public.examhub_examinations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  total_questions INTEGER NOT NULL CHECK (total_questions >= 0),
  correct_count INTEGER NOT NULL CHECK (correct_count >= 0),
  incorrect_count INTEGER NOT NULL CHECK (incorrect_count >= 0),
  unanswered_count INTEGER NOT NULL CHECK (unanswered_count >= 0),
  total_marks NUMERIC(8,2) NOT NULL CHECK (total_marks >= 0),
  obtained_marks NUMERIC(8,2) NOT NULL,
  percentage NUMERIC(5,2) NOT NULL,
  time_taken_seconds INTEGER NOT NULL CHECK (time_taken_seconds >= 0),
  topic_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_results_user ON public.examhub_exam_results(user_id, evaluated_at DESC);
CREATE INDEX IF NOT EXISTS idx_examhub_results_exam ON public.examhub_exam_results(examination_id, percentage DESC);

-- 19. Notifications
CREATE TABLE IF NOT EXISTS public.examhub_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'system' CHECK (category IN ('system', 'exam', 'payment', 'subscription')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_notifications_user ON public.examhub_notifications(user_id, is_read, created_at DESC);

-- 20. Audit Logs
CREATE TABLE IF NOT EXISTS public.examhub_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_audit_logs_actor ON public.examhub_audit_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_examhub_audit_logs_action ON public.examhub_audit_logs(action, created_at DESC);

-- 21. Public Contact Messages (Landing page contact form)
CREATE TABLE IF NOT EXISTS public.examhub_contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  student_type TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Attach updated_at triggers to all examhub_* tables
DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'examhub_profiles',
    'examhub_user_roles',
    'examhub_school_profiles',
    'examhub_products',
    'examhub_plans',
    'examhub_subscriptions',
    'examhub_orders',
    'examhub_payments',
    'examhub_product_access',
    'examhub_subjects',
    'examhub_chapters',
    'examhub_questions',
    'examhub_question_options',
    'examhub_examinations',
    'examhub_examination_questions',
    'examhub_exam_attempts',
    'examhub_exam_answers',
    'examhub_exam_results',
    'examhub_notifications',
    'examhub_audit_logs',
    'examhub_contact_messages'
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
