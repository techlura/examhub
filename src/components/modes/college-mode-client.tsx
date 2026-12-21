"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Brain,
  Briefcase,
  Code2,
  Info,
  Lock,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { DashboardExamItem, DashboardResultItem } from "@/lib/data/student-dashboard";
import { formatDateTime } from "@/lib/utils";

interface SubjectItem {
  id: string;
  slug: string;
  name: string;
  college_domain: string | null;
  description: string | null;
}

interface ChapterItem {
  id: string;
  subject_id: string;
  slug: string;
  title: string;
}

interface CollegeModeClientProps {
  subjects: SubjectItem[];
  chapters: ChapterItem[];
  exams: DashboardExamItem[];
  recentResults: DashboardResultItem[];
  weakTopics: string[];
  hasPremiumOrPlacement: boolean;
}

export function CollegeModeClient({
  subjects,
  chapters,
  exams,
  recentResults,
  weakTopics,
  hasPremiumOrPlacement,
}: CollegeModeClientProps) {
  const router = useRouter();
  const [domainTab, setDomainTab] = useState<"aptitude" | "programming" | "placement">("aptitude");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects.find((s) => s.college_domain === "aptitude")?.id || subjects[0]?.id || ""
  );
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");
  const [difficulty, setDifficulty] = useState<"all" | "easy" | "medium" | "hard">("all");
  const [starting, setStarting] = useState(false);

  const filteredSubjects = subjects.filter((s) => s.college_domain === domainTab);
  const subjectChapters = chapters.filter((c) => c.subject_id === selectedSubjectId);

  function handleDomainChange(nextDomain: "aptitude" | "programming" | "placement") {
    setDomainTab(nextDomain);
    const first = subjects.find((s) => s.college_domain === nextDomain);
    setSelectedSubjectId(first?.id || "");
    setSelectedChapterId("");
  }

  async function startCollegePractice() {
    if (!selectedSubjectId) {
      toast.error("Select a topic first");
      return;
    }
    setStarting(true);
    try {
      const res = await fetch("/api/practice/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "college",
          subjectId: selectedSubjectId,
          chapterId: selectedChapterId || null,
          difficulty,
          questionCount: hasPremiumOrPlacement ? 10 : 5,
          durationMinutes: 15,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not start practice");
        return;
      }
      router.push(`/exams/attempt/${data.attemptId}`);
    } catch {
      toast.error("Network error starting practice");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Disclaimer */}
      <Card className="border-blue-100 bg-white">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge className="mb-2 gap-1">
                <Briefcase className="h-3.5 w-3.5" /> College &amp; Placement Preparation
              </Badge>
              <CardTitle className="text-2xl">College Assessment &amp; Placement Hub</CardTitle>
              <CardDescription>
                Structured Aptitude, Programming, and Placement Readiness tracks with randomized
                questions and difficulty filters.
              </CardDescription>
            </div>
            {!hasPremiumOrPlacement && (
              <Button asChild size="sm">
                <Link href="/billing">Get Placement Pack (₹199)</Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>
              <strong>Practice Notice:</strong> Company-style mock tests on TECHLURA ExamHub are
              unofficial practice assessments designed for skill building and are not official
              company examinations unless explicitly authorized.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Weak Topic Identification */}
      {weakTopics.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2.5 text-sm">
              <AlertTriangle className="h-5 w-5 text-[#F59E0B]" />
              <span>
                <strong>Weak-Topic Focus Needed:</strong>{" "}
                {weakTopics.join(", ")} (below 60% accuracy)
              </span>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href="/performance">View Detailed Breakdown</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Three College Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Topic-Wise Randomized Practice</CardTitle>
          <CardDescription>
            Pick a category (Aptitude, Programming, or Placement Preparation), choose difficulty,
            and start immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            value={domainTab}
            onValueChange={(v) =>
              handleDomainChange(v as "aptitude" | "programming" | "placement")
            }
          >
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="aptitude" className="gap-1.5">
                <Brain className="h-4 w-4" /> Aptitude
              </TabsTrigger>
              <TabsTrigger value="programming" className="gap-1.5">
                <Code2 className="h-4 w-4" /> Programming
              </TabsTrigger>
              <TabsTrigger value="placement" className="gap-1.5">
                <Briefcase className="h-4 w-4" /> Placement Prep
              </TabsTrigger>
            </TabsList>

            <TabsContent value={domainTab} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSubjects.map((subj) => {
                  const active = subj.id === selectedSubjectId;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => {
                        setSelectedSubjectId(subj.id);
                        setSelectedChapterId("");
                      }}
                      className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#2563EB] bg-blue-50/70 ring-1 ring-[#2563EB]"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900">{subj.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{subj.description}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="col-topic">Topic / Module</Label>
                  <select
                    id="col-topic"
                    value={selectedChapterId}
                    onChange={(e) => setSelectedChapterId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="">All Topics</option>
                    {subjectChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="col-diff">Difficulty Level</Label>
                  <select
                    id="col-diff"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as "all" | "easy" | "medium" | "hard")
                    }
                    className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="all">Mixed Difficulty</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <Button onClick={startCollegePractice} disabled={starting} className="w-full">
                    <Play className="h-4 w-4" />
                    {starting ? "Launching..." : "Start Timed Practice"}
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Timed Mock Examinations & History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Timed College &amp; Placement Mocks</CardTitle>
            <CardDescription>Full timed simulations with server-side evaluation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {exams.length === 0 ? (
              <p className="text-sm text-slate-500">No college examinations published yet.</p>
            ) : (
              exams.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{ex.title}</p>
                      <Badge variant={ex.access_tier === "free" ? "success" : "warning"}>
                        {ex.access_tier === "free"
                          ? "Free"
                          : ex.access_tier === "placement_pack"
                            ? "Placement Pack"
                            : "Premium"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {ex.total_questions} Qs • {ex.duration_minutes} mins •{" "}
                      {ex.negative_marks_per_wrong > 0
                        ? `-${ex.negative_marks_per_wrong} negative marking`
                        : "No negative marking"}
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
            <CardTitle className="text-base">Recent College Test History</CardTitle>
            <CardDescription>Track speed, accuracy, and question explanations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentResults.length === 0 ? (
              <p className="text-sm text-slate-500">No college assessments completed yet.</p>
            ) : (
              recentResults.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold">{r.exam_title}</p>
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
