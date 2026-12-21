import { notFound, redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  sanitizeQuestionsForActiveAttempt,
  type RawQuestionRecord,
} from "@/lib/exam-engine/evaluator";
import { finalizeAttemptOnServer } from "@/lib/exam-engine/finalize";
import { ExamRunner } from "@/components/exam/exam-runner";

export default async function ExamAttemptPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const session = await requireAuthenticatedSession();
  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const { data: attempt } = await admin
    .from("examhub_exam_attempts")
    .select("*, examhub_examinations(*)")
    .eq("id", attemptId)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (!attempt) {
    notFound();
  }

  if (attempt.status !== "in_progress") {
    redirect(`/results/${attemptId}`);
  }

  const nowMs = Date.now();
  if (nowMs > new Date(attempt.expires_at).getTime()) {
    await finalizeAttemptOnServer({
      attemptId,
      userId: session.userId,
      autoSubmitted: true,
    });
    redirect(`/results/${attemptId}`);
  }

  const exam = Array.isArray(attempt.examhub_examinations)
    ? attempt.examhub_examinations[0]
    : attempt.examhub_examinations;

  const questionOrder: string[] = Array.isArray(attempt.question_order)
    ? attempt.question_order
    : [];

  const [questionsRes, optionsRes, answersRes] = await Promise.all([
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
      .from("examhub_exam_answers")
      .select("question_id, selected_option_id, marked_for_review")
      .eq("attempt_id", attemptId)
      .eq("user_id", session.userId),
  ]);

  const optionsByQ = new Map<string, RawQuestionRecord["options"]>();
  for (const opt of optionsRes.data ?? []) {
    const arr = optionsByQ.get(opt.question_id) ?? [];
    arr.push(opt);
    optionsByQ.set(opt.question_id, arr);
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

  // CRITICAL: Strip is_correct & explanation before passing to client component
  const sanitizedQuestions = sanitizeQuestionsForActiveAttempt(
    rawQuestions,
    questionOrder,
    (attempt.option_orders ?? {}) as Record<string, string[]>
  );

  const initialAnswers: Record<
    string,
    { selectedOptionId: string | null; markedForReview: boolean }
  > = {};
  for (const row of answersRes.data ?? []) {
    initialAnswers[row.question_id] = {
      selectedOptionId: row.selected_option_id,
      markedForReview: Boolean(row.marked_for_review),
    };
  }

  return (
    <ExamRunner
      attemptId={attemptId}
      examTitle={exam?.title || "TECHLURA Examination"}
      negativeMarksPerWrong={Number(exam?.negative_marks_per_wrong ?? 0)}
      expiresAtIso={attempt.expires_at}
      serverNowMs={nowMs}
      questions={sanitizedQuestions}
      initialAnswers={initialAnswers}
    />
  );
}
