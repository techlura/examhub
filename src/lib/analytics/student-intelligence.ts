export const PERFORMANCE_THRESHOLDS = {
  minAnsweredForClassification: 3,
  strongAccuracy: 80,
  improvingAccuracy: 65,
  improvingTrendDelta: 10,
  needsPracticeAccuracy: 50,
} as const;

export type MasteryClassification =
  | "Strong"
  | "Improving"
  | "Needs Practice"
  | "Weak"
  | "Insufficient Data";

export interface RawStudentResultRow {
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
  evaluated_at: string;
}

export interface RawEvaluatedAnswerRecord {
  attemptId: string;
  questionId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string | null;
  unitId: string | null;
  unitLabel: string | null;
  topicId: string | null;
  topicTitle: string | null;
  difficulty: "easy" | "medium" | "hard";
  isCorrect: boolean;
  isUnanswered: boolean;
  evaluatedAt: string;
}

export interface RawExamForRecommendation {
  id: string;
  title: string;
  mode: "school" | "college";
  test_category: string;
  subject_id: string | null;
  branch_id: string | null;
  semester_number: number | null;
  duration_minutes: number;
  total_questions: number;
  has_access: boolean;
  access_tier: string;
}

export interface RawSubjectForRecommendation {
  id: string;
  name: string;
  subject_code: string | null;
  semester_number: number | null;
  verification_status: string | null;
}

export interface PerformanceAreaStat {
  id: string;
  name: string;
  code: string | null;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  accuracy: number;
  trendDelta: number;
  classification: MasteryClassification;
  lastPracticedAt: string | null;
}

export interface SmartRecommendation {
  id: string;
  priority: number;
  kind:
    | "weak_topic"
    | "unit_practice"
    | "subject_improvement"
    | "recommended_exam"
    | "revision_mistakes"
    | "study_planner";
  title: string;
  reason: string;
  actionLabel: string;
  href: string;
  badge: string;
}

export interface AchievementDefinition {
  code: string;
  title: string;
  description: string;
}

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    code: "FIRST_QUIZ_COMPLETED",
    title: "First Quiz Completed",
    description: "Completed your first timed assessment on TECHLURA ExamHub.",
  },
  {
    code: "TEN_TESTS_COMPLETED",
    title: "10 Tests Completed",
    description: "Demonstrated consistency by completing 10 examinations.",
  },
  {
    code: "HUNDRED_QUESTIONS_PRACTICED",
    title: "100 Questions Practiced",
    description: "Answered 100 or more verified examination questions.",
  },
  {
    code: "SEVEN_DAY_STREAK",
    title: "7-Day Learning Streak",
    description: "Practiced or studied for 7 consecutive days.",
  },
  {
    code: "THIRTY_DAY_STREAK",
    title: "30-Day Learning Streak",
    description: "Maintained an active learning streak for 30 consecutive days.",
  },
  {
    code: "EIGHTY_PERCENT_ACCURACY",
    title: "80% Accuracy",
    description: "Achieved at least 80% overall accuracy across 10+ answered questions.",
  },
  {
    code: "SUBJECT_MASTER",
    title: "Subject Master",
    description: "Reached 85%+ accuracy in any subject with 10+ answered questions.",
  },
  {
    code: "REVISION_CHAMPION",
    title: "Revision Champion",
    description: "Reviewed or mastered 10+ previously missed questions in the Revision Centre.",
  },
];

export function classifyPerformance(params: {
  answeredCount: number;
  accuracy: number;
  trendDelta?: number;
}): MasteryClassification {
  const { answeredCount, accuracy, trendDelta = 0 } = params;
  if (answeredCount < PERFORMANCE_THRESHOLDS.minAnsweredForClassification) {
    return "Insufficient Data";
  }
  if (accuracy >= PERFORMANCE_THRESHOLDS.strongAccuracy) {
    return "Strong";
  }
  if (
    accuracy >= PERFORMANCE_THRESHOLDS.improvingAccuracy ||
    trendDelta >= PERFORMANCE_THRESHOLDS.improvingTrendDelta
  ) {
    return "Improving";
  }
  if (accuracy >= PERFORMANCE_THRESHOLDS.needsPracticeAccuracy) {
    return "Needs Practice";
  }
  return "Weak";
}

