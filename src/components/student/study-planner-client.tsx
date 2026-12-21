"use client";

import { useMemo, useState } from "react";
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  Plus,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";

export interface StudyPlanRow {
  id: string;
  title: string;
  plan_type: "daily" | "weekly" | "exam_target";
  subject_id: string | null;
  unit_id: string | null;
  topic_id: string | null;
  target_date: string | null;
  target_minutes: number;
  target_questions: number;
  completed_questions: number;
  completed_minutes: number;
  status: "planned" | "in_progress" | "completed";
  notes: string | null;
  created_at: string;
}

export interface StudySessionRow {
  id: string;
  plan_id: string | null;
  subject_id: string | null;
  unit_id: string | null;
  topic_id: string | null;
  title: string;
  planned_date: string;
  duration_minutes: number;
  status: "planned" | "completed";
  completed_at: string | null;
  created_at: string;
}

interface StudyPlannerClientProps {
  initialPlans: StudyPlanRow[];
  initialSessions: StudySessionRow[];
  subjects: Array<{ id: string; name: string; subject_code: string | null }>;
  units: Array<{ id: string; subject_id: string; unit_number: number; title: string }>;
  topics: Array<{ id: string; unit_id: string; subject_id: string; title: string }>;
  migrationMissing: boolean;
}

