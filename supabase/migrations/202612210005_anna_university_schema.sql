-- TECHLURA ExamHub Migration 0005: Anna University B.E./B.Tech. Syllabus,
-- Branch & Regulation Hierarchy, Plan Entitlements, Bookmarks & Syllabus PDFs.
-- Strictly additive & namespaced (`examhub_*`). Does NOT affect TECHLURA Internship Portal.

-- 1. Regulations
CREATE TABLE IF NOT EXISTS public.examhub_regulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  institution_scope TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Engineering Branches
CREATE TABLE IF NOT EXISTS public.examhub_branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  degree TEXT NOT NULL CHECK (degree IN ('B.E.', 'B.Tech.')),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examhub_branches_active ON public.examhub_branches(is_active, sort_order);

-- 3. Semesters (per Regulation & Branch)
CREATE TABLE IF NOT EXISTS public.examhub_semesters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  regulation_id UUID NOT NULL REFERENCES public.examhub_regulations(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES public.examhub_branches(id) ON DELETE CASCADE,
  semester_number INTEGER NOT NULL CHECK (semester_number BETWEEN 1 AND 8),
  title TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (regulation_id, branch_id, semester_number)
);

CREATE INDEX IF NOT EXISTS idx_examhub_semesters_lookup
  ON public.examhub_semesters(regulation_id, branch_id, semester_number);

-- 4. Extend examhub_profiles with Anna University academic profile
ALTER TABLE public.examhub_profiles
  ADD COLUMN IF NOT EXISTS university TEXT NOT NULL DEFAULT 'Anna University',
  ADD COLUMN IF NOT EXISTS regulation_id UUID REFERENCES public.examhub_regulations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS degree TEXT CHECK (degree IS NULL OR degree IN ('B.E.', 'B.Tech.')),
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.examhub_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS current_semester INTEGER CHECK (current_semester IS NULL OR (current_semester BETWEEN 1 AND 8));

CREATE INDEX IF NOT EXISTS idx_examhub_profiles_academic
  ON public.examhub_profiles(regulation_id, branch_id, current_semester);

-- 5. Extend examhub_subjects with official syllabus metadata & verification tracking
ALTER TABLE public.examhub_subjects
  ADD COLUMN IF NOT EXISTS regulation_id UUID REFERENCES public.examhub_regulations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.examhub_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS semester_number INTEGER CHECK (semester_number IS NULL OR (semester_number BETWEEN 1 AND 8)),
  ADD COLUMN IF NOT EXISTS subject_code TEXT,
  ADD COLUMN IF NOT EXISTS credits NUMERIC(3,1),
  ADD COLUMN IF NOT EXISTS unit_count INTEGER NOT NULL DEFAULT 5 CHECK (unit_count BETWEEN 1 AND 10),
  ADD COLUMN IF NOT EXISTS syllabus_source TEXT,
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('verified', 'pending_verification', 'draft')),
  ADD COLUMN IF NOT EXISTS is_practical_subject BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_examhub_subjects_au
  ON public.examhub_subjects(regulation_id, branch_id, semester_number, verification_status);

-- 6. Units (Syllabus Units inside a Subject)
CREATE TABLE IF NOT EXISTS public.examhub_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.examhub_subjects(id) ON DELETE CASCADE,
  unit_number INTEGER NOT NULL CHECK (unit_number BETWEEN 1 AND 10),
  title TEXT NOT NULL,
  topics_summary TEXT NOT NULL DEFAULT '',
  learning_objectives TEXT NOT NULL DEFAULT '',
  important_concepts TEXT NOT NULL DEFAULT '',
  important_formulas TEXT NOT NULL DEFAULT '',
  practical_topics TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, unit_number)
);

CREATE INDEX IF NOT EXISTS idx_examhub_units_subject ON public.examhub_units(subject_id, unit_number);