function toIstDateKey(iso: string): string | null {
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return null;
  // Convert to IST (+05:30) calendar day string YYYY-MM-DD so streaks match local student day
  const ist = new Date(ms + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function computeLearningStreaks(
  activityTimestamps: string[],
  nowMs: number = Date.now()
): { currentStreak: number; bestStreak: number } {
  const daySet = new Set<string>();
  for (const ts of activityTimestamps) {
    const key = toIstDateKey(ts);
    if (key) daySet.add(key);
  }
  if (daySet.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const sortedDays = Array.from(daySet).sort();
  const toEpochDay = (yyyyMmDd: string) =>
    Math.floor(Date.parse(`${yyyyMmDd}T00:00:00Z`) / 86_400_000);

  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    if (toEpochDay(sortedDays[i]) - toEpochDay(sortedDays[i - 1]) === 1) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 1;
    }
  }

  const todayKey = toIstDateKey(new Date(nowMs).toISOString())!;
  const yesterdayKey = toIstDateKey(new Date(nowMs - 86_400_000).toISOString())!;
  const lastDay = sortedDays[sortedDays.length - 1];

  let currentStreak = 0;
  if (lastDay === todayKey || lastDay === yesterdayKey) {
    currentStreak = 1;
    for (let i = sortedDays.length - 1; i > 0; i--) {
      if (toEpochDay(sortedDays[i]) - toEpochDay(sortedDays[i - 1]) === 1) {
        currentStreak += 1;
      } else {
        break;
      }
    }
  }

  return { currentStreak, bestStreak };
}

function aggregateByKey(
  answers: RawEvaluatedAnswerRecord[],
  keyFn: (a: RawEvaluatedAnswerRecord) => { id: string; name: string; code: string | null } | null
): PerformanceAreaStat[] {
  const buckets = new Map<
    string,
    {
      id: string;
      name: string;
      code: string | null;
      records: RawEvaluatedAnswerRecord[];
    }
  >();

  for (const a of answers) {
    const info = keyFn(a);
    if (!info) continue;
    const existing = buckets.get(info.id) ?? {
      id: info.id,
      name: info.name,
      code: info.code,
      records: [],
    };
    existing.records.push(a);
    buckets.set(info.id, existing);
  }

  const stats: PerformanceAreaStat[] = [];
  for (const bucket of buckets.values()) {
    const chronological = [...bucket.records].sort(
      (x, y) => new Date(x.evaluatedAt).getTime() - new Date(y.evaluatedAt).getTime()
    );
    const nonSkipped = chronological.filter((r) => !r.isUnanswered);
    const correctCount = nonSkipped.filter((r) => r.isCorrect).length;
    const incorrectCount = nonSkipped.length - correctCount;
    const skippedCount = chronological.length - nonSkipped.length;
    const accuracy =
      nonSkipped.length > 0 ? Number(((correctCount / nonSkipped.length) * 100).toFixed(1)) : 0;

    let trendDelta = 0;
    if (nonSkipped.length >= 4) {
      const mid = Math.floor(nonSkipped.length / 2);
      const firstHalf = nonSkipped.slice(0, mid);
      const secondHalf = nonSkipped.slice(mid);
      const acc1 =
        (firstHalf.filter((r) => r.isCorrect).length / firstHalf.length) * 100;
      const acc2 =
        (secondHalf.filter((r) => r.isCorrect).length / secondHalf.length) * 100;
      trendDelta = Number((acc2 - acc1).toFixed(1));
    }

    stats.push({
      id: bucket.id,
      name: bucket.name,
      code: bucket.code,
      answeredCount: nonSkipped.length,
      correctCount,
      incorrectCount,
      skippedCount,
      accuracy,
      trendDelta,
      classification: classifyPerformance({
        answeredCount: nonSkipped.length,
        accuracy,
        trendDelta,
      }),
      lastPracticedAt: chronological[chronological.length - 1]?.evaluatedAt ?? null,
    });
  }

  return stats.sort((a, b) => b.answeredCount - a.answeredCount || a.accuracy - b.accuracy);
}

export function buildStudentIntelligenceReport(params: {
  results: RawStudentResultRow[];
  answers: RawEvaluatedAnswerRecord[];
  completedSessionTimestamps?: string[];
  completedSessionMinutes?: number;
  nowMs?: number;
}) {
  const {
    results,
    answers,
    completedSessionTimestamps = [],
    completedSessionMinutes = 0,
    nowMs = Date.now(),
  } = params;

  const totalTestsAttempted = results.length;
  const totalCorrect = results.reduce((acc, r) => acc + r.correct_count, 0);
  const totalIncorrect = results.reduce((acc, r) => acc + r.incorrect_count, 0);
  const totalSkipped = results.reduce((acc, r) => acc + r.unanswered_count, 0);
  const totalQuestionsAnswered = totalCorrect + totalIncorrect;

  const overallAccuracyPercentage =
    totalQuestionsAnswered > 0
      ? Number(((totalCorrect / totalQuestionsAnswered) * 100).toFixed(1))
      : 0;

  const averageTestScore =
    totalTestsAttempted > 0
      ? Number(
          (results.reduce((acc, r) => acc + Number(r.percentage || 0), 0) / totalTestsAttempted).toFixed(
            1
          )
        )
      : 0;

  const highestScore =
    totalTestsAttempted > 0 ? Math.max(...results.map((r) => Number(r.percentage || 0))) : 0;

  const totalStudyTimeSeconds =
    results.reduce((acc, r) => acc + Number(r.time_taken_seconds || 0), 0) +
    completedSessionMinutes * 60;

  const streakDates = [
    ...results.map((r) => r.evaluated_at),
    ...completedSessionTimestamps,
  ];
  const { currentStreak, bestStreak } = computeLearningStreaks(streakDates, nowMs);

  const subjectStats = aggregateByKey(answers, (a) => ({
    id: a.subjectId,
    name: a.subjectName,
    code: a.subjectCode,
  }));

  const unitStats = aggregateByKey(answers, (a) =>
    a.unitId
      ? {
          id: a.unitId,
          name: `${a.subjectCode ? `${a.subjectCode} • ` : ""}${a.unitLabel || "Unit"}`,
          code: a.subjectCode,
        }
      : null
  );

  const topicStats = aggregateByKey(answers, (a) =>
    a.topicId
      ? {
          id: a.topicId,
          name: `${a.topicTitle || "Topic"} (${a.subjectCode || a.subjectName})`,
          code: a.subjectCode,
        }
      : null
  );

  const difficultyStats = (["easy", "medium", "hard"] as const).map((diff) => {
    const subset = answers.filter((a) => a.difficulty === diff && !a.isUnanswered);
    const correct = subset.filter((a) => a.isCorrect).length;
    return {
      difficulty: diff,
      answered: subset.length,
      correct,
      incorrect: subset.length - correct,
      accuracy: subset.length > 0 ? Number(((correct / subset.length) * 100).toFixed(1)) : 0,
    };
  });

  // Weekly learning activity (last 7 IST days)
  const weeklyActivity: Array<{
    date: string;
    label: string;
    tests: number;
    questionsAnswered: number;
  }> = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(nowMs - offset * 86_400_000);
    const key = toIstDateKey(d.toISOString())!;
    const dayResults = results.filter((r) => toIstDateKey(r.evaluated_at) === key);
    weeklyActivity.push({
      date: key,
      label: key.slice(5), // MM-DD
      tests: dayResults.length,
      questionsAnswered: dayResults.reduce(
        (sum, r) => sum + r.correct_count + r.incorrect_count,
        0
      ),
    });
  }

  const weakSubjects = subjectStats.filter(
    (s) => s.classification === "Weak" || s.classification === "Needs Practice"
  );
  const strongSubjects = subjectStats.filter((s) => s.classification === "Strong");
  const weakTopics = topicStats.filter(
    (t) => t.classification === "Weak" || t.classification === "Needs Practice"
  );
  const strongTopics = topicStats.filter((t) => t.classification === "Strong");

  return {
    kpis: {
      totalTestsAttempted,
      totalQuestionsAnswered,
      totalCorrect,
      totalIncorrect,
      totalSkipped,
      overallAccuracyPercentage,
      averageTestScore,
      highestScore,
      totalStudyTimeSeconds,
      currentLearningStreak: currentStreak,
      bestLearningStreak: bestStreak,
    },
    subjectStats,
    unitStats,
    topicStats,
    difficultyStats,
    weeklyActivity,
    weakSubjects,
    strongSubjects,
    weakTopics,
    strongTopics,
  };
}

