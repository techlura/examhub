-- TECHLURA ExamHub Migration 0009: Phase 6 Student Intelligence, Revision Centre,
-- Personalized Study Planner & Verified Learning Achievements.
-- Strictly additive & idempotent. Preserves all existing TECHLURA Internship Portal & ExamHub tables.

-- 1. Personalized Study Plans (Daily, Weekly, Exam Preparation Targets)
CREATE TABLE IF NOT EXISTS public.examhub_study_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  plan_type TEXT NOT NULL DEFAULT 'daily' CHECK (plan_type IN ('daily', 'weekly', 'exam_target')),
  subject_id UUID REFERENCES public.examhub_subjects(id) ON DELETE SET NULL,
  unit_id UUID REFERENCES public.examhub_units(id) ON DELETE SET NULL,
  topic_id UUID REFERENCES public.examhub_topics(id) ON DELETE SET NULL,
  target_date DATE,
  target_minutes INTEGER NOT NULL DEFAULT 45 CHECK (target_minutes BETWEEN 5 AND 1440),
  target_questions INTEGER NOT NULL DEFAULT 20 CHECK (target_questions BETWEEN 1 AND 500),
  completed_questions INTEGER NOT NULL DEFAULT 0 CHECK (completed_questions >= 0),
  completed_minutes INTEGER NOT NULL DEFAULT 0 CHECK (completed_minutes >= 0),
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_study_plans_user
  ON public.examhub_study_plans(user_id, status, target_date);

-- 2. Study Sessions (Planned & Completed Sessions)
CREATE TABLE IF NOT EXISTS public.examhub_study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES public.examhub_study_plans(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES public.examhub_subjects(id) ON DELETE SET NULL,
  unit_id UUID REFERENCES public.examhub_units(id) ON DELETE SET NULL,
  topic_id UUID REFERENCES public.examhub_topics(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  planned_date DATE NOT NULL DEFAULT CURRENT_DATE,
  duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (duration_minutes BETWEEN 5 AND 600),
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_study_sessions_user
  ON public.examhub_study_sessions(user_id, planned_date DESC, status);

-- 3. Smart Revision Progress (Per Student & Question)
CREATE TABLE IF NOT EXISTS public.examhub_revision_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.examhub_questions(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'mastered')),
  retry_count INTEGER NOT NULL DEFAULT 0 CHECK (retry_count >= 0),
  last_reviewed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_examhub_revision_progress_user
  ON public.examhub_revision_progress(user_id, status);

-- 4. Learning Achievements (Unique per User & Achievement Code)
CREATE TABLE IF NOT EXISTS public.examhub_student_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_code TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, achievement_code)
);

CREATE INDEX IF NOT EXISTS idx_examhub_student_achievements_user
  ON public.examhub_student_achievements(user_id, unlocked_at DESC);

-- 5. Attach updated_at triggers
DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'examhub_study_plans',
    'examhub_study_sessions',
    'examhub_revision_progress',
    'examhub_student_achievements'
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

-- 6. Enable RLS
ALTER TABLE public.examhub_study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_revision_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_student_achievements ENABLE ROW LEVEL SECURITY;

-- 7. Strict Student-Owned RLS Policies (+ Admin Read)
DROP POLICY IF EXISTS "examhub_study_plans_own" ON public.examhub_study_plans;
CREATE POLICY "examhub_study_plans_own"
  ON public.examhub_study_plans FOR ALL
  USING (auth.uid() = user_id OR public.examhub_is_admin())
  WITH CHECK (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_study_sessions_own" ON public.examhub_study_sessions;
CREATE POLICY "examhub_study_sessions_own"
  ON public.examhub_study_sessions FOR ALL
  USING (auth.uid() = user_id OR public.examhub_is_admin())
  WITH CHECK (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_revision_progress_own" ON public.examhub_revision_progress;
CREATE POLICY "examhub_revision_progress_own"
  ON public.examhub_revision_progress FOR ALL
  USING (auth.uid() = user_id OR public.examhub_is_admin())
  WITH CHECK (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_achievements_own_read" ON public.examhub_student_achievements;
CREATE POLICY "examhub_achievements_own_read"
  ON public.examhub_student_achievements FOR SELECT
  USING (auth.uid() = user_id OR public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_achievements_own_write" ON public.examhub_student_achievements;
CREATE POLICY "examhub_achievements_own_write"
  ON public.examhub_student_achievements FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.examhub_is_admin());

-- 8. Explicit PostgreSQL GRANTs (matching migration 0004 & 0005)
GRANT ALL ON TABLE
  public.examhub_study_plans,
  public.examhub_study_sessions,
  public.examhub_revision_progress,
  public.examhub_student_achievements
TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.examhub_study_plans,
  public.examhub_study_sessions,
  public.examhub_revision_progress
TO authenticated;

GRANT SELECT, INSERT ON TABLE
  public.examhub_student_achievements
TO authenticated;
