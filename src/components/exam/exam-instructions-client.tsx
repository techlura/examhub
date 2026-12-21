"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Clock, Play, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

interface ExamInstructionsClientProps {
  exam: {
    id: string;
    title: string;
    description: string | null;
    mode: string;
    exam_kind: string;
    duration_minutes: number;
    total_questions: number;
    marks_per_question: number;
    negative_marks_per_wrong: number;
    access_tier: string;
  };
  hasAccess: boolean;
  lockReason?: string;
}

export function ExamInstructionsClient({
  exam,
  hasAccess,
  lockReason,
}: ExamInstructionsClientProps) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);

  async function handleStart() {
    setStarting(true);
    try {
      const res = await fetch(`/api/exams/${exam.id}/start`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to start examination");
        return;
      }
      toast.success(data.resumed ? "Resuming your active attempt..." : "Examination started!");
      router.push(`/exams/attempt/${data.attemptId}`);
    } catch {
      toast.error("Network error starting examination");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <Button asChild variant="ghost" size="sm">
        <Link href="/dashboard">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
      </Button>

      <Card className="shadow-md">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="capitalize">{exam.mode} Mode</Badge>
            <Badge variant="outline" className="capitalize">
              {exam.exam_kind.replace("_", " ")}
            </Badge>
            <Badge variant={exam.access_tier === "free" ? "success" : "warning"}>
              {exam.access_tier === "free" ? "Free Access" : "Premium"}
            </Badge>
          </div>
          <CardTitle className="pt-2 text-2xl">{exam.title}</CardTitle>
          <CardDescription>{exam.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Questions</p>
              <p className="mt-1 text-lg font-bold text-[#0F172A]">{exam.total_questions}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Duration</p>
              <p className="mt-1 flex items-center gap-1 text-lg font-bold text-[#0F172A]">
                <Clock className="h-4 w-4 text-[#2563EB]" /> {exam.duration_minutes}m
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Marks / Question</p>
              <p className="mt-1 text-lg font-bold text-[#16A34A]">+{exam.marks_per_question}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Negative Marking</p>
              <p className="mt-1 text-lg font-bold text-slate-800">
                {exam.negative_marks_per_wrong > 0 ? `-${exam.negative_marks_per_wrong}` : "None"}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-blue-100 bg-blue-50/50 p-4 text-sm text-slate-700">
            <p className="flex items-center gap-2 font-semibold text-[#0F172A]">
              <ShieldCheck className="h-4 w-4 text-[#2563EB]" /> Examination Rules
            </p>
            <ul className="list-inside list-disc space-y-1.5 text-xs sm:text-sm">
              <li>The countdown timer is enforced by the server from the moment you begin.</li>
              <li>Your selected answers are automatically saved to the database.</li>
              <li>Use &ldquo;Mark for Review&rdquo; to flag questions you wish to revisit.</li>
              <li>The examination submits automatically when the timer reaches 00:00.</li>
            </ul>
          </div>

          {!hasAccess ? (
            <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5 text-sm text-amber-900">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
                <span>
                  {lockReason || (
                    <>
                      This examination requires an active{" "}
                      <strong>
                        {exam.access_tier === "placement_pack"
                          ? "Placement Preparation Pack"
                          : "Premium"}
                      </strong>{" "}
                      subscription.
                    </>
                  )}
                </span>
              </div>
              <Button asChild>
                <Link href="/billing">View Plans</Link>
              </Button>
            </div>
          ) : (
            <Button onClick={handleStart} disabled={starting} size="lg" className="w-full">
              {starting ? (
                "Preparing Examination..."
              ) : (
                <>
                  <Play className="h-4 w-4" /> Start Examination Now
                </>
              )}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