export function buildSmartRecommendations(params: {
  studentCategory: "school" | "college" | null;
  currentSemester: number | null;
  report: ReturnType<typeof buildStudentIntelligenceReport>;
  branchSubjects: RawSubjectForRecommendation[];
  entitledExams: RawExamForRecommendation[];
  incorrectQuestionCount: number;
  unansweredQuestionCount: number;
}): {
  recommendations: SmartRecommendation[];
  recommendedExams: RawExamForRecommendation[];
} {
  const {
    studentCategory,
    currentSemester,
    report,
    branchSubjects,
    entitledExams,
    incorrectQuestionCount,
    unansweredQuestionCount,
  } = params;

  const recs: SmartRecommendation[] = [];

  // Priority 1: Weak / Needs Practice topics or repeated mistakes
  if (incorrectQuestionCount > 0) {
    recs.push({
      id: "rev-incorrect",
      priority: 1,
      kind: "revision_mistakes",
      title: `Revise ${incorrectQuestionCount} Previously Incorrect Question${
        incorrectQuestionCount === 1 ? "" : "s"
      }`,
      reason: "Reviewing mistakes with solutions turns low-accuracy topics into reliable marks.",
      actionLabel: "Open Revision Centre",
      href: "/revision?filter=incorrect",
      badge: "High Priority",
    });
  }

  for (const weakTopic of report.weakTopics.slice(0, 2)) {
    recs.push({
      id: `weak-topic-${weakTopic.id}`,
      priority: 2,
      kind: "weak_topic",
      title: `Practise Weak Topic: ${weakTopic.name}`,
      reason: `${weakTopic.accuracy}% accuracy (${weakTopic.classification}) across ${weakTopic.answeredCount} questions.`,
      actionLabel: "Topic Practice",
      href: "/topic-practice",
      badge: `${weakTopic.accuracy}% Accuracy`,
    });
  }

  // Priority 2: Weak subjects & units needing practice
  for (const weakSubj of report.weakSubjects.slice(0, 2)) {
    recs.push({
      id: `weak-subj-${weakSubj.id}`,
      priority: 3,
      kind: "subject_improvement",
      title: `Strengthen ${weakSubj.code ? `${weakSubj.code} ` : ""}${weakSubj.name}`,
      reason: `${weakSubj.accuracy}% accuracy • Target 80%+ before semester examinations.`,
      actionLabel: "Open Unit Practice",
      href:
        studentCategory === "school"
          ? "/school"
          : `/unit-practice?subjectId=${encodeURIComponent(weakSubj.id)}`,
      badge: weakSubj.classification,
    });
  }

  // Priority 3: Unpracticed verified subjects in current semester
  const practicedSubjectIds = new Set(report.subjectStats.map((s) => s.id));
  const unpracticedCurrentSem = branchSubjects.filter(
    (s) =>
      s.verification_status === "verified" &&
      !practicedSubjectIds.has(s.id) &&
      (!currentSemester || s.semester_number === currentSemester)
  );
  for (const s of unpracticedCurrentSem.slice(0, 2)) {
    recs.push({
      id: `unpracticed-${s.id}`,
      priority: 4,
      kind: "unit_practice",
      title: `Start Verified Syllabus: ${s.subject_code ? `${s.subject_code} ` : ""}${s.name}`,
      reason: `Not practiced yet • Semester ${s.semester_number || currentSemester || ""} syllabus.`,
      actionLabel: "Explore Units",
      href: `/unit-practice?subjectId=${encodeURIComponent(s.id)}`,
      badge: "Not Practiced",
    });
  }

  // Priority 4: Unanswered retry
  if (unansweredQuestionCount > 0) {
    recs.push({
      id: "rev-unanswered",
      priority: 5,
      kind: "revision_mistakes",
      title: `Retry ${unansweredQuestionCount} Unanswered Question${
        unansweredQuestionCount === 1 ? "" : "s"
      }`,
      reason: "Completing skipped questions builds exam pacing and confidence.",
      actionLabel: "Retry Now",
      href: "/revision?filter=unanswered",
      badge: "Time Pacing",
    });
  }

  // Priority 5: Study Planner guidance if fewer recommendations exist
  if (recs.length < 3) {
    recs.push({
      id: "plan-study",
      priority: 6,
      kind: "study_planner",
      title: "Set Daily & Weekly Exam Goals in Study Planner",
      reason: "Consistent 30–45 minute study sessions build a 7-day learning streak.",
      actionLabel: "Open Study Planner",
      href: "/study-planner",
      badge: "Planner",
    });
  }

  // Entitled Exams ONLY for "Recommended For You"
  const accessibleExams = entitledExams.filter((e) => e.has_access);
  const weakSubjectIdSet = new Set(report.weakSubjects.map((s) => s.id));
  const sortedExams = [...accessibleExams].sort((a, b) => {
    const aWeak = a.subject_id && weakSubjectIdSet.has(a.subject_id) ? 0 : 1;
    const bWeak = b.subject_id && weakSubjectIdSet.has(b.subject_id) ? 0 : 1;
    if (aWeak !== bWeak) return aWeak - bWeak;
    const aCurSem = currentSemester && a.semester_number === currentSemester ? 0 : 1;
    const bCurSem = currentSemester && b.semester_number === currentSemester ? 0 : 1;
    return aCurSem - bCurSem;
  });

  for (const exam of sortedExams.slice(0, 2)) {
    recs.push({
      id: `rec-exam-${exam.id}`,
      priority: 4,
      kind: "recommended_exam",
      title: `Take Examination: ${exam.title}`,
      reason: `${exam.total_questions} Qs • ${exam.duration_minutes} mins • Unlocked on your plan.`,
      actionLabel: "Open Exam",
      href: `/exams/${exam.id}`,
      badge: exam.access_tier === "free" ? "Free" : "Included",
    });
  }

  return {
    recommendations: recs.sort((a, b) => a.priority - b.priority).slice(0, 6),
    recommendedExams: sortedExams.slice(0, 4),
  };
}

