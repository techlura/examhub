"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Cpu, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface RegItem {
  id: string;
  code: string;
  name: string;
}

interface BranchItem {
  id: string;
  code: string;
  name: string;
}

interface SubjectItem {
  id: string;
  subject_code: string | null;
  name: string;
  regulation_id: string | null;
  branch_id: string | null;
  semester_number: number | null;
  verification_status: string | null;
}

interface UnitItem {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
}

interface TopicItem {
  id: string;
  unit_id: string;
  subject_id: string;
  title: string;
}

export function QuestionGeneratorClient({
  aiConfigured,
  aiProvider,
  aiModel,
  regulations,
  branches,
  subjects,
  units,
  topics,
}: {
  aiConfigured: boolean;
  aiProvider: "gemini" | "openai" | null;
  aiModel: string | null;
  regulations: RegItem[];
  branches: BranchItem[];
  subjects: SubjectItem[];
  units: UnitItem[];
  topics: TopicItem[];
}) {
  const [regulationId, setRegulationId] = useState(
    regulations.find((r) => r.code === "R2021")?.id || regulations[0]?.id || ""
  );
  const [branchId, setBranchId] = useState(branches[0]?.id || "");
  const [semesterNumber, setSemesterNumber] = useState<number>(3);
  const [subjectId, setSubjectId] = useState<string>("");
  const [unitId, setUnitId] = useState<string>("");
  const [topicId, setTopicId] = useState<string>("");
  const [questionType, setQuestionType] = useState<
    "mcq_single" | "numerical" | "programming" | "short_answer" | "descriptive"
  >("mcq_single");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [count, setCount] = useState<number>(5);
  const [generating, setGenerating] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [connStatus, setConnStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [lastResult, setLastResult] = useState<{
    createdCount: number;
    duplicateSkipped: number;
    warnings: string[];
    provider: string;
    model: string;
  } | null>(null);

  const filteredSubjects = useMemo(() => {
    return subjects.filter(
      (s) =>
        (!regulationId || s.regulation_id === regulationId) &&
        (!branchId || s.branch_id === branchId) &&
        (!semesterNumber || s.semester_number === semesterNumber)
    );
  }, [subjects, regulationId, branchId, semesterNumber]);

  const effectiveSubjectId = useMemo(() => {
    if (subjectId && filteredSubjects.some((s) => s.id === subjectId)) return subjectId;
    return filteredSubjects[0]?.id || "";
  }, [filteredSubjects, subjectId]);

  const subjectUnits = useMemo(
    () => units.filter((u) => u.subject_id === effectiveSubjectId),
    [units, effectiveSubjectId]
  );

  const effectiveUnitId = useMemo(() => {
    if (unitId && subjectUnits.some((u) => u.id === unitId)) return unitId;
    return subjectUnits[0]?.id || "";
  }, [subjectUnits, unitId]);

  const unitTopics = useMemo(
    () => topics.filter((t) => t.unit_id === effectiveUnitId),
    [topics, effectiveUnitId]
  );

  async function handleTestConnection() {
    setTestingConn(true);
    setConnStatus(null);
    try {
      const res = await fetch("/api/admin/ai/test", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.connected) {
        const msg = data.error || "Connection test failed";
        setConnStatus({ ok: false, message: msg });
        toast.error(msg);
        return;
      }
      const msg = `Connected to ${String(data.provider).toUpperCase()} (${data.model})`;
      setConnStatus({ ok: true, message: msg });
      toast.success(msg);
    } catch {
      const msg = "Network error testing AI connection";
      setConnStatus({ ok: false, message: msg });
      toast.error(msg);
    } finally {
      setTestingConn(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveSubjectId || !effectiveUnitId) {
      toast.error("Select a verified Subject and Unit with mapped syllabus topics first.");
      return;
    }
    setGenerating(true);
    setLastResult(null);
    try {
      const res = await fetch("/api/admin/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regulationId,
          branchId,
          semesterNumber,
          subjectId: effectiveSubjectId,
          unitId: effectiveUnitId,
          topicId: topicId || null,
          questionType,
          difficulty,
          count,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not generate questions");
        return;
      }
      setLastResult({
        createdCount: data.createdCount,
        duplicateSkipped: data.duplicateSkipped,
        warnings: data.warnings || [],
        provider: data.provider,
        model: data.model,
      });
      toast.success(
        `Generated ${data.createdCount} question(s) into the Pending Review queue!`
      );
    } catch {
      toast.error("Network error calling AI question generator");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Provider Status Banner */}
      {aiConfigured ? (
        <Card className="border-blue-200 bg-[#EFF6FF]/60">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-[#172033]">
            <div className="flex items-center gap-2.5">
              <Cpu className="h-5 w-5 text-[#2563EB]" />
              <span>
                Server AI Provider Active:{" "}
                <strong className="uppercase">{aiProvider}</strong> ({aiModel}) • Keys remain
                strictly server-side.
              </span>
            </div>
            <div className="flex items-center gap-2">
              {connStatus && (
                <Badge variant={connStatus.ok ? "success" : "destructive"}>
                  {connStatus.message}
                </Badge>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={testingConn}
                onClick={() => void handleTestConnection()}
              >
                {testingConn ? "Testing..." : "Test Gemini Connection"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-amber-300 bg-amber-50/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-amber-900">
              <AlertTriangle className="h-5 w-5 text-[#F59E0B]" />
              Server AI Provider Configuration Required
            </CardTitle>
            <CardDescription className="text-amber-800">
              No server-side AI API key was detected in <code>.env.local</code>. Add either{" "}
              <code>GEMINI_API_KEY</code> (optional <code>GEMINI_MODEL</code>) or{" "}
              <code>OPENAI_API_KEY</code> (optional <code>OPENAI_MODEL</code>) to{" "}
              <code>.env.local</code> without any <code>NEXT_PUBLIC_</code> prefix, then restart the
              Next.js server.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Generator Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#2563EB]" /> Generate Syllabus-Aligned Questions
          </CardTitle>
          <CardDescription>
            Questions are grounded strictly in the saved official unit/topic syllabus in Supabase
            and inserted with status <strong>Pending Review</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Regulation</Label>
                <select
                  value={regulationId}
                  onChange={(e) => {
                    setRegulationId(e.target.value);
                    setSubjectId("");
                    setUnitId("");
                    setTopicId("");
                  }}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  {regulations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Engineering Branch</Label>
                <select
                  value={branchId}
                  onChange={(e) => {
                    setBranchId(e.target.value);
                    setSubjectId("");
                    setUnitId("");
                    setTopicId("");
                  }}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Semester</Label>
                <select
                  value={semesterNumber}
                  onChange={(e) => {
                    setSemesterNumber(Number(e.target.value));
                    setSubjectId("");
                    setUnitId("");
                    setTopicId("");
                  }}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Subject</Label>
                <select
                  value={effectiveSubjectId}
                  onChange={(e) => {
                    setSubjectId(e.target.value);
                    setUnitId("");
                    setTopicId("");
                  }}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  {filteredSubjects.length === 0 ? (
                    <option value="">No mapped subjects for this filter</option>
                  ) : (
                    filteredSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subject_code} – {s.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Unit</Label>
                <select
                  value={effectiveUnitId}
                  onChange={(e) => {
                    setUnitId(e.target.value);
                    setTopicId("");
                  }}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  {subjectUnits.length === 0 ? (
                    <option value="">Map units in /admin/syllabus first</option>
                  ) : (
                    subjectUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {u.unit_number}: {u.title}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Topic (Optional)</Label>
                <select
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="">All Topics in Unit</option>
                  {unitTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Question Type</Label>
                <select
                  value={questionType}
                  onChange={(e) =>
                    setQuestionType(
                      e.target.value as
                        | "mcq_single"
                        | "numerical"
                        | "programming"
                        | "short_answer"
                        | "descriptive"
                    )
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="mcq_single">Single-Correct MCQ</option>
                  <option value="numerical">Numerical Problem</option>
                  <option value="programming">Programming Question</option>
                  <option value="short_answer">Short-Answer Question</option>
                  <option value="descriptive">Descriptive Question</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as "easy" | "medium" | "hard")}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Number of Questions (1–20)</Label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#475569]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>
                All generated items receive <strong>source_type = ai_generated</strong>,{" "}
                <strong>verification_status = pending_review</strong>, and remain{" "}
                <strong>unpublished</strong> until reviewed in{" "}
                <Link href="/admin/question-review" className="font-bold text-[#2563EB] underline">
                  Question Review &amp; Publishing
                </Link>
                .
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                disabled={generating || !aiConfigured || !effectiveUnitId}
              >
                <Sparkles className="h-4 w-4" />
                {generating ? "Generating..." : `Generate ${count} Questions`}
              </Button>
              <Button asChild variant="outline">
                <Link href="/admin/question-review">Open Review &amp; Approval Queue</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {lastResult && (
        <Card className="border-green-200 bg-green-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
              Generation Complete ({lastResult.provider.toUpperCase()} • {lastResult.model})
            </CardTitle>
            <CardDescription>
              Created <strong>{lastResult.createdCount}</strong> pending-review question(s) •
              Duplicates skipped: <strong>{lastResult.duplicateSkipped}</strong>
            </CardDescription>
          </CardHeader>
          {lastResult.warnings.length > 0 && (
            <CardContent className="space-y-1 text-xs text-amber-800">
              {lastResult.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}
