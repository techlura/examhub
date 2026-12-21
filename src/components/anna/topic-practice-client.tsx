"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Play } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type {
  AcademicSubjectItem,
  AcademicTopicItem,
  AcademicUnitItem,
} from "@/lib/data/student-dashboard";

interface TopicPracticeClientProps {
  subjects: AcademicSubjectItem[];
  units: AcademicUnitItem[];
  topics: AcademicTopicItem[];
  initialSubjectId?: string;
  canAccessBranchBank: boolean;
}

export function TopicPracticeClient({
  subjects,
  units,
  topics,
  initialSubjectId,
  canAccessBranchBank,
}: TopicPracticeClientProps) {
  const router = useRouter();
  const [subjectId, setSubjectId] = useState<string>(
    initialSubjectId && subjects.some((s) => s.id === initialSubjectId)
      ? initialSubjectId
      : subjects[0]?.id || ""
  );
  const [unitId, setUnitId] = useState<string>("");
  const [topicId, setTopicId] = useState<string>("");
  const [difficulty, setDifficulty] = useState<"all" | "easy" | "medium" | "hard">("all");
  const [starting, setStarting] = useState(false);

  const subjectUnits = units.filter((u) => u.subject_id === subjectId);
  const unitTopics = topics.filter((t) =>
    unitId ? t.unit_id === unitId : t.subject_id === subjectId
  );

  async function startTopicTest() {
    if (!subjectId) return;
    setStarting(true);
    try {
      const res = await fetch("/api/practice/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "college",
          subjectId,
          unitId: unitId || null,
          topicId: topicId || null,
          testCategory: "topic_wise",
          difficulty,
          questionCount: 10,
          durationMinutes: 15,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not start topic practice");
        return;
      }
      router.push(`/exams/attempt/${data.attemptId}`);
    } catch {
      toast.error("Network error starting topic practice");
    } finally {
      setStarting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Topic-Wise Practice Generator (10 Questions • 15 Minutes)</CardTitle>
        <CardDescription>
          Filter by Subject, Unit, Topic, and Difficulty (Easy, Medium, Hard).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="tp-subj">Subject</Label>
            <select
              id="tp-subj"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setUnitId("");
                setTopicId("");
              }}
              className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_code ? `${s.subject_code} – ` : ""}
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tp-unit">Unit</Label>
            <select
              id="tp-unit"
              value={unitId}
              onChange={(e) => {
                setUnitId(e.target.value);
                setTopicId("");
              }}
              className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
            >
              <option value="">All Units</option>
              {subjectUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.unit_number}: {u.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tp-topic">Topic</Label>
            <select
              id="tp-topic"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
            >
              <option value="">All Topics</option>
              {unitTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tp-diff">Difficulty</Label>
            <select
              id="tp-diff"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "all" | "easy" | "medium" | "hard")
              }
              className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
            >
              <option value="all">Mixed Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        {canAccessBranchBank ? (
          <Button onClick={startTopicTest} disabled={starting || !subjectId}>
            <Play className="h-4 w-4" />
            {starting ? "Generating 10-Q Test..." : "Start 10-Question Topic Test"}
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href="/billing">
              <Lock className="h-4 w-4" /> Upgrade Plan to Unlock Topic Practice (₹99+)
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
