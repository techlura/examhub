import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import type { CurrentSessionContext } from "@/lib/auth/session";
import {
  canStudentAccessExamination,
  type ExamAccessTier,
} from "@/lib/subscriptions/access";

export interface DashboardExamItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  mode: "school" | "college";
  exam_kind: string;
  test_category: string;
  is_free_branch_sample: boolean;
  board: string | null;
  class_level: number | null;
  regulation_id: string | null;
  branch_id: string | null;
  semester_number: number | null;
  subject_id: string | null;
  subject_name: string | null;
  duration_minutes: number;
  total_questions: number;
  marks_per_question: number;
  negative_marks_per_wrong: number;
  access_tier: ExamAccessTier;
  scheduled_at: string | null;
  has_access: boolean;
  lock_reason?: string;
}

export interface DashboardResultItem {
  id: string;
  attempt_id: string;
  examination_id: string;
  exam_title: string;
  exam_mode: "school" | "college";
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  total_marks: number;
  obtained_marks: number;
  percentage: number;
  time_taken_seconds: number;
  topic_breakdown: Array<{
    subjectId: string;
    subjectName: string;
    totalQuestions: number;
    correctCount: number;
    accuracyPercentage: number;
    isWeakTopic: boolean;
  }>;
  evaluated_at: string;
}

export interface AcademicSubjectItem {
  id: string;
  slug: string;
  name: string;
  subject_code: string | null;
  mode: "school" | "college";
  college_domain: string | null;
  regulation_id: string | null;
  branch_id: string | null;
  semester_number: number | null;
  credits: number | null;
  unit_count: number;
  syllabus_source: string | null;
  verification_status: "verified" | "pending_verification" | "draft";
  description: string | null;
}

export interface AcademicUnitItem {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
  topics_summary: string;
  learning_objectives: string;
  important_concepts: string;
  important_formulas: string;
  practical_topics: string;
}

export interface AcademicTopicItem {
  id: string;
  unit_id: string;
  subject_id: string;
  slug: string;
  title: string;
  subtopics: string;
}

