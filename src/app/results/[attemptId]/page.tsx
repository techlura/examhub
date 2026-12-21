import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, HelpCircle, XCircle } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { evaluateAttemptOnServer, type RawQuestionRecord } from "@/lib/exam-engine/evaluator";
import { canAccessExamTier } from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { BookmarkButton } from "@/components/exam/bookmark-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatDateTime, formatDuration } from "@/lib/utils";

export default async function ResultDetailPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const { data: attempt } = await admin
    .from("examhub_exam_attempts")
    .select("*, examhub_examinations(*)")
    .eq("id", attemptId)
    .maybeSingle();

  if (!attempt || (attempt.user_id !== session.userId && !session.isAdmin)) {
    notFound();
  }

  if (attempt.status === "in_progress") {
    redirect(`/exams/attempt/${attemptId}`);
  }

  const { data: savedResult } = await admin
    .from("examhub_exam_results")
    .select("*")
    .eq("attempt_id", attemptId)
    .maybeSingle();

  if (!savedResult) {
    notFound();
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
      .eq("attempt_id", attemptId),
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

  const marksOverrides: Record<string, number> = {};
  for (const eq of examQRes.data ?? []) {
    if (eq.marks_override !== null && eq.marks_override !== undefined) {
      marksOverrides[eq.question_id] = Number(eq.marks_override);
    }
  }

  const answersByQuestionId: Record<string, string | null> = {};
  for (const a of answersRes.data ?? []) {
    answersByQuestionId[a.question_id] = a.selected_option_id;
  }

  const review = evaluateAttemptOnServer({
    questions: rawQuestions,
    questionOrder,
    marksPerQuestion: Number(exam?.marks_per_question ?? 1),
    negativeMarksPerWrong: Number(exam?.negative_marks_per_wrong ?? 0),
    marksOverrides,
    answersByQuestionId,
  });

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={canAccessExamTier("premium", session.productGrants)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/results">
              <ArrowLeft className="h-4 w-4" /> Back to My Results
            </Link>
          </Button>
          <Badge variant={attempt.status === "auto_submitted" ? "warning" : "success"}>
            {attempt.status === "auto_submitted" ? "Auto-Submitted on Timeout" : "Submitted"}
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{exam?.title || "Examination Result"}</CardTitle>
            <CardDescription>
              Evaluated on {formatDateTime(savedResult.evaluated_at)}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Marks Obtained</p>
              <p className="mt-1 text-xl font-bold text-[#0F172A]">
                {savedResult.obtained_marks} / {savedResult.total_marks}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Percentage</p>
              <p className="mt-1 text-xl font-bold text-[#2563EB]">{savedResult.percentage}%</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-green-50/70 p-3.5">
              <p className="text-xs text-green-700">Correct</p>
              <p className="mt-1 text-xl font-bold text-[#16A34A]">{savedResult.correct_count}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-red-50/70 p-3.5">
              <p className="text-xs text-red-700">Incorrect</p>
              <p className="mt-1 text-xl font-bold text-red-600">{savedResult.incorrect_count}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Unanswered</p>
              <p className="mt-1 text-xl font-bold text-slate-700">
                {savedResult.unanswered_count}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Time Taken</p>
              <p className="mt-1 flex items-center gap-1 text-lg font-bold text-[#0F172A]">
                <Clock className="h-4 w-4 text-[#2563EB]" />
                {formatDuration(savedResult.time_taken_seconds)}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Question-by-question answer review & explanations */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#0F172A]">Answer Key &amp; Explanations</h2>
          {review.questionReviews.map((qr, idx) => (
            <Card key={qr.questionId}>
              <CardContent className="space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">Question {idx + 1}</Badge>
                    <Badge variant="secondary">{qr.subjectName}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <BookmarkButton questionId={qr.questionId} />
                    {qr.isCorrect ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Correct (+{qr.marksAwarded})
                      </Badge>
                    ) : qr.isUnanswered ? (
                      <Badge variant="secondary" className="gap-1">
                        <HelpCircle className="h-3.5 w-3.5" /> Unanswered (0)
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="gap-1">
                        <XCircle className="h-3.5 w-3.5" /> Incorrect ({qr.marksAwarded})
                      </Badge>
                    )}
                  </div>
                </div>

                <p className="font-medium text-slate-900">{qr.prompt}</p>

                <div className="grid gap-2 sm:grid-cols-2">
                  {qr.options.map((opt) => {
                    const isSelected = qr.selectedOptionId === opt.id;
                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          "rounded-lg border px-3.5 py-2.5 text-sm",
                          opt.isCorrect
                            ? "border-green-500 bg-green-50 text-green-900 font-medium"
                            : isSelected && !opt.isCorrect
                              ? "border-red-400 bg-red-50 text-red-900"
                              : "border-slate-200 bg-white text-slate-700"
                        )}
                      >
                        <span className="font-bold">{opt.optionLabel}.</span> {opt.optionText}
                        {opt.isCorrect && (
                          <span className="ml-2 text-xs font-semibold text-green-700">
                            (Correct Answer)
                          </span>
                        )}
                        {isSelected && !opt.isCorrect && (
                          <span className="ml-2 text-xs font-semibold text-red-700">
                            (Your Answer)
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {qr.explanation && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-sm text-slate-700">
                    <span className="font-semibold text-[#0F172A]">Explanation: </span>
                    {qr.explanation}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
