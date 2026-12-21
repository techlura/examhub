import type { CurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import {
  getStudentDashboardData,
  type AcademicSubjectItem,
  type AcademicTopicItem,
  type AcademicUnitItem,
} from "@/lib/data/student-dashboard";
import {
  ACHIEVEMENT_CATALOG,
  buildSmartRecommendations,
  buildStudentIntelligenceReport,
  evaluateEarnedAchievements,
  type RawEvaluatedAnswerRecord,
} from "@/lib/analytics/student-intelligence";

export interface RevisionQuestionItem {
  questionId: string;
  attemptId: string;
  examTitle: string;
  evaluatedAt: string;
  prompt: string;
  explanation: string;
  solutionSteps: string | null;
  answerText: string | null;
  difficulty: "easy" | "medium" | "hard";
  subjectId: string;
  subjectName: string;
  subjectCode: string | null;
  regulationId: string | null;
  semesterNumber: number | null;
  unitId: string | null;
  unitLabel: string | null;
  topicId: string | null;
  topicTitle: string | null;
  isIncorrect: boolean;
  isUnanswered: boolean;
  isBookmarked: boolean;
  selectedOptionText: string | null;
  correctOptionText: string | null;
  revisionStatus: "pending" | "reviewed" | "mastered";
  retryCount: number;
}

export async function getStudentIntelligenceBundle(
  session: CurrentSessionContext,
  existingDashboard?: Awaited<ReturnType<typeof getStudentDashboardData>>
) {
  const dashboard = existingDashboard ?? (await getStudentDashboardData(session));
  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;

  if (!db) {
    const emptyReport = buildStudentIntelligenceReport({ results: [], answers: [] });
    return {
      dashboard,
      report: emptyReport,
      recommendations: [],
      recommendedExams: [],
      achievements: ACHIEVEMENT_CATALOG.map((a) => ({
        ...a,
        unlocked: false,
        unlockedAt: null as string | null,
      })),
      revisionItems: [] as RevisionQuestionItem[],
      phase6MigrationNeeded: false,
    };
  }

  // Load finalized attempts, answers, bookmarks, and optional Phase 6 tables
  const [attemptsRes, answersRes, bookmarksRes, sessionsRes, revProgRes, achRes] =
    await Promise.all([
      db
        .from("examhub_exam_attempts")
        .select("id, examination_id, status, question_order, submitted_at, created_at, examhub_examinations(title)")
        .eq("user_id", session.userId)
        .in("status", ["submitted", "auto_submitted"])
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("examhub_exam_answers")
        .select("attempt_id, question_id, selected_option_id")
        .eq("user_id", session.userId),
      db
        .from("examhub_question_bookmarks")
        .select("question_id")
        .eq("user_id", session.userId),
      db
        .from("examhub_study_sessions")
        .select("duration_minutes, status, completed_at")
        .eq("user_id", session.userId)
        .eq("status", "completed"),
      db
        .from("examhub_revision_progress")
        .select("question_id, status, retry_count")
        .eq("user_id", session.userId),
      db
        .from("examhub_student_achievements")
        .select("achievement_code, unlocked_at")
        .eq("user_id", session.userId),
    ]);

  const phase6MigrationNeeded = Boolean(
    sessionsRes.error?.message?.includes("does not exist") ||
      revProgRes.error?.message?.includes("does not exist") ||
      achRes.error?.message?.includes("does not exist")
  );

  const finalizedAttempts = attemptsRes.data ?? [];
  const attemptIds = new Set(finalizedAttempts.map((a) => a.id));
  const resultByAttempt = new Map(dashboard.results.map((r) => [r.attempt_id, r]));

  const bookmarkedIds = new Set((bookmarksRes.data ?? []).map((b) => b.question_id));
  const allFinalizedQuestionIds = Array.from(
    new Set([
      ...finalizedAttempts.flatMap((a) =>
        Array.isArray(a.question_order) ? (a.question_order as string[]) : []
      ),
      ...Array.from(bookmarkedIds),
    ])
  );

  const questionMap = new Map<
    string,
    {
      id: string;
      subject_id: string;
      unit_id: string | null;
      topic_id: string | null;
      difficulty: "easy" | "medium" | "hard";
      prompt: string;
      explanation: string;
      answer_text: string | null;
      solution_steps: string | null;
      verification_status: string | null;
      is_published: boolean;
    }
  >();
  const optionsByQuestion = new Map<
    string,
    Array<{ id: string; option_label: string; option_text: string; is_correct: boolean }>
  >();

  if (allFinalizedQuestionIds.length > 0) {
    const [qRes, optRes] = await Promise.all([
      db
        .from("examhub_questions")
        .select(
          "id, subject_id, unit_id, topic_id, difficulty, prompt, explanation, answer_text, solution_steps, verification_status, is_published"
        )
        .in("id", allFinalizedQuestionIds),
      db
        .from("examhub_question_options")
        .select("id, question_id, option_label, option_text, is_correct")
        .in("question_id", allFinalizedQuestionIds)
        .order("sort_order", { ascending: true }),
    ]);

    for (const q of qRes.data ?? []) {
      questionMap.set(q.id, q);
    }
    for (const o of optRes.data ?? []) {
      const arr = optionsByQuestion.get(o.question_id) ?? [];
      arr.push(o);
      optionsByQuestion.set(o.question_id, arr);
    }
  }

  const subjectById = new Map<string, AcademicSubjectItem>(
    dashboard.subjects.map((s) => [s.id, s])
  );
  const unitById = new Map<string, AcademicUnitItem>(dashboard.units.map((u) => [u.id, u]));
  const topicById = new Map<string, AcademicTopicItem>(dashboard.topics.map((t) => [t.id, t]));

  const answerLookup = new Map<string, string | null>();
  for (const ans of answersRes.data ?? []) {
    if (attemptIds.has(ans.attempt_id)) {
      answerLookup.set(`${ans.attempt_id}:${ans.question_id}`, ans.selected_option_id);
    }
  }

  const revProgMap = new Map(
    (revProgRes.error ? [] : revProgRes.data ?? []).map((r) => [
      r.question_id,
      { status: r.status as "pending" | "reviewed" | "mastered", retryCount: Number(r.retry_count || 0) },
    ])
  );

  const evaluatedAnswers: RawEvaluatedAnswerRecord[] = [];
  const revisionByQ = new Map<string, RevisionQuestionItem>();

  for (const attempt of finalizedAttempts) {
    const resRow = resultByAttempt.get(attempt.id);
    const examMeta = Array.isArray(attempt.examhub_examinations)
      ? attempt.examhub_examinations[0]
      : attempt.examhub_examinations;
    const evalAt = resRow?.evaluated_at || attempt.submitted_at || attempt.created_at;
    const qOrder: string[] = Array.isArray(attempt.question_order)
      ? (attempt.question_order as string[])
      : [];

    for (const qId of qOrder) {
      const q = questionMap.get(qId);
      if (!q) continue;
      const opts = optionsByQuestion.get(qId) ?? [];
      const correctOpt = opts.find((o) => o.is_correct) ?? null;
      const selectedOptId = answerLookup.get(`${attempt.id}:${qId}`) ?? null;
      const selectedOpt = selectedOptId ? opts.find((o) => o.id === selectedOptId) ?? null : null;
      const isUnanswered = !selectedOptId;
      const isCorrect = !isUnanswered && Boolean(correctOpt && selectedOptId === correctOpt.id);

      const subj = subjectById.get(q.subject_id);
      const unit = q.unit_id ? unitById.get(q.unit_id) : undefined;
      const topic = q.topic_id ? topicById.get(q.topic_id) : undefined;

      evaluatedAnswers.push({
        attemptId: attempt.id,
        questionId: qId,
        subjectId: q.subject_id,
        subjectName: subj?.name ?? "General",
        subjectCode: subj?.subject_code ?? null,
        unitId: q.unit_id,
        unitLabel: unit ? `Unit ${unit.unit_number}: ${unit.title}` : null,
        topicId: q.topic_id,
        topicTitle: topic?.title ?? null,
        difficulty: q.difficulty,
        isCorrect,
        isUnanswered,
        evaluatedAt: evalAt,
      });

      const isBookmarked = bookmarkedIds.has(qId);
      if ((!isCorrect || isBookmarked) && !revisionByQ.has(qId)) {
        const prog = revProgMap.get(qId);
        revisionByQ.set(qId, {
          questionId: qId,
          attemptId: attempt.id,
          examTitle: resRow?.exam_title || examMeta?.title || "Examination",
          evaluatedAt: evalAt,
          prompt: q.prompt,
          explanation: q.explanation,
          solutionSteps: q.solution_steps,
          answerText: q.answer_text,
          difficulty: q.difficulty,
          subjectId: q.subject_id,
          subjectName: subj?.name ?? "General",
          subjectCode: subj?.subject_code ?? null,
          regulationId: subj?.regulation_id ?? null,
          semesterNumber: subj?.semester_number ?? null,
          unitId: q.unit_id,
          unitLabel: unit ? `Unit ${unit.unit_number}: ${unit.title}` : null,
          topicId: q.topic_id,
          topicTitle: topic?.title ?? null,
          isIncorrect: !isUnanswered && !isCorrect,
          isUnanswered,
          isBookmarked,
          selectedOptionText: selectedOpt
            ? `${selectedOpt.option_label}. ${selectedOpt.option_text}`
            : null,
          correctOptionText: correctOpt
            ? `${correctOpt.option_label}. ${correctOpt.option_text}`
            : q.answer_text,
          revisionStatus: prog?.status ?? "pending",
          retryCount: prog?.retryCount ?? 0,
        });
      }
    }
  }

  // Also include standalone bookmarked questions if user bookmarked from another context
  for (const qId of bookmarkedIds) {
    if (revisionByQ.has(qId)) continue;
    const q = questionMap.get(qId);
    if (!q) continue;
    const opts = optionsByQuestion.get(qId) ?? [];
    const correctOpt = opts.find((o) => o.is_correct) ?? null;
    const subj = subjectById.get(q.subject_id);
    const unit = q.unit_id ? unitById.get(q.unit_id) : undefined;
    const topic = q.topic_id ? topicById.get(q.topic_id) : undefined;
    const prog = revProgMap.get(qId);
    revisionByQ.set(qId, {
      questionId: qId,
      attemptId: "",
      examTitle: "Bookmarked Question",
      evaluatedAt: "",
      prompt: q.prompt,
      explanation: q.explanation,
      solutionSteps: q.solution_steps,
      answerText: q.answer_text,
      difficulty: q.difficulty,
      subjectId: q.subject_id,
      subjectName: subj?.name ?? "General",
      subjectCode: subj?.subject_code ?? null,
      regulationId: subj?.regulation_id ?? null,
      semesterNumber: subj?.semester_number ?? null,
      unitId: q.unit_id,
      unitLabel: unit ? `Unit ${unit.unit_number}: ${unit.title}` : null,
      topicId: q.topic_id,
      topicTitle: topic?.title ?? null,
      isIncorrect: false,
      isUnanswered: false,
      isBookmarked: true,
      selectedOptionText: null,
      correctOptionText: correctOpt
        ? `${correctOpt.option_label}. ${correctOpt.option_text}`
        : q.answer_text,
      revisionStatus: prog?.status ?? "pending",
      retryCount: prog?.retryCount ?? 0,
    });
  }

  const completedSessions = sessionsRes.error ? [] : sessionsRes.data ?? [];
  const completedSessionMinutes = completedSessions.reduce(
    (sum, s) => sum + Number(s.duration_minutes || 0),
    0
  );
  const completedSessionTimestamps = completedSessions
    .map((s) => s.completed_at)
    .filter((v): v is string => Boolean(v));

  const report = buildStudentIntelligenceReport({
    results: dashboard.results,
    answers: evaluatedAnswers,
    completedSessionTimestamps,
    completedSessionMinutes,
  });

  const revisionItems = Array.from(revisionByQ.values());
  const incorrectQuestionCount = revisionItems.filter((i) => i.isIncorrect).length;
  const unansweredQuestionCount = revisionItems.filter((i) => i.isUnanswered).length;
  const reviewedOrMasteredRevisionCount = Array.from(revProgMap.values()).filter(
    (p) => p.status === "reviewed" || p.status === "mastered"
  ).length;

  const { recommendations, recommendedExams } = buildSmartRecommendations({
    studentCategory: session.profile?.student_category ?? null,
    currentSemester: session.profile?.current_semester ?? null,
    report,
    branchSubjects: dashboard.branchSubjects,
    entitledExams: dashboard.exams,
    incorrectQuestionCount,
    unansweredQuestionCount,
  });

  // Evaluate achievements strictly from actual activity & persist idempotently
  const earnedDefs = evaluateEarnedAchievements({
    report,
    reviewedOrMasteredRevisionCount,
  });

  const existingAchMap = new Map(
    (achRes.error ? [] : achRes.data ?? []).map((a) => [a.achievement_code, a.unlocked_at as string])
  );

  const newlyUnlocked = earnedDefs.filter((def) => !existingAchMap.has(def.code));
  if (newlyUnlocked.length > 0 && !phase6MigrationNeeded) {
    const nowIso = new Date().toISOString();
    await db.from("examhub_student_achievements").upsert(
      newlyUnlocked.map((def) => ({
        user_id: session.userId,
        achievement_code: def.code,
        title: def.title,
        description: def.description,
        unlocked_at: nowIso,
      })),
      { onConflict: "user_id,achievement_code" }
    );
    for (const def of newlyUnlocked) {
      existingAchMap.set(def.code, nowIso);
    }
  }

  const achievements = ACHIEVEMENT_CATALOG.map((def) => {
    const unlockedAt = existingAchMap.get(def.code) ?? (earnedDefs.some((e) => e.code === def.code) ? new Date().toISOString() : null);
    return {
      ...def,
      unlocked: existingAchMap.has(def.code) || earnedDefs.some((e) => e.code === def.code),
      unlockedAt,
    };
  });

  return {
    dashboard,
    report,
    recommendations,
    recommendedExams,
    achievements,
    revisionItems,
    phase6MigrationNeeded,
  };
}
