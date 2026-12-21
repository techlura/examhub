import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  computeTimeTakenSeconds,
  evaluateAttemptOnServer,
  type RawQuestionRecord,
} from "@/lib/exam-engine/evaluator";

export async function finalizeAttemptOnServer(params: {
  attemptId: string;
  userId: string;
  autoSubmitted?: boolean;
}) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    throw new Error("Server grading requires SUPABASE_SECRET_KEY");
  }

  const { attemptId, userId, autoSubmitted = false } = params;

  const { data: attempt, error: attemptErr } = await admin
    .from("examhub_exam_attempts")
    .select("*, examhub_examinations(*)")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .single();

  if (attemptErr || !attempt) {
    throw new Error("Attempt not found");
  }

  // Idempotent: return existing result if already finalized
  const { data: existingResult } = await admin
    .from("examhub_exam_results")
    .select("*")
    .eq("attempt_id", attemptId)
    .maybeSingle();

  if (existingResult) {
    return { result: existingResult, alreadyFinalized: true };
  }

  const exam = Array.isArray(attempt.examhub_examinations)
    ? attempt.examhub_examinations[0]
    : attempt.examhub_examinations;

  const questionOrder: string[] = Array.isArray(attempt.question_order)
    ? attempt.question_order
    : [];

  const [questionsRes, optionsRes, examQRes, answersRes] = await Promise.all([
    admin
      .from("examhub_questions")
      .select("id, subject_id, chapter_id, prompt, explanation, marks, difficulty, examhub_subjects(name)")
      .in("id", questionOrder),
    admin
      .from("examhub_question_options")
      .select("id, question_id, option_label, option_text, is_correct, sort_order")
      .in("question_id", questionOrder)
      .order("sort_order", { ascending: true }),
    admin
      .from("examhub_examination_questions")
      .select("question_id, marks_override")
      .eq("examination_id", attempt.examination_id),
    admin
      .from("examhub_exam_answers")
      .select("question_id, selected_option_id")
      .eq("attempt_id", attemptId)
      .eq("user_id", userId),
  ]);

  const optionsByQ = new Map<string, RawQuestionRecord["options"]>();
  for (const opt of optionsRes.data ?? []) {
    const list = optionsByQ.get(opt.question_id) ?? [];
    list.push(opt);
    optionsByQ.set(opt.question_id, list);
  }

  const rawQuestions: RawQuestionRecord[] = (questionsRes.data ?? []).map((q) => {
    const subj = Array.isArray(q.examhub_subjects)
      ? q.examhub_subjects[0]
      : q.examhub_subjects;
    return {
      id: q.id,
      subject_id: q.subject_id,
      subject_name: subj?.name ?? "General",
      chapter_id: q.chapter_id,
      prompt: q.prompt,
      explanation: q.explanation,
      marks: Number(q.marks),
      difficulty: q.difficulty,
      options: optionsByQ.get(q.id) ?? [],
    };
  });

  const marksOverrides: Record<string, number> = {};
  for (const eq of examQRes.data ?? []) {
    if (eq.marks_override !== null && eq.marks_override !== undefined) {
      marksOverrides[eq.question_id] = Number(eq.marks_override);
    }
  }

  const answersByQuestionId: Record<string, string | null> = {};
  for (const ans of answersRes.data ?? []) {
    answersByQuestionId[ans.question_id] = ans.selected_option_id;
  }

  const evaluation = evaluateAttemptOnServer({
    questions: rawQuestions,
    questionOrder,
    marksPerQuestion: Number(exam?.marks_per_question ?? 1),
    negativeMarksPerWrong: Number(exam?.negative_marks_per_wrong ?? 0),
    marksOverrides,
    answersByQuestionId,
  });

  const nowMs = Date.now();
  const expiresMs = new Date(attempt.expires_at).getTime();
  const wasExpired = !Number.isNaN(expiresMs) && nowMs > expiresMs;
  const finalStatus = autoSubmitted || wasExpired ? "auto_submitted" : "submitted";
  const timeTakenSeconds = computeTimeTakenSeconds(
    attempt.started_at,
    nowMs,
    Number(exam?.duration_minutes ?? 30)
  );

  await admin
    .from("examhub_exam_attempts")
    .update({
      status: finalStatus,
      submitted_at: new Date(nowMs).toISOString(),
    })
    .eq("id", attemptId);

  const { data: savedResult, error: resErr } = await admin
    .from("examhub_exam_results")
    .insert({
      attempt_id: attemptId,
      examination_id: attempt.examination_id,
      user_id: userId,
      total_questions: evaluation.totalQuestions,
      correct_count: evaluation.correctCount,
      incorrect_count: evaluation.incorrectCount,
      unanswered_count: evaluation.unansweredCount,
      total_marks: evaluation.totalMarks,
      obtained_marks: evaluation.obtainedMarks,
      percentage: evaluation.percentage,
      time_taken_seconds: timeTakenSeconds,
      topic_breakdown: evaluation.topicBreakdown,
      evaluated_at: new Date(nowMs).toISOString(),
    })
    .select("*")
    .single();

  if (resErr || !savedResult) {
    throw new Error("Failed to persist exam result");
  }

  return { result: savedResult, alreadyFinalized: false };
}
