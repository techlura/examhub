"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  Eye,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface RegItem {
  id: string;
  code: string;
}
interface BranchItem {
  id: string;
  code: string;
}
interface SubjectItem {
  id: string;
  subject_code: string | null;
  name: string;
}
interface UnitItem {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
}

interface ReviewQuestionItem {
  id: string;
  subject_id: string;
  subject_name: string;
  subject_code: string | null;
  subject_verified: boolean;
  regulation_id: string | null;
  regulation_code: string | null;
  branch_id: string | null;
  branch_code: string | null;
  semester_number: number | null;
  unit_id: string | null;
  unit_label: string | null;
  question_type: string;
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  explanation: string;
  answer_text: string | null;
  solution_steps: string | null;
  marks: number;
  negative_marks: number;
  source_type: string;
  verification_status: string;
  rejection_reason: string | null;
  ai_provider: string | null;
  ai_model: string | null;
  is_published: boolean;
  options: Array<{
    id: string;
    option_label: string;
    option_text: string;
    is_correct: boolean;
  }>;
}

export function QuestionReviewClient({
  regulations,
  branches,
  subjects,
  units,
  questions,
}: {
  regulations: RegItem[];
  branches: BranchItem[];
  subjects: SubjectItem[];
  units: UnitItem[];
  questions: ReviewQuestionItem[];
}) {
  const router = useRouter();
  const [filterRegId, setFilterRegId] = useState("");
  const [filterBranchId, setFilterBranchId] = useState("");
  const [filterSem, setFilterSem] = useState("");
  const [filterSubjectId, setFilterSubjectId] = useState("");
  const [filterUnitId, setFilterUnitId] = useState("");

  const [selectedReviewIds, setSelectedReviewIds] = useState<string[]>([]);
  const [selectedPublishIds, setSelectedPublishIds] = useState<string[]>([]);
  const [rejectReason, setRejectReason] = useState("");
  const [editingQ, setEditingQ] = useState<ReviewQuestionItem | null>(null);
  const [editPrompt, setEditPrompt] = useState("");
  const [editExplanation, setEditExplanation] = useState("");
  const [editAnswerText, setEditAnswerText] = useState("");
  const [editSolutionSteps, setEditSolutionSteps] = useState("");
  const [editDifficulty, setEditDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [editOptions, setEditOptions] = useState<
    Array<{ optionLabel: string; optionText: string; isCorrect: boolean }>
  >([]);
  const [publishPreviewOpen, setPublishPreviewOpen] = useState(false);
  const [publishSummary, setPublishSummary] = useState<{
    publishedCount: number;
    skippedAlreadyPublished: number;
    failedCount: number;
    errors: string[];
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (filterRegId && q.regulation_id !== filterRegId) return false;
      if (filterBranchId && q.branch_id !== filterBranchId) return false;
      if (filterSem && q.semester_number !== Number(filterSem)) return false;
      if (filterSubjectId && q.subject_id !== filterSubjectId) return false;
      if (filterUnitId && q.unit_id !== filterUnitId) return false;
      return true;
    });
  }, [questions, filterRegId, filterBranchId, filterSem, filterSubjectId, filterUnitId]);

  const pendingList = useMemo(
    () =>
      filteredQuestions.filter(
        (q) =>
          q.verification_status === "pending_review" ||
          q.verification_status === "pending_verification"
      ),
    [filteredQuestions]
  );

  const approvedUnpublishedList = useMemo(
    () =>
      filteredQuestions.filter(
        (q) =>
          (q.verification_status === "approved" || q.verification_status === "verified") &&
          !q.is_published
      ),
    [filteredQuestions]
  );

  const rejectedList = useMemo(
    () => filteredQuestions.filter((q) => q.verification_status === "rejected"),
    [filteredQuestions]
  );

  const filterUnits = useMemo(
    () => (filterSubjectId ? units.filter((u) => u.subject_id === filterSubjectId) : units),
    [units, filterSubjectId]
  );

  function openEditModal(q: ReviewQuestionItem) {
    setEditingQ(q);
    setEditPrompt(q.prompt);
    setEditExplanation(q.explanation);
    setEditAnswerText(q.answer_text || "");
    setEditSolutionSteps(q.solution_steps || "");
    setEditDifficulty(q.difficulty);
    setEditOptions(
      q.options.map((o) => ({
        optionLabel: o.option_label,
        optionText: o.option_text,
        isCorrect: o.is_correct,
      }))
    );
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingQ) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/questions/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit",
          questionId: editingQ.id,
          prompt: editPrompt,
          explanation: editExplanation,
          answerText: editAnswerText || null,
          solutionSteps: editSolutionSteps || null,
          difficulty: editDifficulty,
          marks: editingQ.marks,
          negativeMarks: editingQ.negative_marks,
          options: editOptions.length > 0 ? editOptions : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update question");
        return;
      }
      toast.success("Question changes saved.");
      setEditingQ(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewAction(
    action: "approve" | "reject" | "delete",
    ids: string[]
  ) {
    if (ids.length === 0) {
      toast.error("Select at least one question first.");
      return;
    }
    if (action === "reject" && rejectReason.trim().length < 3) {
      toast.error("Enter a rejection reason (min 3 characters).");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/questions/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          questionIds: ids,
          ...(action === "reject" ? { rejectionReason: rejectReason } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed");
        return;
      }
      toast.success(
        action === "approve"
          ? `Approved ${ids.length} question(s).`
          : action === "reject"
            ? `Rejected ${ids.length} question(s).`
            : `Deleted ${ids.length} question(s).`
      );
      setSelectedReviewIds([]);
      setRejectReason("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function executeBulkPublish() {
    if (selectedPublishIds.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/questions/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionIds: selectedPublishIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Bulk publish failed");
        return;
      }
      setPublishSummary({
        publishedCount: data.publishedCount ?? 0,
        skippedAlreadyPublished: data.skippedAlreadyPublished ?? 0,
        failedCount: data.failedCount ?? 0,
        errors: data.errors ?? [],
      });
      toast.success(`Published ${data.publishedCount} question(s).`);
      setPublishPreviewOpen(false);
      setSelectedPublishIds([]);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Shared Academic Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={filterRegId}
            onChange={(e) => setFilterRegId(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="">All Regulations</option>
            {regulations.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code}
              </option>
            ))}
          </select>
          <select
            value={filterBranchId}
            onChange={(e) => setFilterBranchId(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code}
              </option>
            ))}
          </select>
          <select
            value={filterSem}
            onChange={(e) => setFilterSem(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={String(s)}>
                Sem {s}
              </option>
            ))}
          </select>
          <select
            value={filterSubjectId}
            onChange={(e) => {
              setFilterSubjectId(e.target.value);
              setFilterUnitId("");
            }}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.subject_code ? `${s.subject_code} – ` : ""}
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={filterUnitId}
            onChange={(e) => setFilterUnitId(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="">All Units</option>
            {filterUnits.map((u) => (
              <option key={u.id} value={u.id}>
                Unit {u.unit_number}: {u.title}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending Review ({pendingList.length})</TabsTrigger>
          <TabsTrigger value="publish">
            Ready to Bulk Publish ({approvedUnpublishedList.length})
          </TabsTrigger>
          <TabsTrigger value="rejected">Rejected ({rejectedList.length})</TabsTrigger>
        </TabsList>

        {/* Tab 1: Pending Review & Approval */}
        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <CardTitle className="text-base">Pending Review Queue</CardTitle>
                <CardDescription>
                  Review generated or draft questions, edit details, approve into the bank, or
                  reject with a reason.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSelectedReviewIds(
                      selectedReviewIds.length === pendingList.length
                        ? []
                        : pendingList.map((q) => q.id)
                    )
                  }
                >
                  {selectedReviewIds.length === pendingList.length && pendingList.length > 0
                    ? "Deselect All"
                    : "Select All"}
                </Button>
                <Button
                  size="sm"
                  disabled={busy || selectedReviewIds.length === 0}
                  onClick={() => void handleReviewAction("approve", selectedReviewIds)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve Selected (
                  {selectedReviewIds.length})
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedReviewIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50/50 p-3">
                  <Input
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason for rejecting selected question(s)..."
                    className="h-9 flex-1 bg-white text-xs"
                  />
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={() => void handleReviewAction("reject", selectedReviewIds)}
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject Selected
                  </Button>
                </div>
              )}

              {pendingList.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#475569]">
                  No pending questions match the selected filters.
                </p>
              ) : (
                pendingList.map((q) => {
                  const checked = selectedReviewIds.includes(q.id);
                  return (
                    <div
                      key={q.id}
                      className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedReviewIds((prev) =>
                                prev.includes(q.id)
                                  ? prev.filter((id) => id !== q.id)
                                  : [...prev, q.id]
                              )
                            }
                            className="h-4 w-4 accent-[#2563EB]"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="warning">Pending Review</Badge>
                            <Badge variant="outline">{q.source_type.replace("_", " ")}</Badge>
                            <Badge variant="outline">{q.question_type}</Badge>
                            <Badge variant="secondary" className="capitalize">
                              {q.difficulty}
                            </Badge>
                            {q.branch_code && <Badge variant="outline">{q.branch_code}</Badge>}
                            {q.subject_code && <Badge variant="outline">{q.subject_code}</Badge>}
                            {q.unit_label && <Badge variant="secondary">{q.unit_label}</Badge>}
                          </div>
                        </label>
                        <div className="flex gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => openEditModal(q)}>
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleReviewAction("approve", [q.id])}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busy}
                            onClick={() => void handleReviewAction("delete", [q.id])}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      <p className="text-sm font-semibold text-[#172033]">{q.prompt}</p>

                      {q.options.length > 0 ? (
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {q.options.map((o) => (
                            <div
                              key={o.id}
                              className={`rounded-lg border px-3 py-1.5 text-xs ${
                                o.is_correct
                                  ? "border-green-300 bg-green-50 font-semibold text-green-900"
                                  : "border-slate-200 bg-slate-50 text-[#475569]"
                              }`}
                            >
                              {o.option_label}. {o.option_text}
                            </div>
                          ))}
                        </div>
                      ) : (
                        q.answer_text && (
                          <div className="rounded-lg border border-green-200 bg-green-50/70 p-2.5 text-xs text-green-900">
                            <strong>Model Answer:</strong> {q.answer_text}
                          </div>
                        )
                      )}

                      <div className="rounded-lg border border-blue-100 bg-[#EFF6FF] p-2.5 text-xs text-[#172033]">
                        <strong>Explanation:</strong> {q.explanation}
                        {q.solution_steps && (
                          <p className="mt-1">
                            <strong>Steps:</strong> {q.solution_steps}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Bulk Publishing Workflow */}
        <TabsContent value="publish" className="space-y-4">
          {publishSummary && (
            <Card className="border-green-200 bg-green-50/50">
              <CardContent className="space-y-1 p-4 text-xs">
                <p className="font-bold text-[#172033]">
                  Bulk Publish Summary: Published {publishSummary.publishedCount} • Skipped Already
                  Published {publishSummary.skippedAlreadyPublished} • Failed{" "}
                  {publishSummary.failedCount}
                </p>
                {publishSummary.errors.map((e, i) => (
                  <p key={i} className="text-red-700">
                    {e}
                  </p>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <CardTitle className="text-base">Approved &amp; Unpublished Questions</CardTitle>
                <CardDescription>
                  Select approved questions, preview them, and bulk publish to the active question
                  bank.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSelectedPublishIds(
                      selectedPublishIds.length === approvedUnpublishedList.length
                        ? []
                        : approvedUnpublishedList.map((q) => q.id)
                    )
                  }
                >
                  {selectedPublishIds.length === approvedUnpublishedList.length &&
                  approvedUnpublishedList.length > 0
                    ? "Deselect All"
                    : "Select All"}
                </Button>
                <Button
                  size="sm"
                  disabled={selectedPublishIds.length === 0}
                  onClick={() => setPublishPreviewOpen(true)}
                >
                  <Eye className="h-3.5 w-3.5" /> Preview &amp; Publish ({selectedPublishIds.length})
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {approvedUnpublishedList.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#475569]">
                  No approved unpublished questions match the selected filters.
                </p>
              ) : (
                approvedUnpublishedList.map((q) => (
                  <label
                    key={q.id}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E2E8F0] p-3.5 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPublishIds.includes(q.id)}
                      onChange={() =>
                        setSelectedPublishIds((prev) =>
                          prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                        )
                      }
                      className="mt-1 h-4 w-4 accent-[#2563EB]"
                    />
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="success">Approved</Badge>
                        {!q.subject_verified && (
                          <Badge variant="warning">Subject Syllabus Unverified</Badge>
                        )}
                        <Badge variant="outline">{q.subject_code || q.subject_name}</Badge>
                        {q.unit_label && <Badge variant="secondary">{q.unit_label}</Badge>}
                        <Badge variant="outline">{q.source_type}</Badge>
                      </div>
                      <p className="text-sm font-medium text-[#172033]">{q.prompt}</p>
                    </div>
                  </label>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Rejected Questions */}
        <TabsContent value="rejected" className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rejected Questions ({rejectedList.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {rejectedList.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#475569]">No rejected questions.</p>
              ) : (
                rejectedList.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50/40 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#172033]">{q.prompt}</p>
                      <p className="text-xs text-red-700">
                        Reason: {q.rejection_reason || "Rejected during review"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEditModal(q)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleReviewAction("approve", [q.id])}
                      >
                        Re-Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busy}
                        onClick={() => void handleReviewAction("delete", [q.id])}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Modal */}
      <Dialog open={Boolean(editingQ)} onOpenChange={(o) => !o && setEditingQ(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Question Before Approval</DialogTitle>
            <DialogDescription>
              Update text, difficulty, options, answer, or explanation cleanly.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitEdit} className="space-y-3">
            <div className="space-y-1">
              <Label>Question Text</Label>
              <Textarea
                required
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Difficulty</Label>
              <select
                value={editDifficulty}
                onChange={(e) =>
                  setEditDifficulty(e.target.value as "easy" | "medium" | "hard")
                }
                className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            {editOptions.length > 0 ? (
              <div className="space-y-2">
                <Label>Options</Label>
                {editOptions.map((o, idx) => (
                  <div key={o.optionLabel} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="editCorrect"
                      checked={o.isCorrect}
                      onChange={() =>
                        setEditOptions((prev) =>
                          prev.map((opt, i) => ({ ...opt, isCorrect: i === idx }))
                        )
                      }
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                    <span className="w-5 text-xs font-bold">{o.optionLabel}.</span>
                    <Input
                      required
                      value={o.optionText}
                      onChange={(e) =>
                        setEditOptions((prev) =>
                          prev.map((opt, i) =>
                            i === idx ? { ...opt, optionText: e.target.value } : opt
                          )
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                <Label>Model Answer</Label>
                <Textarea
                  value={editAnswerText}
                  onChange={(e) => setEditAnswerText(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-1">
              <Label>Explanation</Label>
              <Textarea
                required
                value={editExplanation}
                onChange={(e) => setEditExplanation(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Solution Steps (Optional)</Label>
              <Textarea
                value={editSolutionSteps}
                onChange={(e) => setEditSolutionSteps(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingQ(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Publish Preview Dialog */}
      <Dialog open={publishPreviewOpen} onOpenChange={setPublishPreviewOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Confirm Bulk Publication ({selectedPublishIds.length})</DialogTitle>
            <DialogDescription>
              Only approved questions linked to verified syllabi will be published. Duplicates and
              unverified syllabus items are automatically rejected.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
            {approvedUnpublishedList
              .filter((q) => selectedPublishIds.includes(q.id))
              .map((q) => (
                <div key={q.id} className="rounded-lg border border-slate-200 p-2.5">
                  <span className="font-bold text-[#2563EB]">
                    [{q.subject_code || q.subject_name}]{" "}
                  </span>
                  <span>{q.prompt}</span>
                </div>
              ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishPreviewOpen(false)}>
              Cancel
            </Button>
            <Button disabled={busy} onClick={() => void executeBulkPublish()}>
              <Send className="h-3.5 w-3.5" /> Publish Selected Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
