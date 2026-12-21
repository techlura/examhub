"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { RevisionQuestionItem } from "@/lib/data/student-intelligence-loader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";

interface RevisionClientProps {
  initialItems: RevisionQuestionItem[];
  regulations: Array<{ id: string; code: string; name: string }>;
  subjects: Array<{
    id: string;
    name: string;
    subject_code: string | null;
    regulation_id: string | null;
    semester_number: number | null;
  }>;
  units: Array<{ id: string; subject_id: string; unit_number: number; title: string }>;
  topics: Array<{ id: string; unit_id: string; subject_id: string; title: string }>;
  weakTopics: Array<{ id: string; name: string; accuracy: number; answeredCount: number }>;
  phase6MigrationNeeded: boolean;
  initialCategory?: CategoryFilter;
}

type CategoryFilter = "all" | "incorrect" | "bookmarked" | "unanswered" | "mastered";

interface AiExplanationState {
  loading: boolean;
  error?: string;
  explanation?: string;
  keyTakeaways?: string[];
  suggestedRevisionStep?: string;
  disclaimer?: string;
}

export function RevisionClient({
  initialItems,
  regulations,
  subjects,
  units,
  topics,
  weakTopics,
  phase6MigrationNeeded,
  initialCategory = "all",
}: RevisionClientProps) {
  const [items, setItems] = useState<RevisionQuestionItem[]>(initialItems);
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [regulationFilter, setRegulationFilter] = useState<string>("all");
  const [semesterFilter, setSemesterFilter] = useState<string>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [unitFilter, setUnitFilter] = useState<string>("all");
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [aiByQuestion, setAiByQuestion] = useState<Record<string, AiExplanationState>>({});

  const availableUnits = useMemo(() => {
    if (subjectFilter === "all") return units;
    return units.filter((u) => u.subject_id === subjectFilter);
  }, [units, subjectFilter]);

  const availableTopics = useMemo(() => {
    if (unitFilter !== "all") return topics.filter((t) => t.unit_id === unitFilter);
    if (subjectFilter !== "all") return topics.filter((t) => t.subject_id === subjectFilter);
    return topics;
  }, [topics, subjectFilter, unitFilter]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (category === "incorrect" && !item.isIncorrect) return false;
      if (category === "bookmarked" && !item.isBookmarked) return false;
      if (category === "unanswered" && !item.isUnanswered) return false;
      if (category === "mastered" && item.revisionStatus !== "mastered") return false;
      if (regulationFilter !== "all" && item.regulationId !== regulationFilter) return false;
      if (semesterFilter !== "all" && String(item.semesterNumber ?? "") !== semesterFilter)
        return false;
      if (subjectFilter !== "all" && item.subjectId !== subjectFilter) return false;
      if (unitFilter !== "all" && item.unitId !== unitFilter) return false;
      if (topicFilter !== "all" && item.topicId !== topicFilter) return false;
      if (
        q &&
        !item.prompt.toLowerCase().includes(q) &&
        !item.subjectName.toLowerCase().includes(q) &&
        !(item.topicTitle || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    items,
    category,
    regulationFilter,
    semesterFilter,
    subjectFilter,
    unitFilter,
    topicFilter,
    search,
  ]);

  const masteredCount = items.filter((i) => i.revisionStatus === "mastered").length;
  const reviewedCount = items.filter((i) => i.revisionStatus === "reviewed").length;
  const progressPct =
    items.length > 0 ? Math.round(((masteredCount + reviewedCount) / items.length) * 100) : 0;

  const updateRevisionStatus = async (
    questionId: string,
    status: "pending" | "reviewed" | "mastered",
    incrementRetry = false
  ) => {
    setSavingId(questionId);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/revision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, status, incrementRetry }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMessage(json.error || "Could not update revision progress.");
      } else {
        setItems((prev) =>
          prev.map((item) =>
            item.questionId === questionId
              ? {
                  ...item,
                  revisionStatus: status,
                  retryCount: incrementRetry ? item.retryCount + 1 : item.retryCount,
                }
              : item
          )
        );
      }
    } catch {
      setStatusMessage("Network error while updating revision status.");
    } finally {
      setSavingId(null);
    }
  };

  const askAiForQuestion = async (item: RevisionQuestionItem) => {
    setAiByQuestion((prev) => ({
      ...prev,
      [item.questionId]: { loading: true },
    }));
    try {
      const res = await fetch("/api/student/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: item.isIncorrect ? "explain_mistake" : "explain_question",
          questionId: item.questionId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAiByQuestion((prev) => ({
          ...prev,
          [item.questionId]: {
            loading: false,
            error: json.error || "Unable to fetch AI explanation.",
          },
        }));
      } else {
        setAiByQuestion((prev) => ({
          ...prev,
          [item.questionId]: {
            loading: false,
            explanation: json.explanation,
            keyTakeaways: json.keyTakeaways,
            suggestedRevisionStep: json.suggestedRevisionStep,
            disclaimer: json.disclaimer,
          },
        }));
      }
    } catch {
      setAiByQuestion((prev) => ({
        ...prev,
        [item.questionId]: {
          loading: false,
          error: "Network error contacting AI Learning Assistant.",
        },
      }));
    }
  };

  return (
    <div className="space-y-6">
      {phase6MigrationNeeded && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          Revision status persistence requires database migration{" "}
          <code className="font-mono font-semibold">202612210009_phase6_student_intelligence.sql</code>.
          You can still browse all incorrect, bookmarked, and unanswered questions below.
        </div>
      )}

      {/* Revision progress & summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
              Revision Queue
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#172033] dark:text-white">
              {items.length}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              From completed exams & bookmarks
            </p>
          </CardContent>
        </Card>
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
              Incorrect To Fix
            </p>
            <p className="mt-1 text-2xl font-extrabold text-red-600">
              {items.filter((i) => i.isIncorrect).length}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              Prioritize these first
            </p>
          </CardContent>
        </Card>
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
              Unanswered / Skipped
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">
              {items.filter((i) => i.isUnanswered).length}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              Skipped in timed tests
            </p>
          </CardContent>
        </Card>
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                Revision Progress
              </p>
              <span className="text-xs font-bold text-[#2563EB]">{progressPct}%</span>
            </div>
            <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">
              {masteredCount} mastered
            </p>
            <Progress value={progressPct} className="mt-2 h-2" />
          </CardContent>
        </Card>
      </div>

      {/* Weak Topics Practice Strip */}
      {weakTopics.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-[#172033] dark:text-slate-100">
              Weak Topics Needing Immediate Practice
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            {weakTopics.slice(0, 6).map((wt) => (
              <Link
                key={wt.id}
                href="/topic-practice"
                className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] transition hover:border-[#2563EB] hover:text-[#2563EB] dark:border-amber-800 dark:bg-slate-900 dark:text-slate-100"
              >
                <span>{wt.name}</span>
                <Badge variant="warning">{wt.accuracy}%</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Filter Bar */}
      <Card className="dark:border-slate-800 dark:bg-slate-900">
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", `All (${items.length})`],
                ["incorrect", `Incorrect (${items.filter((i) => i.isIncorrect).length})`],
                ["bookmarked", `Bookmarked (${items.filter((i) => i.isBookmarked).length})`],
                ["unanswered", `Unanswered (${items.filter((i) => i.isUnanswered).length})`],
                ["mastered", `Mastered (${masteredCount})`],
              ] as Array<[CategoryFilter, string]>
            ).map(([key, label]) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={category === key ? "default" : "outline"}
                onClick={() => setCategory(key)}
              >
                {label}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search question, subject, or topic..."
                className="pl-9"
              />
            </div>

            <select
              aria-label="Filter by regulation"
              value={regulationFilter}
              onChange={(e) => setRegulationFilter(e.target.value)}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All Regulations</option>
              {regulations.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by semester"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={String(s)}>
                  Semester {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setUnitFilter("all");
                setTopicFilter("all");
              }}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_code ? `${s.subject_code} – ` : ""}
                  {s.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by unit"
              value={unitFilter}
              onChange={(e) => {
                setUnitFilter(e.target.value);
                setTopicFilter("all");
              }}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All Units</option>
              {availableUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.unit_number}: {u.title}
                </option>
              ))}
            </select>
          </div>

          {availableTopics.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#475569] dark:text-slate-400">
                Topic Filter:
              </span>
              <select
                aria-label="Filter by topic"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="all">All Topics</option>
                {availableTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {statusMessage && (
            <p className="text-xs font-medium text-red-600">{statusMessage}</p>
          )}
        </CardContent>
      </Card>

      {/* Questions List */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={RotateCcw}
          title="No revision questions match these filters"
          description={
            items.length === 0
              ? "Complete a practice test or bookmark questions during result review to build your smart revision queue."
              : "Try clearing one of your category, semester, subject, or unit filters."
          }
          action={
            <Link href="/topic-practice">
              <Button>Go to Topic Practice</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            const aiState = aiByQuestion[item.questionId];
            return (
              <Card
                key={item.questionId}
                className="border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-900"
              >
                <CardContent className="space-y-4 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">
                        {item.subjectCode ? `${item.subjectCode} • ` : ""}
                        {item.subjectName}
                      </Badge>
                      {item.unitLabel && <Badge variant="outline">{item.unitLabel}</Badge>}
                      {item.topicTitle && <Badge variant="secondary">{item.topicTitle}</Badge>}
                      <Badge
                        variant={
                          item.difficulty === "easy"
                            ? "success"
                            : item.difficulty === "hard"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {item.difficulty}
                      </Badge>
                      {item.isIncorrect && (
                        <Badge variant="destructive" className="gap-1">
                          <XCircle className="h-3 w-3" /> Incorrect
                        </Badge>
                      )}
                      {item.isUnanswered && (
                        <Badge variant="warning" className="gap-1">
                          <HelpCircle className="h-3 w-3" /> Unanswered
                        </Badge>
                      )}
                      {item.isBookmarked && (
                        <Badge variant="default" className="gap-1">
                          <Bookmark className="h-3 w-3" /> Bookmarked
                        </Badge>
                      )}
                    </div>

                    <Badge
                      variant={
                        item.revisionStatus === "mastered"
                          ? "success"
                          : item.revisionStatus === "reviewed"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {item.revisionStatus === "mastered"
                        ? "Mastered"
                        : item.revisionStatus === "reviewed"
                        ? "Reviewed"
                        : "Pending Revision"}
                      {item.retryCount > 0 ? ` (${item.retryCount} retries)` : ""}
                    </Badge>
                  </div>

                  <p className="text-base font-semibold leading-relaxed text-[#172033] dark:text-slate-100">
                    {item.prompt}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-slate-400">
                        Your Recorded Answer
                      </p>
                      <p className="mt-1 font-medium text-[#172033] dark:text-slate-200">
                        {item.selectedOptionText || "Skipped / No option selected"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-green-200 bg-green-50/70 p-3 text-sm dark:border-green-900/50 dark:bg-green-950/20">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
                        Verified Correct Answer
                      </p>
                      <p className="mt-1 font-semibold text-[#172033] dark:text-slate-100">
                        {item.correctOptionText || item.answerText || "See explanation below"}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-blue-100 bg-[#EFF6FF]/60 p-3.5 text-sm dark:border-blue-900/40 dark:bg-blue-950/20">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
                      Explanation & Solution
                    </p>
                    <p className="mt-1 leading-relaxed text-[#172033] dark:text-slate-200">
                      {item.explanation}
                    </p>
                    {item.solutionSteps && (
                      <p className="mt-2 whitespace-pre-line text-xs text-[#475569] dark:text-slate-300">
                        {item.solutionSteps}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={item.revisionStatus === "reviewed" ? "default" : "outline"}
                        disabled={savingId === item.questionId}
                        onClick={() => updateRevisionStatus(item.questionId, "reviewed", true)}
                      >
                        {savingId === item.questionId ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        Mark Reviewed
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={item.revisionStatus === "mastered" ? "default" : "outline"}
                        disabled={savingId === item.questionId}
                        onClick={() => updateRevisionStatus(item.questionId, "mastered", false)}
                      >
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                        Mark Mastered
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={aiState?.loading}
                        onClick={() => askAiForQuestion(item)}
                      >
                        {aiState?.loading ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="mr-1.5 h-3.5 w-3.5 text-[#2563EB]" />
                        )}
                        Ask AI Assistant
                      </Button>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#475569] dark:text-slate-400">
                      <span>Exam: {item.examTitle}</span>
                      <Link
                        href={`/results/${item.attemptId}`}
                        className="font-semibold text-[#2563EB] hover:underline"
                      >
                        View Attempt
                      </Link>
                    </div>
                  </div>

                  {aiState && !aiState.loading && (
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm dark:border-slate-800 dark:bg-slate-950">
                      {aiState.error ? (
                        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                          {aiState.error}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-[11px] font-semibold text-[#2563EB] dark:text-blue-400">
                            {aiState.disclaimer ||
                              "AI-Generated Study Support: Supplement with official Anna University material."}
                          </p>
                          <p className="text-sm text-[#172033] dark:text-slate-200">
                            {aiState.explanation}
                          </p>
                          {Array.isArray(aiState.keyTakeaways) && aiState.keyTakeaways.length > 0 && (
                            <ul className="list-disc space-y-1 pl-5 text-xs text-[#475569] dark:text-slate-300">
                              {aiState.keyTakeaways.map((kt, idx) => (
                                <li key={idx}>{kt}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