-- 7. Topics (Granular syllabus topics inside a Unit)
CREATE TABLE IF NOT EXISTS public.examhub_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES public.examhub_units(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.examhub_subjects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  subtopics TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (unit_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_examhub_topics_unit ON public.examhub_topics(unit_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_examhub_topics_subject ON public.examhub_topics(subject_id);

-- 8. Official Syllabus PDF Documents (Uploaded & verified by Admins)
CREATE TABLE IF NOT EXISTS public.examhub_syllabus_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  regulation_id UUID NOT NULL REFERENCES public.examhub_regulations(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES public.examhub_branches(id) ON DELETE CASCADE,
  semester_number INTEGER CHECK (semester_number IS NULL OR (semester_number BETWEEN 1 AND 8)),
  subject_id UUID REFERENCES public.examhub_subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  source_url TEXT,
  storage_path TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending_verification'
    CHECK (verification_status IN ('verified', 'pending_verification', 'rejected')),
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Extend examhub_questions with Unit, Topic, Negative Marks, Source, Verification & Duplicate Hash
ALTER TABLE public.examhub_questions
  ADD COLUMN IF NOT EXISTS unit_id UUID REFERENCES public.examhub_units(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS topic_id UUID REFERENCES public.examhub_topics(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS negative_marks NUMERIC(6,2) NOT NULL DEFAULT 0.00 CHECK (negative_marks >= 0),
  ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'original'
    CHECK (source_type IN ('original', 'previous_year')),
  ADD COLUMN IF NOT EXISTS exam_year INTEGER,
  ADD COLUMN IF NOT EXISTS exam_session TEXT,
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('verified', 'pending_verification')),
  ADD COLUMN IF NOT EXISTS question_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_examhub_questions_au
  ON public.examhub_questions(subject_id, unit_id, topic_id, verification_status, is_published);
CREATE INDEX IF NOT EXISTS idx_examhub_questions_hash ON public.examhub_questions(question_hash);

-- 10. Extend examhub_examinations with Regulation, Branch, Semester, Unit, Topic, Test Category & Free Sample flag
ALTER TABLE public.examhub_examinations
  ADD COLUMN IF NOT EXISTS regulation_id UUID REFERENCES public.examhub_regulations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.examhub_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS semester_number INTEGER CHECK (semester_number IS NULL OR (semester_number BETWEEN 1 AND 8)),
  ADD COLUMN IF NOT EXISTS unit_id UUID REFERENCES public.examhub_units(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS topic_id UUID REFERENCES public.examhub_topics(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS test_category TEXT NOT NULL DEFAULT 'mock'
    CHECK (test_category IN (
      'free_sample',
      'topic_wise',
      'unit_wise',
      'subject_wise',
      'internal_assessment',
      'semester_model',
      'numerical_challenge',
      'programming_coding',
      'arrear_prep',
      'grand_mock',
      'previous_year',
      'placement_prep',
      'school_practice',
      'school_mock',
      'mock'
    )),
  ADD COLUMN IF NOT EXISTS is_free_branch_sample BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS syllabus_verified BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_examhub_examinations_au
  ON public.examhub_examinations(regulation_id, branch_id, semester_number, test_category, is_published);

-- 11. Extend examhub_exam_attempts so historical attempts retain original branch/regulation/subject
ALTER TABLE public.examhub_exam_attempts
  ADD COLUMN IF NOT EXISTS original_subject_id UUID REFERENCES public.examhub_subjects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS original_branch_id UUID REFERENCES public.examhub_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS original_regulation_id UUID REFERENCES public.examhub_regulations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS original_semester_number INTEGER;

-- 12. Student Question Bookmarks
CREATE TABLE IF NOT EXISTS public.examhub_question_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.examhub_questions(id) ON DELETE CASCADE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_examhub_bookmarks_user ON public.examhub_question_bookmarks(user_id, created_at DESC);

-- 13. Database-Driven Plan Entitlements (Admin-configurable without source changes)
CREATE TABLE IF NOT EXISTS public.examhub_plan_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL UNIQUE REFERENCES public.examhub_plans(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.examhub_products(id) ON DELETE CASCADE,
  max_free_tests_per_branch INTEGER NOT NULL DEFAULT 4,
  can_access_branch_bank BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_unit_tests BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_subject_tests BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_internal_tests BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_semester_models BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_numerical_tests BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_coding_tests BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_arrear_prep BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_grand_mocks BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_pyq BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_placement_pack BOOLEAN NOT NULL DEFAULT FALSE,
  can_bookmark_questions BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_full_analytics BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Attach updated_at triggers
DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'examhub_regulations',
    'examhub_branches',
    'examhub_semesters',
    'examhub_units',
    'examhub_topics',
    'examhub_syllabus_documents',
    'examhub_question_bookmarks',
    'examhub_plan_entitlements'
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

-- 15. Enable RLS on all new tables
ALTER TABLE public.examhub_regulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_syllabus_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_question_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examhub_plan_entitlements ENABLE ROW LEVEL SECURITY;

-- Public/Authenticated Read + Admin Write for Academic Catalog
DROP POLICY IF EXISTS "examhub_regulations_read" ON public.examhub_regulations;
CREATE POLICY "examhub_regulations_read" ON public.examhub_regulations FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());
DROP POLICY IF EXISTS "examhub_regulations_admin_write" ON public.examhub_regulations;
CREATE POLICY "examhub_regulations_admin_write" ON public.examhub_regulations FOR ALL
  USING (public.examhub_is_admin()) WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_branches_read" ON public.examhub_branches;
CREATE POLICY "examhub_branches_read" ON public.examhub_branches FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());
DROP POLICY IF EXISTS "examhub_branches_admin_write" ON public.examhub_branches;
CREATE POLICY "examhub_branches_admin_write" ON public.examhub_branches FOR ALL
  USING (public.examhub_is_admin()) WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_semesters_read" ON public.examhub_semesters;
CREATE POLICY "examhub_semesters_read" ON public.examhub_semesters FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());
DROP POLICY IF EXISTS "examhub_semesters_admin_write" ON public.examhub_semesters;
CREATE POLICY "examhub_semesters_admin_write" ON public.examhub_semesters FOR ALL
  USING (public.examhub_is_admin()) WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_units_read" ON public.examhub_units;
CREATE POLICY "examhub_units_read" ON public.examhub_units FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());
DROP POLICY IF EXISTS "examhub_units_admin_write" ON public.examhub_units;
CREATE POLICY "examhub_units_admin_write" ON public.examhub_units FOR ALL
  USING (public.examhub_is_admin()) WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_topics_read" ON public.examhub_topics;
CREATE POLICY "examhub_topics_read" ON public.examhub_topics FOR SELECT
  USING (is_active = TRUE OR public.examhub_is_admin());
DROP POLICY IF EXISTS "examhub_topics_admin_write" ON public.examhub_topics;
CREATE POLICY "examhub_topics_admin_write" ON public.examhub_topics FOR ALL
  USING (public.examhub_is_admin()) WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_syllabus_docs_read" ON public.examhub_syllabus_documents;
CREATE POLICY "examhub_syllabus_docs_read" ON public.examhub_syllabus_documents FOR SELECT
  USING (verification_status = 'verified' OR public.examhub_is_admin());
DROP POLICY IF EXISTS "examhub_syllabus_docs_admin_write" ON public.examhub_syllabus_documents;
CREATE POLICY "examhub_syllabus_docs_admin_write" ON public.examhub_syllabus_documents FOR ALL
  USING (public.examhub_is_admin()) WITH CHECK (public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_plan_entitlements_read" ON public.examhub_plan_entitlements;
CREATE POLICY "examhub_plan_entitlements_read" ON public.examhub_plan_entitlements FOR SELECT
  USING (TRUE);
DROP POLICY IF EXISTS "examhub_plan_entitlements_admin_write" ON public.examhub_plan_entitlements;
CREATE POLICY "examhub_plan_entitlements_admin_write" ON public.examhub_plan_entitlements FOR ALL
  USING (public.examhub_is_admin()) WITH CHECK (public.examhub_is_admin());

-- Student Question Bookmarks: strictly isolated per student
DROP POLICY IF EXISTS "examhub_bookmarks_own" ON public.examhub_question_bookmarks;
CREATE POLICY "examhub_bookmarks_own" ON public.examhub_question_bookmarks FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 16. Storage Bucket for Official Syllabus PDFs
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'examhub-syllabus-pdfs',
  'examhub-syllabus-pdfs',
  FALSE,
  10485760,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "examhub_syllabus_pdfs_admin_manage" ON storage.objects;
CREATE POLICY "examhub_syllabus_pdfs_admin_manage"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'examhub-syllabus-pdfs' AND public.examhub_is_admin())
  WITH CHECK (bucket_id = 'examhub-syllabus-pdfs' AND public.examhub_is_admin());

DROP POLICY IF EXISTS "examhub_syllabus_pdfs_auth_read" ON storage.objects;
CREATE POLICY "examhub_syllabus_pdfs_auth_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'examhub-syllabus-pdfs');

-- 17. Explicit PostgreSQL GRANTs (matching migration 0004 for hardened projects)
GRANT ALL ON TABLE
  public.examhub_regulations,
  public.examhub_branches,
  public.examhub_semesters,
  public.examhub_units,
  public.examhub_topics,
  public.examhub_syllabus_documents,
  public.examhub_question_bookmarks,
  public.examhub_plan_entitlements
TO service_role;

GRANT SELECT ON TABLE
  public.examhub_regulations,
  public.examhub_branches,
  public.examhub_semesters,
  public.examhub_units,
  public.examhub_topics,
  public.examhub_syllabus_documents,
  public.examhub_plan_entitlements
TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.examhub_question_bookmarks TO authenticated;
