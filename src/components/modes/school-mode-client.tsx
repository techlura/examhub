"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, GraduationCap, Lock, Play, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { DashboardExamItem, DashboardResultItem } from "@/lib/data/student-dashboard";
import { formatDateTime } from "@/lib/utils";

interface SubjectItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
}

interface ChapterItem {
  id: string;
  subject_id: string;
  slug: string;
  title: string;
  description: string | null;
}

interface SchoolModeClientProps {
  initialBoard: "CBSE" | "TN_STATE_BOARD";
  initialClass: number;
  subjects: SubjectItem[];
  chapters: ChapterItem[];
  exams: DashboardExamItem[];
  recentResults: DashboardResultItem[];
  hasPremium: boolean;
}

export function SchoolModeClient({
  initialBoard,
  initialClass,
  subjects,
  chapters,
  exams,
  recentResults,
  hasPremium,
}: SchoolModeClientProps) {
  const router = useRouter();
  const [board, setBoard] = useState<"CBSE" | "TN_STATE_BOARD">(initialBoard);
  const [classLevel, setClassLevel] = useState<number>(initialClass);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id || "");
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");
  const [difficulty, setDifficulty] = useState<"all" | "easy" | "medium" | "hard">("all");
  const [savingPref, setSavingPref] = useState(false);
  const [startingPractice, setStartingPractice] = useState(false);

  const subjectChapters = chapters.filter((c) => c.subject_id === selectedSubjectId);

  async function savePreferences() {
    setSavingPref(true);
    try {
      const res = await fetch("/api/school/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ board, classLevel }),
      });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Could not save preferences");
        return;
      }
      toast.success(`Saved: ${board === "CBSE" ? "CBSE" : "Tamil Nadu State Board"} • Class ${classLevel}`);
      router.refresh();
    } catch {
      toast.error("Network error while saving preferences");
    } finally {
      setSavingPref(false);
    }
  }

  async function startChapterPractice() {
    if (!selectedSubjectId) {
      toast.error("Select a subject first");
      return;
    }
    setStartingPractice(true);
    try {
      const res = await fetch("/api/practice/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "school",
          subjectId: selectedSubjectId,
          chapterId: selectedChapterId || null,
          difficulty,
          questionCount: hasPremium ? 10 : 5,
          durationMinutes: 15,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to launch practice test");
        return;
      }
      if (data.cappedForFree) {
        toast.info("Free plan generates up to 5 practice questions per session.");
      }
      router.push(`/exams/attempt/${data.attemptId}`);
    } catch {
      toast.error("Could not start practice test");
    } finally {
      setStartingPractice(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Board & Class Selector */}
      <Card className="border-blue-100 bg-white">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge className="mb-2 gap-1">
                <GraduationCap className="h-3.5 w-3.5" /> School Mode • Classes 6–12
              </Badge>
              <CardTitle className="text-2xl">School Learning Hub</CardTitle>
              <CardDescription>
                Choose your Board, Class, Subject, and Chapter for targeted board preparation.
              </CardDescription>
            </div>
            {!hasPremium && (
              <Button asChild variant="outline" size="sm">
                <Link href="/billing">
                  <Sparkles className="h-4 w-4 text-[#2563EB]" /> Unlock All Mocks
                </Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sch-board">Board</Label>
              <select
                id="sch-board"
                value={board}
                onChange={(e) => setBoard(e.target.value as "CBSE" | "TN_STATE_BOARD")}
                className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="CBSE">CBSE</option>
                <option value="TN_STATE_BOARD">Tamil Nadu State Board</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sch-class">Class</Label>
              <select
                id="sch-class"
                value={classLevel}
                onChange={(e) => setClassLevel(Number(e.target.value))}
                className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {[6, 7, 8, 9, 10, 11, 12].map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button onClick={savePreferences} disabled={savingPref} className="w-full">
                {savingPref ? "Saving..." : "Update Board & Class"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subject & Chapter Practice Launcher */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookOpen className="h-5 w-5 text-[#2563EB]" />
            Chapter-Wise &amp; Topic-Wise Practice
          </CardTitle>
          <CardDescription>
            Select a subject and chapter to generate a randomized timed practice test with instant
            explanations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {subjects.map((subj) => {
              const active = subj.id === selectedSubjectId;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubjectId(subj.id);
                    setSelectedChapterId("");
                  }}
                  className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[#2563EB] bg-blue-50/70 ring-1 ring-[#2563EB]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">{subj.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{subj.description}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sch-chapter">Chapter / Topic</Label>
              <select
                id="sch-chapter"
                value={selectedChapterId}
                onChange={(e) => setSelectedChapterId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="">All Chapters in Subject</option>
                {subjectChapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sch-diff">Difficulty</Label>
              <select
                id="sch-diff"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as "all" | "easy" | "medium" | "hard")
                }
                className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div className="flex items-end">
              <Button
                onClick={startChapterPractice}
                disabled={startingPractice}
                className="w-full"
              >
                <Play className="h-4 w-4" />
                {startingPractice ? "Generating Test..." : "Start Practice Test"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mock Exams & Daily Quizzes */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">School Mock Exams &amp; Daily Quizzes</CardTitle>
            <CardDescription>Curated assessments for Classes 6–12</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {exams.length === 0 ? (
              <p className="text-sm text-slate-500">No school examinations published yet.</p>
            ) : (
              exams.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{ex.title}</p>
                      <Badge variant={ex.access_tier === "free" ? "success" : "warning"}>
                        {ex.access_tier === "free" ? "Free" : "Premium"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {ex.total_questions} Questions • {ex.duration_minutes} mins
                    </p>
                  </div>
                  {ex.has_access ? (
                    <Button asChild size="sm">
                      <Link href={`/exams/${ex.id}`}>Start</Link>
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline">
                      <Link href="/billing">
                        <Lock className="h-3.5 w-3.5" /> Unlock
                      </Link>
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Previous School Attempts</CardTitle>
            <CardDescription>Review your scores and detailed explanations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentResults.length === 0 ? (
              <p className="text-sm text-slate-500">
                Complete your first practice quiz to see results here.
              </p>
            ) : (
              recentResults.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{r.exam_title}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(r.evaluated_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={r.percentage >= 60 ? "success" : "warning"}>
                      {r.percentage}%
                    </Badge>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/results/${r.attempt_id}`}>Review</Link>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