export function StudyPlannerClient({
  initialPlans,
  initialSessions,
  subjects,
  units,
  topics,
  migrationMissing,
}: StudyPlannerClientProps) {
  const [plans, setPlans] = useState<StudyPlanRow[]>(initialPlans);
  const [sessions, setSessions] = useState<StudySessionRow[]>(initialSessions);

  // Create plan form
  const [title, setTitle] = useState("");
  const [planType, setPlanType] = useState<"daily" | "weekly" | "exam_target">("daily");
  const [subjectId, setSubjectId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [targetMinutes, setTargetMinutes] = useState("45");
  const [targetQuestions, setTargetQuestions] = useState("20");
  const [notes, setNotes] = useState("");

  // Edit plan state
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCompletedMinutes, setEditCompletedMinutes] = useState("0");
  const [editCompletedQuestions, setEditCompletedQuestions] = useState("0");
  const [editStatus, setEditStatus] = useState<"planned" | "in_progress" | "completed">("planned");

  // Session form
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionPlanId, setSessionPlanId] = useState("");
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sessionDuration, setSessionDuration] = useState("30");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);

  const filteredUnits = useMemo(
    () => (subjectId ? units.filter((u) => u.subject_id === subjectId) : []),
    [units, subjectId]
  );
  const filteredTopics = useMemo(
    () =>
      unitId
        ? topics.filter((t) => t.unit_id === unitId)
        : subjectId
        ? topics.filter((t) => t.subject_id === subjectId)
        : [],
    [topics, subjectId, unitId]
  );

  const completedPlans = plans.filter((p) => p.status === "completed").length;
  const completedSessions = sessions.filter((s) => s.status === "completed");
  const totalLoggedMinutes = completedSessions.reduce((acc, s) => acc + s.duration_minutes, 0);

  const createPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/study-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "plan",
          title: title.trim(),
          planType,
          subjectId: subjectId || null,
          unitId: unitId || null,
          topicId: topicId || null,
          targetDate: targetDate || null,
          targetMinutes: Number(targetMinutes) || 45,
          targetQuestions: Number(targetQuestions) || 20,
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Could not create study plan." });
      } else {
        setPlans((prev) => [json.data as StudyPlanRow, ...prev]);
        setTitle("");
        setNotes("");
        setFeedback({ type: "ok", text: "Study plan created." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error creating study plan." });
    } finally {
      setBusy(false);
    }
  };

  const startEditPlan = (plan: StudyPlanRow) => {
    setEditingPlanId(plan.id);
    setEditTitle(plan.title);
    setEditCompletedMinutes(String(plan.completed_minutes));
    setEditCompletedQuestions(String(plan.completed_questions));
    setEditStatus(plan.status);
  };

  const saveEditPlan = async (planId: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const completedMinutes = Math.max(0, Number(editCompletedMinutes) || 0);
      const completedQuestions = Math.max(0, Number(editCompletedQuestions) || 0);
      const res = await fetch("/api/study-planner", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "plan",
          id: planId,
          title: editTitle.trim(),
          completedMinutes,
          completedQuestions,
          status: editStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Failed to update study plan." });
      } else {
        setPlans((prev) =>
          prev.map((p) =>
            p.id === planId
              ? {
                  ...p,
                  title: editTitle.trim() || p.title,
                  completed_minutes: completedMinutes,
                  completed_questions: completedQuestions,
                  status: editStatus,
                }
              : p
          )
        );
        setEditingPlanId(null);
        setFeedback({ type: "ok", text: "Study plan updated." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error updating study plan." });
    } finally {
      setBusy(false);
    }
  };

  const deletePlan = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/study-planner?id=${encodeURIComponent(id)}&entity=plan`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPlans((prev) => prev.filter((p) => p.id !== id));
      } else {
        const j = await res.json();
        setFeedback({ type: "err", text: j.error || "Could not delete plan." });
      }
    } finally {
      setBusy(false);
    }
  };

  const createSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionTitle.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const linkedPlan = plans.find((p) => p.id === sessionPlanId);
      const res = await fetch("/api/study-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "session",
          planId: sessionPlanId || null,
          subjectId: linkedPlan?.subject_id || null,
          unitId: linkedPlan?.unit_id || null,
          topicId: linkedPlan?.topic_id || null,
          title: sessionTitle.trim(),
          plannedDate: sessionDate,
          durationMinutes: Number(sessionDuration) || 30,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Could not save study session." });
      } else {
        setSessions((prev) => [json.data as StudySessionRow, ...prev]);
        setSessionTitle("");
        setFeedback({ type: "ok", text: "Study session scheduled." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error creating study session." });
    } finally {
      setBusy(false);
    }
  };

  const toggleSessionStatus = async (s: StudySessionRow) => {
    const nextStatus = s.status === "completed" ? "planned" : "completed";
    setBusy(true);
    try {
      const res = await fetch("/api/study-planner", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity: "session", id: s.id, status: nextStatus }),
      });
      if (res.ok) {
        setSessions((prev) =>
          prev.map((row) =>
            row.id === s.id
              ? {
                  ...row,
                  status: nextStatus,
                  completed_at: nextStatus === "completed" ? new Date().toISOString() : null,
                }
              : row
          )
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const deleteSession = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/study-planner?id=${encodeURIComponent(id)}&entity=session`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== id));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {migrationMissing && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          Database tables for Study Planner are not initialized yet. Execute{" "}
          <code className="font-mono font-semibold">202612210009_phase6_student_intelligence.sql</code>{" "}
          in Supabase SQL Editor to enable saving plans and sessions.
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
              Active Goals
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#172033] dark:text-white">
              {plans.filter((p) => p.status !== "completed").length}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              Daily, weekly & exam targets
            </p>
          </CardContent>
        </Card>
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
              Completed Plans
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">{completedPlans}</p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              Of {plans.length} total study plans
            </p>
          </CardContent>
        </Card>
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
              Completed Sessions
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#2563EB]">
              {completedSessions.length}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              Of {sessions.length} logged sessions
            </p>
          </CardContent>
        </Card>
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
              Planned Study Time Logged
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#172033] dark:text-white">
              {totalLoggedMinutes} min
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              Contributes to your learning streak
            </p>
          </CardContent>
        </Card>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "ok"
              ? "border-green-200 bg-green-50 text-[#16A34A] dark:border-green-900/50 dark:bg-green-950/30"
              : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Creation Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Study Plan */}
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5 text-[#2563EB]" />
              Create Study Goal / Target
            </CardTitle>
            <CardDescription>
              Set daily goals, weekly targets, or upcoming internal/semester exam milestones.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={createPlan} className="space-y-3">
              <div>
                <Label htmlFor="plan-title">Goal Title</Label>
                <Input
                  id="plan-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Finish Unit 2 Trees & Graphs MCQs"
                  maxLength={160}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="plan-type">Goal Type</Label>
                  <select
                    id="plan-type"
                    value={planType}
                    onChange={(e) =>
                      setPlanType(e.target.value as "daily" | "weekly" | "exam_target")
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="daily">Daily Goal</option>
                    <option value="weekly">Weekly Target</option>
                    <option value="exam_target">Exam Prep Target</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="plan-date">Target Date</Label>
                  <Input
                    id="plan-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label htmlFor="plan-subject">Subject (Optional)</Label>
                  <select
                    id="plan-subject"
                    value={subjectId}
                    onChange={(e) => {
                      setSubjectId(e.target.value);
                      setUnitId("");
                      setTopicId("");
                    }}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">General</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subject_code ? `${s.subject_code} – ` : ""}
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="plan-unit">Unit</Label>
                  <select
                    id="plan-unit"
                    value={unitId}
                    disabled={!subjectId}
                    onChange={(e) => {
                      setUnitId(e.target.value);
                      setTopicId("");
                    }}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#172033] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">All units</option>
                    {filteredUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        U{u.unit_number}: {u.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="plan-topic">Topic</Label>
                  <select
                    id="plan-topic"
                    value={topicId}
                    disabled={!subjectId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#172033] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">All topics</option>
                    {filteredTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="plan-minutes">Target Minutes</Label>
                  <Input
                    id="plan-minutes"
                    type="number"
                    min={5}
                    max={1440}
                    value={targetMinutes}
                    onChange={(e) => setTargetMinutes(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="plan-questions">Target Questions</Label>
                  <Input
                    id="plan-questions"
                    type="number"
                    min={1}
                    max={500}
                    value={targetQuestions}
                    onChange={(e) => setTargetQuestions(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="plan-notes">Notes (Optional)</Label>
                <Textarea
                  id="plan-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Key formulas or sections to revise..."
                  maxLength={500}
                />
              </div>

              <Button type="submit" disabled={busy || migrationMissing} className="w-full">
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Save Study Goal
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Log Study Session */}
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5 text-[#2563EB]" />
              Schedule Study Session
            </CardTitle>
            <CardDescription>
              Log focused study blocks and mark them completed when finished.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={createSession} className="space-y-3">
              <div>
                <Label htmlFor="sess-title">Session Activity</Label>
                <Input
                  id="sess-title"
                  required
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  placeholder="e.g. Solve 25 DBMS Normalization questions"
                  maxLength={160}
                />
              </div>

              <div>
                <Label htmlFor="sess-plan">Link to Study Plan (Optional)</Label>
                <select
                  id="sess-plan"
                  value={sessionPlanId}
                  onChange={(e) => setSessionPlanId(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="">Standalone study session</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="sess-date">Planned Date</Label>
                  <Input
                    id="sess-date"
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="sess-duration">Duration (Minutes)</Label>
                  <Input
                    id="sess-duration"
                    type="number"
                    min={5}
                    max={600}
                    value={sessionDuration}
                    onChange={(e) => setSessionDuration(e.target.value)}
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="outline"
                disabled={busy || migrationMissing}
                className="w-full"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Study Session
              </Button>
            </form>

            <div className="mt-6 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-slate-400">
                Your Study Sessions ({sessions.length})
              </h3>
              {sessions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E2E8F0] p-4 text-center text-xs text-[#475569] dark:border-slate-700 dark:text-slate-400">
                  No study sessions scheduled yet.
                </p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="min-w-0">
                        <p
                          className={`truncate font-semibold ${
                            s.status === "completed"
                              ? "text-[#16A34A] line-through"
                              : "text-[#172033] dark:text-slate-100"
                          }`}
                        >
                          {s.title}
                        </p>
                        <p className="text-xs text-[#475569] dark:text-slate-400">
                          {s.planned_date} • {s.duration_minutes} mins
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant={s.status === "completed" ? "outline" : "default"}
                          disabled={busy}
                          onClick={() => toggleSessionStatus(s)}
                        >
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                          {s.status === "completed" ? "Done" : "Complete"}
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => deleteSession(s.id)}
                          aria-label="Delete study session"
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Plans List */}
      <Card className="dark:border-slate-800 dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarCheck2 className="h-5 w-5 text-[#2563EB]" />
            Your Study Plans & Targets ({plans.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {plans.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No study plans created yet"
              description="Create your first daily, weekly, or exam target above to track your question practice and syllabus completion."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {plans.map((p) => {
                const subj = p.subject_id ? subjectMap.get(p.subject_id) : null;
                const unit = p.unit_id ? unitMap.get(p.unit_id) : null;
                const topic = p.topic_id ? topicMap.get(p.topic_id) : null;
                const qPct = Math.min(
                  100,
                  Math.round((p.completed_questions / Math.max(1, p.target_questions)) * 100)
                );
                const mPct = Math.min(
                  100,
                  Math.round((p.completed_minutes / Math.max(1, p.target_minutes)) * 100)
                );
                const isEditing = editingPlanId === p.id;

                return (
                  <div
                    key={p.id}
                    className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">
                            {p.plan_type === "daily"
                              ? "Daily Goal"
                              : p.plan_type === "weekly"
                              ? "Weekly Target"
                              : "Exam Target"}
                          </Badge>
                          <Badge
                            variant={
                              p.status === "completed"
                                ? "success"
                                : p.status === "in_progress"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {p.status.replace("_", " ")}
                          </Badge>
                          {p.target_date && (
                            <span className="text-xs text-[#475569] dark:text-slate-400">
                              Due {p.target_date}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 font-bold text-[#172033] dark:text-slate-100">
                          {p.title}
                        </h3>
                        {(subj || unit || topic) && (
                          <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400">
                            {[
                              subj
                                ? `${subj.subject_code ? `${subj.subject_code} ` : ""}${subj.name}`
                                : null,
                              unit ? `Unit ${unit.unit_number}` : null,
                              topic ? topic.title : null,
                            ]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            isEditing ? setEditingPlanId(null) : startEditPlan(p)
                          }
                          aria-label="Edit study plan"
                        >
                          {isEditing ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => deletePlan(p.id)}
                          aria-label="Delete study plan"
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <div className="mb-1 flex justify-between font-medium text-[#475569] dark:text-slate-300">
                          <span>Questions Progress</span>
                          <span>
                            {p.completed_questions} / {p.target_questions} ({qPct}%)
                          </span>
                        </div>
                        <Progress value={qPct} className="h-2" />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between font-medium text-[#475569] dark:text-slate-300">
                          <span>Study Time Progress</span>
                          <span>
                            {p.completed_minutes} / {p.target_minutes} min ({mPct}%)
                          </span>
                        </div>
                        <Progress value={mPct} className="h-2" />
                      </div>
                    </div>

                    {p.notes && (
                      <p className="text-xs italic text-[#475569] dark:text-slate-400">
                        {p.notes}
                      </p>
                    )}

                    {isEditing && (
                      <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                        <div>
                          <Label className="text-xs">Title</Label>
                          <Input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                          />
                        </div>
                        <div className="grid gap-2 sm:grid-cols-3">
                          <div>
                            <Label className="text-xs">Completed Qs</Label>
                            <Input
                              type="number"
                              min={0}
                              value={editCompletedQuestions}
                              onChange={(e) => setEditCompletedQuestions(e.target.value)}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Completed Min</Label>
                            <Input
                              type="number"
                              min={0}
                              value={editCompletedMinutes}
                              onChange={(e) => setEditCompletedMinutes(e.target.value)}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Status</Label>
                            <select
                              value={editStatus}
                              onChange={(e) =>
                                setEditStatus(
                                  e.target.value as "planned" | "in_progress" | "completed"
                                )
                              }
                              className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs text-[#172033] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                            >
                              <option value="planned">Planned</option>
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingPlanId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => saveEditPlan(p.id)}
                          >
                            Update Goal
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