export function evaluateEarnedAchievements(params: {
  report: ReturnType<typeof buildStudentIntelligenceReport>;
  reviewedOrMasteredRevisionCount: number;
}): AchievementDefinition[] {
  const { report, reviewedOrMasteredRevisionCount } = params;
  const k = report.kpis;
  const earnedCodes = new Set<string>();

  if (k.totalTestsAttempted >= 1) earnedCodes.add("FIRST_QUIZ_COMPLETED");
  if (k.totalTestsAttempted >= 10) earnedCodes.add("TEN_TESTS_COMPLETED");
  if (k.totalQuestionsAnswered >= 100) earnedCodes.add("HUNDRED_QUESTIONS_PRACTICED");
  if (k.bestLearningStreak >= 7) earnedCodes.add("SEVEN_DAY_STREAK");
  if (k.bestLearningStreak >= 30) earnedCodes.add("THIRTY_DAY_STREAK");
  if (k.totalQuestionsAnswered >= 10 && k.overallAccuracyPercentage >= 80) {
    earnedCodes.add("EIGHTY_PERCENT_ACCURACY");
  }
  if (report.subjectStats.some((s) => s.answeredCount >= 10 && s.accuracy >= 85)) {
    earnedCodes.add("SUBJECT_MASTER");
  }
  if (reviewedOrMasteredRevisionCount >= 10) {
    earnedCodes.add("REVISION_CHAMPION");
  }

  return ACHIEVEMENT_CATALOG.filter((def) => earnedCodes.has(def.code));
}
