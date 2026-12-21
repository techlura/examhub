export interface AdminPlatformAnalyticsInput {
  totalRegisteredStudents: number;
  attempts: Array<{
    id: string;
    user_id: string;
    examination_id: string;
    status: string;
    created_at: string;
    question_order: string[];
  }>;
  results: Array<{
    id: string;
    examination_id: string;
    user_id: string;
    correct_count: number;
    incorrect_count: number;
    percentage: number;
    evaluated_at: string;
    topic_breakdown: Array<{
      subjectId?: string;
      subjectName?: string;
      totalQuestions?: number;
      correctCount?: number;
      incorrectCount?: number;
    }>;
  }>;
  examinations: Array<{
    id: string;
    title: string;
    mode: string;
  }>;
  questions: Array<{
    id: string;
    is_published: boolean;
    source_type: string | null;
    verification_status: string | null;
  }>;
  nowMs?: number;
}

export function buildAdminIntelligenceReport(input: AdminPlatformAnalyticsInput) {
  const { totalRegisteredStudents, attempts, results, examinations, questions, nowMs = Date.now() } =
    input;

  const thirtyDaysAgoMs = nowMs - 30 * 86_400_000;
  const activeStudentIds = new Set<string>();
  for (const a of attempts) {
    if (new Date(a.created_at).getTime() >= thirtyDaysAgoMs) {
      activeStudentIds.add(a.user_id);
    }
  }

  const totalCorrect = results.reduce((s, r) => s + Number(r.correct_count || 0), 0);
  const totalIncorrect = results.reduce((s, r) => s + Number(r.incorrect_count || 0), 0);
  const totalEvaluated = totalCorrect + totalIncorrect;
  const averagePlatformAccuracy =
    totalEvaluated > 0 ? Number(((totalCorrect / totalEvaluated) * 100).toFixed(1)) : 0;

  // Most practiced subjects & most difficult topics (aggregated from topic_breakdown JSON)
  const subjectAgg = new Map<
    string,
    { subjectName: string; attempts: number; totalQuestions: number; correctCount: number }
  >();

  for (const r of results) {
    for (const tb of Array.isArray(r.topic_breakdown) ? r.topic_breakdown : []) {
      const name = tb.subjectName || "General";
      const curr = subjectAgg.get(name) ?? {
        subjectName: name,
        attempts: 0,
        totalQuestions: 0,
        correctCount: 0,
      };
      curr.attempts += 1;
      curr.totalQuestions += Number(tb.totalQuestions || 0);
      curr.correctCount += Number(tb.correctCount || 0);
      subjectAgg.set(name, curr);
    }
  }

  const subjectList = Array.from(subjectAgg.values()).map((s) => ({
    ...s,
    accuracy:
      s.totalQuestions > 0 ? Number(((s.correctCount / s.totalQuestions) * 100).toFixed(1)) : 0,
  }));

  const mostPracticedSubjects = [...subjectList]
    .sort((a, b) => b.totalQuestions - a.totalQuestions)
    .slice(0, 6);

  const mostDifficultAreas = [...subjectList]
    .filter((s) => s.totalQuestions >= 5)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 6);

  // Popular examinations
  const examMap = new Map(examinations.map((e) => [e.id, e]));
  const examAttemptCounts = new Map<string, number>();
  const questionUseCounts = new Map<string, number>();

  for (const a of attempts) {
    examAttemptCounts.set(a.examination_id, (examAttemptCounts.get(a.examination_id) ?? 0) + 1);
    for (const qId of Array.isArray(a.question_order) ? a.question_order : []) {
      questionUseCounts.set(qId, (questionUseCounts.get(qId) ?? 0) + 1);
    }
  }

  const popularExaminations = Array.from(examAttemptCounts.entries())
    .map(([examId, attemptCount]) => {
      const ex = examMap.get(examId);
      return {
        examinationId: examId,
        title: ex?.title || "Examination",
        mode: ex?.mode || "college",
        attemptCount,
      };
    })
    .sort((a, b) => b.attemptCount - a.attemptCount)
    .slice(0, 6);

  // 7-day platform engagement trend
  const engagementTrends7d: Array<{ date: string; label: string; attempts: number }> = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dayStr = new Date(nowMs - offset * 86_400_000).toISOString().slice(0, 10);
    const dayAttempts = attempts.filter((a) => (a.created_at || "").slice(0, 10) === dayStr).length;
    engagementTrends7d.push({
      date: dayStr,
      label: dayStr.slice(5),
      attempts: dayAttempts,
    });
  }

  const questionUsageStats = {
    totalQuestions: questions.length,
    publishedQuestions: questions.filter((q) => q.is_published).length,
    questionsServedInAttempts: questionUseCounts.size,
    totalQuestionDeliveries: Array.from(questionUseCounts.values()).reduce((a, b) => a + b, 0),
  };

  return {
    totalRegisteredStudents,
    activeStudents30d: activeStudentIds.size,
    totalTestAttempts: attempts.length,
    completedTestAttempts: results.length,
    averagePlatformAccuracy,
    mostPracticedSubjects,
    mostDifficultAreas,
    popularExaminations,
    engagementTrends7d,
    questionUsageStats,
  };
}
