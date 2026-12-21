-- TECHLURA ExamHub Migration 0008: Phase 5 Academic Syllabus Extraction Review,
-- Multi-Type Questions, AI Question Generation Review Queue, Bulk Publishing & Verified PYQs.
-- Strictly additive & idempotent. Preserves all existing TECHLURA Internship Portal & ExamHub data.

-- 1. Extend examhub_subjects with academic_year
ALTER TABLE public.examhub_subjects
  ADD COLUMN IF NOT EXISTS academic_year TEXT;

-- 2. Extend examhub_syllabus_documents for academic year & extracted syllabus review workflow
ALTER TABLE public.examhub_syllabus_documents
  ADD COLUMN IF NOT EXISTS academic_year TEXT,
  ADD COLUMN IF NOT EXISTS extracted_payload JSONB,
  ADD COLUMN IF NOT EXISTS extraction_status TEXT NOT NULL DEFAULT 'none'
    CHECK (extraction_status IN ('none', 'pending_review', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS review_notes TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- 3. Extend examhub_questions for 5 question types, AI generation provenance, review queue, PYQ source docs & bulk publishing
ALTER TABLE public.examhub_questions
  DROP CONSTRAINT IF EXISTS examhub_questions_question_type_check;
ALTER TABLE public.examhub_questions
  ADD CONSTRAINT examhub_questions_question_type_check
    CHECK (question_type IN ('mcq_single', 'numerical', 'programming', 'short_answer', 'descriptive'));

ALTER TABLE public.examhub_questions
  DROP CONSTRAINT IF EXISTS examhub_questions_source_type_check;
ALTER TABLE public.examhub_questions
  ADD CONSTRAINT examhub_questions_source_type_check
    CHECK (source_type IN ('original', 'ai_generated', 'previous_year'));

ALTER TABLE public.examhub_questions
  DROP CONSTRAINT IF EXISTS examhub_questions_verification_status_check;
ALTER TABLE public.examhub_questions
  ADD CONSTRAINT examhub_questions_verification_status_check
    CHECK (verification_status IN ('verified', 'approved', 'pending_verification', 'pending_review', 'rejected'));

ALTER TABLE public.examhub_questions
  ADD COLUMN IF NOT EXISTS answer_text TEXT,
  ADD COLUMN IF NOT EXISTS solution_steps TEXT,
  ADD COLUMN IF NOT EXISTS source_reference TEXT,
  ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES public.examhub_syllabus_documents(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ai_provider TEXT,
  ADD COLUMN IF NOT EXISTS ai_model TEXT;

CREATE INDEX IF NOT EXISTS idx_examhub_questions_review_queue
  ON public.examhub_questions(verification_status, source_type, is_published, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_examhub_questions_source_doc
  ON public.examhub_questions(source_document_id);
