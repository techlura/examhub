"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Grid,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SanitizedQuestion } from "@/lib/exam-engine/evaluator";
import { cn, formatDuration } from "@/lib/utils";

interface SavedAnswerState {
  selectedOptionId: string | null;
  markedForReview: boolean;
}

interface ExamRunnerProps {
  attemptId: string;
  examTitle: string;
  negativeMarksPerWrong: number;
  expiresAtIso: string;
  serverNowMs: number;
  questions: SanitizedQuestion[];
  initialAnswers: Record<string, SavedAnswerState>;
}

export function ExamRunner({
  attemptId,
  examTitle,
  negativeMarksPerWrong,
  expiresAtIso,
  serverNowMs,
  questions,
  initialAnswers,
}: ExamRunnerProps) {
  const router = useRouter();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, SavedAnswerState>>(initialAnswers);
  const [savingStatus, setSavingStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const autoSubmittedRef = useRef(false);

  // Compute drift between client clock and server clock so timer matches server deadline
  const clockDriftRef = useRef<number>(Date.now() - serverNowMs);
  const expiresMs = useMemo(() => new Date(expiresAtIso).getTime(), [expiresAtIso]);

  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const adjustedNow = Date.now() - clockDriftRef.current;
    return Math.max(0, Math.floor((expiresMs - adjustedNow) / 1000));
  });

  const submitExam = useCallback(
    async (isAuto: boolean) => {
      if (submitting || autoSubmittedRef.current) return;
      if (isAuto) autoSubmittedRef.current = true;
      setSubmitting(true);
      try {
        const res = await fetch(`/api/exams/attempts/${attemptId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ autoSubmitted: isAuto }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "Failed to submit examination");
          setSubmitting(false);
          if (isAuto) autoSubmittedRef.current = false;
          return;
        }
        toast.success(
          isAuto ? "Time expired — examination auto-submitted!" : "Examination submitted successfully!"
        );
        router.push(data.redirectTo || `/results/${attemptId}`);
        router.refresh();
      } catch {
        toast.error("Network error submitting examination");
        setSubmitting(false);
      }
    },
    [attemptId, router, submitting]
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const adjustedNow = Date.now() - clockDriftRef.current;
      const remaining = Math.max(0, Math.floor((expiresMs - adjustedNow) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0 && !autoSubmittedRef.current) {
        clearInterval(interval);
        void submitExam(true);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresMs, submitExam]);

  const currentQuestion = questions[currentIdx];
  const currentAnswer = currentQuestion
    ? answers[currentQuestion.id] ?? { selectedOptionId: null, markedForReview: false }
    : { selectedOptionId: null, markedForReview: false };

  async function persistAnswer(
    questionId: string,
    selectedOptionId: string | null,
    markedForReview: boolean
  ) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { selectedOptionId, markedForReview },
    }));
    setSavingStatus("saving");
    try {
      const res = await fetch(`/api/exams/attempts/${attemptId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          questionId,
          selectedOptionId,
          markedForReview,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.expired) {
          void submitExam(true);
          return;
        }
        setSavingStatus("error");
        toast.error(data.error || "Could not save answer");
        return;
      }
      setSavingStatus("saved");
    } catch {
      setSavingStatus("error");
    }
  }

  const summary = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of questions) {
      const a = answers[q.id];
      if (a?.selectedOptionId) answered += 1;
      if (a?.markedForReview) marked += 1;
    }
    return {
      total: questions.length,
      answered,
      unanswered: questions.length - answered,
      marked,
    };
  }, [answers, questions]);

  if (!currentQuestion) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        No questions found in this examination attempt.
      </div>
    );
  }

  const isLowTime = secondsLeft <= 120;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Sticky Exam Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo compact href="/dashboard" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0F172A] sm:text-base">
                {examTitle}
              </p>
              <p className="text-[11px] text-slate-500">
                Question {currentIdx + 1} of {questions.length}
                {savingStatus === "saving" && " • Saving..."}
                {savingStatus === "saved" && " • Saved"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold",
                isLowTime
                  ? "border-red-200 bg-red-50 text-red-600 animate-pulse"
                  : "border-blue-200 bg-blue-50 text-[#2563EB]"
              )}
              aria-live="polite"
            >
              <Clock className="h-4 w-4" />
              <span>{formatDuration(secondsLeft)}</span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setPaletteOpen((o) => !o)}
              aria-label="Toggle question navigator"
            >
              <Grid className="h-4 w-4" />
            </Button>

            <Button
              type="button"
              variant="success"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Submit Exam</span>
              <span className="sm:hidden">Submit</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-3 py-5 sm:px-6 lg:grid-cols-12">
        {/* Question Area */}
        <div className="space-y-4 lg:col-span-8">
          <Card className="shadow-xs">
            <CardContent className="space-y-6 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Q{currentIdx + 1}</Badge>
                  <Badge variant="outline">{currentQuestion.subjectName}</Badge>
                  <Badge variant="secondary" className="capitalize">
                    {currentQuestion.difficulty}
                  </Badge>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  +{currentQuestion.marks} mark{currentQuestion.marks !== 1 ? "s" : ""}
                  {negativeMarksPerWrong > 0 ? ` / -${negativeMarksPerWrong} wrong` : ""}
                </span>
              </div>

              <div className="text-base font-medium leading-relaxed text-[#0F172A] sm:text-lg">
                {currentQuestion.prompt}
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((opt) => {
                  const selected = currentAnswer.selectedOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        void persistAnswer(
                          currentQuestion.id,
                          opt.id,
                          currentAnswer.markedForReview
                        )
                      }
                      className={cn(
                        "flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer",
                        selected
                          ? "border-[#2563EB] bg-blue-50/70 ring-1 ring-[#2563EB]"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                          selected
                            ? "bg-[#2563EB] text-white"
                            : "bg-slate-100 text-slate-700"
                        )}
                      >
                        {opt.optionLabel}
                      </span>
                      <span className="pt-0.5 text-sm text-slate-800 sm:text-base">
                        {opt.optionText}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant={currentAnswer.markedForReview ? "secondary" : "outline"}
                    size="sm"
                    onClick={() =>
                      void persistAnswer(
                        currentQuestion.id,
                        currentAnswer.selectedOptionId,
                        !currentAnswer.markedForReview
                      )
                    }
                    className={
                      currentAnswer.markedForReview
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : ""
                    }
                  >
                    <Bookmark className="h-4 w-4" />
                    {currentAnswer.markedForReview ? "Marked for Review" : "Mark for Review"}
                  </Button>

                  {currentAnswer.selectedOptionId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        void persistAnswer(
                          currentQuestion.id,
                          null,
                          currentAnswer.markedForReview
                        )
                      }
                    >
                      Clear Answer
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </Button>
                  {currentIdx < questions.length - 1 ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                      }
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="success"
                      size="sm"
                      onClick={() => setConfirmOpen(true)}
                    >
                      Finish &amp; Submit
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Question Palette Sidebar (Desktop always visible; mobile toggleable) */}
        <div className={cn("lg:col-span-4", paletteOpen ? "block" : "hidden lg:block")}>
          <Card className="sticky top-22">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A]">Question Navigator</h2>
                <span className="text-xs text-slate-500">
                  {summary.answered}/{summary.total} Answered
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const ans = answers[q.id];
                  const isAnswered = Boolean(ans?.selectedOptionId);
                  const isMarked = Boolean(ans?.markedForReview);
                  const isCurrent = idx === currentIdx;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(idx);
                        setPaletteOpen(false);
                      }}
                      className={cn(
                        "flex h-10 items-center justify-center rounded-lg border text-xs font-bold transition-all cursor-pointer",
                        isCurrent && "ring-2 ring-[#2563EB] ring-offset-1",
                        isMarked
                          ? "border-amber-400 bg-amber-100 text-amber-900"
                          : isAnswered
                            ? "border-green-500 bg-[#16A34A] text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-[#16A34A]" /> Answered ({summary.answered})
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm border border-amber-400 bg-amber-100" />{" "}
                  Marked for Review ({summary.marked})
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm border border-slate-300 bg-white" />{" "}
                  Unanswered ({summary.unanswered})
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Submission Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#2563EB]" />
              Submit Examination?
            </DialogTitle>
            <DialogDescription>
              Once submitted, your answers will be evaluated on the server and cannot be changed.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm">
            <div>
              <p className="text-lg font-bold text-[#16A34A]">{summary.answered}</p>
              <p className="text-xs text-slate-500">Answered</p>
            </div>
            <div>
              <p className="text-lg font-bold text-[#F59E0B]">{summary.marked}</p>
              <p className="text-xs text-slate-500">Marked</p>
            </div>
            <div>
              <p className="text-lg font-bold text-slate-700">{summary.unanswered}</p>
              <p className="text-xs text-slate-500">Unanswered</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Continue Exam
            </Button>
            <Button variant="success" onClick={() => void submitExam(false)} disabled={submitting}>
              {submitting ? "Evaluating..." : "Confirm & Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
