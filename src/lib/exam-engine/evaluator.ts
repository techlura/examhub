import crypto from "crypto";

export interface RawOptionRecord {
  id: string;
  question_id: string;
  option_label: string;
  option_text: string;
  is_correct: boolean;
  sort_order: number;
}

export interface RawQuestionRecord {
  id: string;
  subject_id: string;
  subject_name?: string;
  chapter_id?: string | null;
  prompt: string;
  explanation: string;
  marks: number;
  difficulty: "easy" | "medium" | "hard";
  options: RawOptionRecord[];
}

export interface SanitizedOption {
  id: string;
  optionLabel: string;
  optionText: string;
}

export interface SanitizedQuestion {
  id: string;
  subjectId: string;
  subjectName: string;
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  marks: number;
  options: SanitizedOption[];
}

export interface EvaluatedQuestionReview {
  questionId: string;
  subjectName: string;
  prompt: string;
  explanation: string;
  marksAwarded: number;
  maxMarks: number;
  selectedOptionId: string | null;
  correctOptionId: string | null;
  isCorrect: boolean;
  isUnanswered: boolean;
  options: Array<{
    id: string;
    optionLabel: string;
    optionText: string;
    isCorrect: boolean;
  }>;
}

export interface TopicBreakdownItem {
  subjectId: string;
  subjectName: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  accuracyPercentage: number;
  isWeakTopic: boolean;
}

export interface EvaluationSummary {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  topicBreakdown: TopicBreakdownItem[];
  questionReviews: EvaluatedQuestionReview[];
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Strips is_correct and explanation before sending questions to an in-progress exam client.
 */
export function sanitizeQuestionsForActiveAttempt(
  questions: RawQuestionRecord[],
  questionOrder: string[],
  optionOrders: Record<string, string[]>
): SanitizedQuestion[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ordered: SanitizedQuestion[] = [];

  for (const qId of questionOrder) {
    const q = byId.get(qId);
    if (!q) continue;
    const optMap = new Map(q.options.map((o) => [o.id, o]));
    const optIds = optionOrders[qId] ?? q.options.map((o) => o.id);

    const sanitizedOptions: SanitizedOption[] = [];
    optIds.forEach((optId, idx) => {
      const opt = optMap.get(optId);
      if (!opt) return;
      sanitizedOptions.push({
        id: opt.id,
        optionLabel: String.fromCharCode(65 + idx),
        optionText: opt.option_text,
      });
    });

    ordered.push({
      id: q.id,
      subjectId: q.subject_id,
      subjectName: q.subject_name || "General",
      difficulty: q.difficulty,
      prompt: q.prompt,
      marks: Number(q.marks),
      options: sanitizedOptions,
    });
  }

  return ordered;
}

export function isAttemptExpired(
  expiresAtIso: string,
  nowMs: number = Date.now(),
  graceMs: number = 0
): boolean {
  const expiresMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(expiresMs)) return true;
  return nowMs > expiresMs + graceMs;
}

export function computeTimeTakenSeconds(
  startedAtIso: string,
  submittedAtMs: number,
  durationMinutes: number
): number {
  const startedMs = new Date(startedAtIso).getTime();
  if (Number.isNaN(startedMs)) return 0;
  const elapsed = Math.max(0, Math.floor((submittedAtMs - startedMs) / 1000));
  return Math.min(elapsed, durationMinutes * 60);
}

/**
 * Server-side authoritative evaluation of an exam attempt.
 * Never trusts marks, scores, or correctness flags from the client.
 */
export function evaluateAttemptOnServer(params: {
  questions: RawQuestionRecord[];
  questionOrder: string[];
  marksPerQuestion: number;
  negativeMarksPerWrong: number;
  marksOverrides?: Record<string, number>;
  answersByQuestionId: Record<string, string | null>;
}): EvaluationSummary {
  const {
    questions,
    questionOrder,
    marksPerQuestion,
    negativeMarksPerWrong,
    marksOverrides = {},
    answersByQuestionId,
  } = params;

  const questionMap = new Map(questions.map((q) => [q.id, q]));

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let totalMarks = 0;
  let obtainedMarks = 0;

  const subjectStats = new Map<
    string,
    {
      subjectId: string;
      subjectName: string;
      totalQuestions: number;
      correctCount: number;
      incorrectCount: number;
      unansweredCount: number;
    }
  >();

  const questionReviews: EvaluatedQuestionReview[] = [];

  for (const qId of questionOrder) {
    const q = questionMap.get(qId);
    if (!q) continue;

    const maxMarks = Number(marksOverrides[qId] ?? q.marks ?? marksPerQuestion);
    totalMarks += maxMarks;

    const correctOption = q.options.find((o) => o.is_correct) ?? null;
    const selectedOptionId = answersByQuestionId[qId] ?? null;
    const isUnanswered = !selectedOptionId;
    const isCorrect =
      !isUnanswered && correctOption !== null && selectedOptionId === correctOption.id;

    let marksAwarded = 0;
    if (isUnanswered) {
      unansweredCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
      marksAwarded = maxMarks;
      obtainedMarks += maxMarks;
    } else {
      incorrectCount += 1;
      marksAwarded = negativeMarksPerWrong > 0 ? -Math.abs(negativeMarksPerWrong) : 0;
      obtainedMarks += marksAwarded;
    }

    const subjName = q.subject_name || "General";
    const existingSubj = subjectStats.get(q.subject_id) ?? {
      subjectId: q.subject_id,
      subjectName: subjName,
      totalQuestions: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 0,
    };
    existingSubj.totalQuestions += 1;
    if (isUnanswered) existingSubj.unansweredCount += 1;
    else if (isCorrect) existingSubj.correctCount += 1;
    else existingSubj.incorrectCount += 1;
    subjectStats.set(q.subject_id, existingSubj);

    questionReviews.push({
      questionId: q.id,
      subjectName: subjName,
      prompt: q.prompt,
      explanation: q.explanation,
      marksAwarded: Number(marksAwarded.toFixed(2)),
      maxMarks: Number(maxMarks.toFixed(2)),
      selectedOptionId,
      correctOptionId: correctOption?.id ?? null,
      isCorrect,
      isUnanswered,
      options: q.options.map((o) => ({
        id: o.id,
        optionLabel: o.option_label,
        optionText: o.option_text,
        isCorrect: o.is_correct,
      })),
    });
  }

  const totalQuestions = questionReviews.length;
  const roundedTotal = Number(totalMarks.toFixed(2));
  const roundedObtained = Number(obtainedMarks.toFixed(2));
  const percentage =
    roundedTotal > 0
      ? Number(Math.max(0, (roundedObtained / roundedTotal) * 100).toFixed(2))
      : 0;

  const topicBreakdown: TopicBreakdownItem[] = Array.from(subjectStats.values()).map((s) => {
    const accuracy =
      s.totalQuestions > 0
        ? Number(((s.correctCount / s.totalQuestions) * 100).toFixed(2))
        : 0;
    return {
      ...s,
      accuracyPercentage: accuracy,
      isWeakTopic: accuracy < 60,
    };
  });

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    totalMarks: roundedTotal,
    obtainedMarks: roundedObtained,
    percentage,
    topicBreakdown,
    questionReviews,
  };
}