export async function getStudentDashboardData(session: CurrentSessionContext) {
  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
  if (!db) {
    return {
      exams: [] as DashboardExamItem[],
      freeBranchTests: [] as DashboardExamItem[],
      branchPaidTests: [] as DashboardExamItem[],
      placementTests: [] as DashboardExamItem[],
      results: [] as DashboardResultItem[],
      subjects: [] as AcademicSubjectItem[],
      branchSubjects: [] as AcademicSubjectItem[],
      units: [] as AcademicUnitItem[],
      topics: [] as AcademicTopicItem[],
      chapters: [] as Array<{
        id: string;
        subject_id: string;
        slug: string;
        title: string;
        description: string | null;
      }>,
      syllabusDocuments: [] as Array<{
        id: string;
        title: string;
        semester_number: number | null;
        source_url: string | null;
        storage_path: string | null;
        signed_url: string | null;
      }>,
      activeSubscriptions: [] as Array<{
        id: string;
        status: string;
        starts_at: string;
        expires_at: string | null;
        plan_name: string;
      }>,
      stats: {
        totalCompleted: 0,
        averagePercentage: 0,
        highestScore: 0,
      },
      subjectPerformance: [] as Array<{ subject: string; accuracy: number; attempts: number }>,
      weakTopics: [] as string[],
    };
  }

  const studentBranchId = session.profile?.branch_id ?? null;
  const studentRegId = session.profile?.regulation_id ?? null;

  const [examsRes, resultsRes, subjectsRes, unitsRes, topicsRes, chaptersRes, subsRes, docsRes] =
    await Promise.all([
      db
        .from("examhub_examinations")
        .select("*, examhub_subjects(name)")
        .eq("is_published", true)
        .order("created_at", { ascending: false }),
      db
        .from("examhub_exam_results")
        .select("*, examhub_examinations(title, mode)")
        .eq("user_id", session.userId)
        .order("evaluated_at", { ascending: false })
        .limit(50),
      db.from("examhub_subjects").select("*").eq("is_active", true).order("semester_number").order("name"),
      db.from("examhub_units").select("*").eq("is_active", true).order("unit_number"),
      db.from("examhub_topics").select("*").eq("is_active", true).order("sort_order"),
      db.from("examhub_chapters").select("*").eq("is_active", true).order("sort_order"),
      db
        .from("examhub_subscriptions")
        .select("id, status, starts_at, expires_at, examhub_plans(name)")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false }),
      studentBranchId
        ? db
            .from("examhub_syllabus_documents")
            .select("*")
            .eq("branch_id", studentBranchId)
            .eq("verification_status", "verified")
            .order("semester_number")
        : Promise.resolve({ data: [] }),
    ]);

  const allExams: DashboardExamItem[] = (examsRes.data ?? []).map((e) => {
    const subj = Array.isArray(e.examhub_subjects) ? e.examhub_subjects[0] : e.examhub_subjects;
    const tier = (e.access_tier || "free") as ExamAccessTier;
    const accessCheck = canStudentAccessExamination({
      exam: {
        accessTier: tier,
        testCategory: e.test_category,
        branchId: e.branch_id,
        regulationId: e.regulation_id,
        isFreeBranchSample: Boolean(e.is_free_branch_sample),
      },
      studentBranchId,
      studentRegulationId: studentRegId,
      grants: session.productGrants,
      entitlements: session.entitlements,
      isAdmin: session.isAdmin,
    });
    return {
      id: e.id,
      slug: e.slug,
      title: e.title,
      description: e.description,
      mode: e.mode,
      exam_kind: e.exam_kind,
      test_category: e.test_category || e.exam_kind,
      is_free_branch_sample: Boolean(e.is_free_branch_sample),
      board: e.board,
      class_level: e.class_level,
      regulation_id: e.regulation_id || null,
      branch_id: e.branch_id || null,
      semester_number: e.semester_number || null,
      subject_id: e.subject_id,
      subject_name: subj?.name ?? null,
      duration_minutes: e.duration_minutes,
      total_questions: e.total_questions,
      marks_per_question: Number(e.marks_per_question),
      negative_marks_per_wrong: Number(e.negative_marks_per_wrong),
      access_tier: tier,
      scheduled_at: e.scheduled_at,
      has_access: accessCheck.allowed,
      lock_reason: accessCheck.reason,
    };
  });

  // Strictly filter branch free sample tests so students ONLY see their selected branch's 4 free tests!
  const freeBranchTests = allExams.filter((e) => {
    if (!e.is_free_branch_sample) return false;
    if (!studentBranchId || e.branch_id !== studentBranchId) return false;
    if (studentRegId && e.regulation_id && e.regulation_id !== studentRegId) return false;
    return true;
  });

  // Branch-filtered paid tests (never show other branches' tests)
  const branchPaidTests = allExams.filter((e) => {
    if (e.is_free_branch_sample) return false;
    if (e.access_tier === "placement_pack") return false;
    if (!e.branch_id) return false;
    if (!studentBranchId || e.branch_id !== studentBranchId) return false;
    if (studentRegId && e.regulation_id && e.regulation_id !== studentRegId) return false;
    return true;
  });

  const placementTests = allExams.filter(
    (e) =>
      e.mode === "college" &&
      !e.branch_id &&
      (e.access_tier === "placement_pack" || e.test_category === "placement_prep" || !e.is_free_branch_sample)
  );

  const visibleExams = allExams.filter((e) => {
    if (e.branch_id && (!studentBranchId || e.branch_id !== studentBranchId)) return false;
    if (e.regulation_id && studentRegId && e.regulation_id !== studentRegId) return false;
    return true;
  });

  const allSubjects = (subjectsRes.data ?? []) as AcademicSubjectItem[];
  const branchSubjects = allSubjects.filter((s) => {
    if (!s.branch_id) return false;
    if (!studentBranchId || s.branch_id !== studentBranchId) return false;
    if (studentRegId && s.regulation_id && s.regulation_id !== studentRegId) return false;
    return true;
  });

  const results: DashboardResultItem[] = (resultsRes.data ?? []).map((r) => {
    const ex = Array.isArray(r.examhub_examinations)
      ? r.examhub_examinations[0]
      : r.examhub_examinations;
    return {
      id: r.id,
      attempt_id: r.attempt_id,
      examination_id: r.examination_id,
      exam_title: ex?.title ?? "Examination",
      exam_mode: ex?.mode ?? "college",
      total_questions: r.total_questions,
      correct_count: r.correct_count,
      incorrect_count: r.incorrect_count,
      unanswered_count: r.unanswered_count,
      total_marks: Number(r.total_marks),
      obtained_marks: Number(r.obtained_marks),
      percentage: Number(r.percentage),
      time_taken_seconds: r.time_taken_seconds,
      topic_breakdown: Array.isArray(r.topic_breakdown) ? r.topic_breakdown : [],
      evaluated_at: r.evaluated_at,
    };
  });

  const totalCompleted = results.length;
  const averagePercentage =
    totalCompleted > 0
      ? Number(
          (results.reduce((acc, r) => acc + r.percentage, 0) / totalCompleted).toFixed(1)
        )
      : 0;
  const highestScore =
    totalCompleted > 0 ? Math.max(...results.map((r) => r.percentage)) : 0;

  const subjectAgg = new Map<string, { sumAccuracy: number; count: number }>();
  for (const r of results) {
    for (const tb of r.topic_breakdown) {
      const curr = subjectAgg.get(tb.subjectName) ?? { sumAccuracy: 0, count: 0 };
      curr.sumAccuracy += Number(tb.accuracyPercentage || 0);
      curr.count += 1;
      subjectAgg.set(tb.subjectName, curr);
    }
  }

  const subjectPerformance = Array.from(subjectAgg.entries()).map(([subject, val]) => ({
    subject,
    accuracy: Number((val.sumAccuracy / val.count).toFixed(1)),
    attempts: val.count,
  }));

  const weakTopics = subjectPerformance
    .filter((s) => s.accuracy < 60)
    .map((s) => s.subject);

  const activeSubscriptions = (subsRes.data ?? []).map((s) => {
    const p = Array.isArray(s.examhub_plans) ? s.examhub_plans[0] : s.examhub_plans;
    return {
      id: s.id,
      status: s.status,
      starts_at: s.starts_at,
      expires_at: s.expires_at,
      plan_name: p?.name ?? "Plan",
    };
  });

  const syllabusDocuments = await Promise.all(
    ((docsRes.data ?? []) as Array<{
      id: string;
      title: string;
      semester_number: number | null;
      source_url: string | null;
      storage_path: string | null;
    }>).map(async (doc) => {
      let signedUrl: string | null = null;
      if (doc.storage_path) {
        const { data: signed } = await db.storage
          .from("examhub-syllabus-pdfs")
          .createSignedUrl(doc.storage_path, 3600);
        signedUrl = signed?.signedUrl ?? null;
      }
      return { ...doc, signed_url: signedUrl };
    })
  );

  return {
    exams: visibleExams,
    freeBranchTests,
    branchPaidTests,
    placementTests,
    results,
    subjects: allSubjects,
    branchSubjects,
    units: (unitsRes.data ?? []) as AcademicUnitItem[],
    topics: (topicsRes.data ?? []) as AcademicTopicItem[],
    chapters: chaptersRes.data ?? [],
    syllabusDocuments,
    activeSubscriptions,
    stats: {
      totalCompleted,
      averagePercentage,
      highestScore,
    },
    subjectPerformance,
    weakTopics,
  };
}
