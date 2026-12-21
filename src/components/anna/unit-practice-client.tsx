"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Play } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { AcademicSubjectItem, AcademicUnitItem } from "@/lib/data/student-dashboard";

interface UnitPracticeClientProps {
  subjects: AcademicSubjectItem[];
  units: AcademicUnitItem[];
  initialSubjectId?: string;
  canAccessBranchBank: boolean;
}

export function UnitPracticeClient({
  subjects,
  units,
  initialSubjectId,
  canAccessBranchBank,
}: UnitPracticeClientProps) {
  const router = useRouter();
  const [subjectId, setSubjectId] = useState<string>(
    initialSubjectId && subjects.some((s) => s.id === initialSubjectId)
      ? initialSubjectId
      : subjects[0]?.id || ""
  );
  const [startingKey, setStartingKey] = useState<string | null>(null);

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const subjectUnits = units.filter((u) => u.subject_id === subjectId);

  async function launchTest(unitId: string | null, testCategory: "unit_wise" | "subject_wise") {
    if (!subjectId) return;
    const key = unitId || "subject";
    setStartingKey(key);
    try {
      const res = await fetch("/api/practice/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "college",
          subjectId,
          unitId,
          testCategory,
          difficulty: "all",
          questionCount: testCategory === "unit_wise" ? 20 : 30,
          durationMinutes: testCategory === "unit_wise" ? 25 : 40,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to launch test");
        return;
      }
      router.push(`/exams/attempt/${data.attemptId}`);
    } catch {
      toast.error("Network error starting test");
    } finally {
      setStartingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="w-full max-w-md space-y-1.5">
            <Label htmlFor="up-subject">Select Subject</Label>
            <select
              id="up-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_code ? `${s.subject_code} – ` : ""}
                  {s.name} (Sem {s.semester_number || "—"})
                </option>
              ))}
            </select>
          </div>
          {canAccessBranchBank ? (
            <Button
              onClick={() => void launchTest(null, "subject_wise")}
              disabled={!subjectId || startingKey === "subject"}
            >
              <Play className="h-4 w-4" />
              {startingKey === "subject"
                ? "Generating..."
                : "Start 30-Q Full Subject Test"}
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href="/billing">
                <Lock className="h-4 w-4" /> Upgrade for Unit &amp; Subject Tests (₹99+)
              </Link>
            </Button>
          )}
        </CardHeader>
      </Card>

      {selectedSubject && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{selectedSubject.subject_code}</Badge>
            <span className="text-sm font-bold text-[#172033]">{selectedSubject.name}</span>
            {selectedSubject.syllabus_source && (
              <span className="text-xs text-[#475569]">• Source: {selectedSubject.syllabus_source}</span>
            )}
          </div>

          {subjectUnits.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-sm text-[#475569]">
                Detailed unit breakdown for {selectedSubject.subject_code} is pending official PDF
                import. You can still launch subject-level practice above once questions are added.
              </CardContent>
            </Card>
          ) : (
            subjectUnits.map((u) => (
              <Card key={u.id}>
                <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <Badge className="mb-1.5">Unit {u.unit_number}</Badge>
                    <CardTitle className="text-lg">{u.title}</CardTitle>
                    <CardDescription>{u.topics_summary}</CardDescription>
                  </div>
                  {canAccessBranchBank ? (
                    <Button
                      size="sm"
                      disabled={startingKey === u.id}
                      onClick={() => void launchTest(u.id, "unit_wise")}
                    >
                      <Play className="h-3.5 w-3.5" />
                      {startingKey === u.id ? "Launching..." : "Start 20-Q Unit Test"}
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline">
                      <Link href="/billing">
                        <Lock className="h-3.5 w-3.5" /> Locked
                      </Link>
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="grid gap-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569] sm:grid-cols-2">
                  {u.learning_objectives && (
                    <div>
                      <p className="font-bold text-[#172033]">Learning Objectives</p>
                      <p className="mt-0.5">{u.learning_objectives}</p>
                    </div>
                  )}
                  {u.important_concepts && (
                    <div>
                      <p className="font-bold text-[#172033]">Important Concepts</p>
                      <p className="mt-0.5">{u.important_concepts}</p>
                    </div>
                  )}
                  {u.important_formulas && (
                    <div>
                      <p className="font-bold text-[#172033]">Key Formulas &amp; Complexity</p>
                      <p className="mt-0.5">{u.important_formulas}</p>
                    </div>
                  )}
                  {u.practical_topics && (
                    <div>
                      <p className="font-bold text-[#172033]">Practical / Programming Topics</p>
                      <p className="mt-0.5">{u.practical_topics}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
