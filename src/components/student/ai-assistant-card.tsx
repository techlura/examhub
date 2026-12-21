"use client";

import { useState } from "react";
import { Sparkles, Loader2, AlertCircle, BookOpen, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface AiAssistantResponse {
  disclaimer?: string;
  explanation?: string;
  keyTakeaways?: string[];
  suggestedRevisionStep?: string;
  error?: string;
}

interface AiAssistantCardProps {
  subjects?: Array<{ id: string; name: string; subject_code: string | null }>;
  defaultMode?: "study_concept" | "suggest_revision";
}

export function AiAssistantCard({
  subjects = [],
  defaultMode = "suggest_revision",
}: AiAssistantCardProps) {
  const [mode, setMode] = useState<"study_concept" | "suggest_revision">(defaultMode);
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id ?? "");
  const [topicTitle, setTopicTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState<AiAssistantResponse | null>(null);

  const handleAsk = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          subjectId: mode === "study_concept" && subjectId ? subjectId : undefined,
          topicTitle: mode === "study_concept" && topicTitle.trim() ? topicTitle.trim() : undefined,
        }),
      });
      const json = (await res.json()) as AiAssistantResponse;
      if (!res.ok) {
        setError(json.error || "Could not fetch AI study support right now.");
        setReply(null);
      } else {
        setReply(json);
      }
    } catch {
      setError("Network error while contacting the AI Learning Assistant.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-900">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-[#172033] dark:text-slate-100">
                AI Learning Assistant
              </CardTitle>
              <CardDescription className="text-xs text-[#475569] dark:text-slate-400">
                Grounded in your verified syllabus and real test performance.
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="text-[11px]">
            AI Study Support
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === "suggest_revision" ? "default" : "outline"}
            onClick={() => setMode("suggest_revision")}
          >
            Suggest Revision Priorities
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "study_concept" ? "default" : "outline"}
            onClick={() => setMode("study_concept")}
          >
            Explain a Syllabus Concept
          </Button>
        </div>

        {mode === "study_concept" && (
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              aria-label="Select subject for concept study"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Any active subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_code ? `${s.subject_code} – ` : ""}
                  {s.name}
                </option>
              ))}
            </select>
            <Input
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="e.g. B-Trees, Bayes Theorem, Pointers"
              maxLength={140}
            />
          </div>
        )}

        <Button type="button" onClick={handleAsk} disabled={loading} size="sm" className="w-full sm:w-auto">
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating grounded guidance...
            </>
          ) : (
            <>
              <RefreshCw className="mr-2 h-4 w-4" />
              {mode === "suggest_revision" ? "Analyze My Revision Focus" : "Explain Concept"}
            </>
          )}
        </Button>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {reply && (
          <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#2563EB] dark:text-blue-400">
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {reply.disclaimer ||
                  "AI-Generated Study Support: Supplement this guidance with official Anna University syllabus material."}
              </span>
            </div>
            {reply.explanation && (
              <p className="leading-relaxed text-[#172033] dark:text-slate-200">
                {reply.explanation}
              </p>
            )}
            {Array.isArray(reply.keyTakeaways) && reply.keyTakeaways.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-slate-400">
                  Key Takeaways
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-[#475569] dark:text-slate-300">
                  {reply.keyTakeaways.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}
            {reply.suggestedRevisionStep && (
              <div className="rounded-lg border border-blue-200 bg-[#EFF6FF] p-2.5 text-xs font-medium text-[#172033] dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
                <span className="font-bold text-[#2563EB] dark:text-blue-400">Next Step: </span>
                {reply.suggestedRevisionStep}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
