"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckSquare, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface RegulationOption {
  id: string;
  code: string;
  name: string;
}

interface BranchOption {
  id: string;
  code: string;
  name: string;
}

interface SubjectChoice {
  id: string;
  name: string;
  subject_code: string | null;
  mode: "school" | "college";
  regulation_id: string | null;
  branch_id: string | null;
  semester_number: number | null;
  verification_status: string | null;
}

interface UnitChoice {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
}

interface TopicChoice {
  id: string;
  unit_id: string;
  subject_id: string;
  title: string;
}

interface ExamRow {
  id: string;
  title: string;
  mode: "school" | "college";
  exam_kind: string;
  test_category?: string | null;
  regulation_id?: string | null;
  branch_id?: string | null;
  semester_number?: number | null;
  duration_minutes: number;
  total_questions: number;
  marks_per_question: number;
  negative_marks_per_wrong: number;
  access_tier: string;
  is_free_branch_sample?: boolean;
  syllabus_verified?: boolean;
  is_published: boolean;
}

interface QuestionChoice {
  id: string;
  mode: "school" | "college";
  subject_id: string;
  unit_id: string | null;
  topic_id: string | null;
  difficulty: string;
  prompt: string;
  subject_name: string;
}

const TEST_CATEGORY_OPTIONS = [
  { value: "topic_wise", label: "Topic-Wise Test (10 Qs)", defaultKind: "topic_test" },
  { value: "unit_wise", label: "Unit-Wise Test (20 Qs)", defaultKind: "practice" },
  { value: "subject_wise", label: "Subject-Wise Test (30 Qs)", defaultKind: "mock" },
  { value: "internal_assessment", label: "Internal Assessment Test", defaultKind: "mock" },
  { value: "semester_model", label: "Semester Model Exam (50 Qs)", defaultKind: "mock" },
  { value: "numerical_challenge", label: "Numerical Challenge", defaultKind: "practice" },
  { value: "programming_coding", label: "Programming & Coding Assessment", defaultKind: "practice" },
  { value: "arrear_prep", label: "Arrear Preparation", defaultKind: "mock" },
  { value: "grand_mock", label: "Grand Mock Examination (100 Qs)", defaultKind: "mock" },
  { value: "previous_year", label: "Previous Year Question Practice", defaultKind: "practice" },
  { value: "placement_prep", label: "Placement Preparation", defaultKind: "placement_test" },
  { value: "free_sample", label: "Free Branch Sample Test", defaultKind: "practice" },
  { value: "school_practice", label: "School Practice", defaultKind: "practice" },
  { value: "school_mock", label: "School Mock Exam", defaultKind: "mock" },
] as const;

export function ExaminationsAdminClient({
  regulations,
  branches,
  subjects,
  units,
  topics,
  exams,
  questions,
}: {
  regulations: RegulationOption[];
  branches: BranchOption[];
  subjects: SubjectChoice[];
  units: UnitChoice[];
  topics: TopicChoice[];
  exams: ExamRow[];
  questions: QuestionChoice[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState<"school" | "college">("college");
  const [testCategory, setTestCategory] = useState<string>("unit_wise");
  const [examKind, setExamKind] = useState<
    "practice" | "topic_test" | "mock" | "daily_quiz" | "placement_test"
  >("practice");
  const [regulationId, setRegulationId] = useState<string>("");
  const [branchId, setBranchId] = useState<string>("");
  const [semesterNumber, setSemesterNumber] = useState<string>("");
  const [subjectId, setSubjectId] = useState<string>("");
  const [unitId, setUnitId] = useState<string>("");
  const [topicId, setTopicId] = useState<string>("");
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [totalQuestions, setTotalQuestions] = useState(20);
  const [marksPerQuestion, setMarksPerQuestion] = useState(1);
  const [negativeMarks, setNegativeMarks] = useState(0);
  const [accessTier, setAccessTier] = useState<"free" | "premium" | "placement_pack">("premium");
  const [isFreeBranchSample, setIsFreeBranchSample] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [qSearch, setQSearch] = useState("");
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const regMap = useMemo(() => new Map(regulations.map((r) => [r.id, r.code])), [regulations]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.code])), [branches]);

  const modeSubjects = useMemo(() => {
    return subjects.filter((s) => {
      if (s.mode !== mode) return false;
      if (mode === "college") {
        if (regulationId && s.regulation_id !== regulationId) return false;
        if (branchId && s.branch_id !== branchId) return false;
        if (semesterNumber && s.semester_number !== Number(semesterNumber)) return false;
      }
      return true;
    });
  }, [subjects, mode, regulationId, branchId, semesterNumber]);

  const subjectUnits = useMemo(
    () => units.filter((u) => u.subject_id === subjectId),
    [units, subjectId]
  );
  const unitTopics = useMemo(
    () => topics.filter((t) => (unitId ? t.unit_id === unitId : t.subject_id === subjectId)),
    [topics, subjectId, unitId]
  );

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (q.mode !== mode) return false;
      if (subjectId && q.subject_id !== subjectId) return false;
      if (unitId && q.unit_id !== unitId) return false;
      if (topicId && q.topic_id !== topicId) return false;
      if (qSearch.trim()) {
        const hay = `${q.prompt} ${q.subject_name}`.toLowerCase();
        if (!hay.includes(qSearch.toLowerCase())) return false;
      }
      return true;
    });
  }, [questions, mode, subjectId, unitId, topicId, qSearch]);

  function toggleQuestion(id: string) {
    setSelectedQIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleCategoryChange(cat: string) {
    setTestCategory(cat);
    const meta = TEST_CATEGORY_OPTIONS.find((o) => o.value === cat);
    if (meta) {
      setExamKind(meta.defaultKind);
    }
    if (cat === "free_sample") {
      setAccessTier("free");
      setIsFreeBranchSample(true);
      setTotalQuestions(10);
      setDurationMinutes(15);
    } else if (cat === "placement_prep") {
      setAccessTier("placement_pack");
      setIsFreeBranchSample(false);
    } else if (cat === "unit_wise") {
      setTotalQuestions(20);
      setDurationMinutes(25);
      setIsFreeBranchSample(false);
    } else if (cat === "subject_wise") {
      setTotalQuestions(30);
      setDurationMinutes(40);
      setIsFreeBranchSample(false);
    } else if (cat === "semester_model") {
      setTotalQuestions(50);
      setDurationMinutes(60);
      setIsFreeBranchSample(false);
    } else if (cat === "grand_mock") {
      setTotalQuestions(100);
      setDurationMinutes(120);
      setIsFreeBranchSample(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (selectedQIds.length === 0) {
      toast.error("Select at least one question for this examination");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/examinations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          mode,
          examKind,
          testCategory,
          regulationId: mode === "college" ? regulationId || null : null,
          branchId: mode === "college" ? branchId || null : null,
          semesterNumber: mode === "college" && semesterNumber ? Number(semesterNumber) : null,
          subjectId: subjectId || null,
          unitId: mode === "college" ? unitId || null : null,
          topicId: mode === "college" ? topicId || null : null,
          durationMinutes,
          totalQuestions: Math.min(totalQuestions, selectedQIds.length),
          marksPerQuestion,
          negativeMarksPerWrong: negativeMarks,
          randomizeQuestions: true,
          randomizeOptions: true,
          accessTier,
          isFreeBranchSample,
          isPublished,
          questionIds: selectedQIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not create examination");
        return;
      }
      toast.success("Examination created!");
      setTitle("");
      setDescription("");
      setSelectedQIds([]);
      router.refresh();
    } catch {
      toast.error("Network error creating examination");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(exam: ExamRow) {
    try {
      const res = await fetch(`/api/admin/examinations/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !exam.is_published }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update publish status");
        return;
      }
      toast.success(exam.is_published ? "Examination unpublished" : "Examination published");
      router.refresh();
    } catch {
      toast.error("Network error");
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-[#2563EB]" /> Create Examination
          </CardTitle>
          <CardDescription>
            Configure academic scope, test category, timing, marks, negative marking, access tier,
            and question pool.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Examination Title *</Label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CS3301 Unit 1 Trees & Graphs Test"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Test Category *</Label>
                <select
                  value={testCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  {TEST_CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Syllabus units covered, internal assessment pattern, or instructions..."
              />
            </div>

            {/* Academic Filters */}
            <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3 lg:grid-cols-6">
              <div className="space-y-1.5">
                <Label>Mode</Label>
                <select
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value as "school" | "college");
                    setSubjectId("");
                    setUnitId("");
                    setTopicId("");
                    setSelectedQIds([]);
                  }}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="college">College</option>
                  <option value="school">School</option>
                </select>
              </div>

              {mode === "college" && (
                <>
                  <div className="space-y-1.5">
                    <Label>Regulation</Label>
                    <select
                      value={regulationId}
                      onChange={(e) => {
                        setRegulationId(e.target.value);
                        setSubjectId("");
                      }}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="">All / General</option>
                      {regulations.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Branch</Label>
                    <select
                      value={branchId}
                      onChange={(e) => {
                        setBranchId(e.target.value);
                        setSubjectId("");
                      }}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="">All / General</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Semester</Label>
                    <select
                      value={semesterNumber}
                      onChange={(e) => {
                        setSemesterNumber(e.target.value);
                        setSubjectId("");
                      }}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="">All</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                        <option key={sem} value={String(sem)}>
                          Sem {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Subject</Label>
                <select
                  value={subjectId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSubjectId(nextId);
                    setUnitId("");
                    setTopicId("");
                    const s = subjects.find((x) => x.id === nextId);
                    if (s?.regulation_id) setRegulationId(s.regulation_id);
                    if (s?.branch_id) setBranchId(s.branch_id);
                    if (s?.semester_number) setSemesterNumber(String(s.semester_number));
                  }}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="">Multi-Subject / All</option>
                  {modeSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subject_code ? `${s.subject_code} – ` : ""}
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {mode === "college" && subjectUnits.length > 0 && (
                <div className="space-y-1.5 sm:col-span-3">
                  <Label>Unit (Optional)</Label>
                  <select
                    value={unitId}
                    onChange={(e) => {
                      setUnitId(e.target.value);
                      setTopicId("");
                    }}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">All Units</option>
                    {subjectUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {u.unit_number}: {u.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {mode === "college" && unitTopics.length > 0 && (
                <div className="space-y-1.5 sm:col-span-3">
                  <Label>Topic (Optional)</Label>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">All Topics</option>
                    {unitTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Scoring, Duration & Access Tier */}
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="space-y-1.5">
                <Label>Exam Kind</Label>
                <select
                  value={examKind}
                  onChange={(e) =>
                    setExamKind(
                      e.target.value as
                        | "practice"
                        | "topic_test"
                        | "mock"
                        | "daily_quiz"
                        | "placement_test"
                    )
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="mock">Mock Exam</option>
                  <option value="practice">Practice</option>
                  <option value="topic_test">Topic Test</option>
                  <option value="daily_quiz">Daily Quiz</option>
                  <option value="placement_test">Placement Test</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Question Count</Label>
                <Input
                  type="number"
                  min={1}
                  max={300}
                  value={totalQuestions}
                  onChange={(e) => setTotalQuestions(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (min)</Label>
                <Input
                  type="number"
                  min={1}
                  max={300}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Marks / Q</Label>
                <Input
                  type="number"
                  min={0.5}
                  step="0.5"
                  value={marksPerQuestion}
                  onChange={(e) => setMarksPerQuestion(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Negative / Wrong</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.25"
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Access Tier</Label>
                <select
                  value={accessTier}
                  onChange={(e) =>
                    setAccessTier(e.target.value as "free" | "premium" | "placement_pack")
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="free">Free Plan</option>
                  <option value="premium">Premium (Monthly/Qtr/Annual)</option>
                  <option value="placement_pack">Placement Pack</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                Publish immediately to students
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={isFreeBranchSample}
                  onChange={(e) => setIsFreeBranchSample(e.target.checked)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                Free Branch Sample Test (strict branch isolation)
              </label>
            </div>

            {/* Question Pool Selector */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>
                  Select Questions ({selectedQIds.length} selected • {filteredQuestions.length}{" "}
                  matching)
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    placeholder="Filter questions..."
                    className="h-8 w-44 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setSelectedQIds(
                        filteredQuestions.slice(0, totalQuestions).map((q) => q.id)
                      )
                    }
                  >
                    <CheckSquare className="h-3.5 w-3.5" /> Auto-Pick {totalQuestions}
                  </Button>
                  {selectedQIds.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedQIds([])}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
              <div className="max-h-60 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-3">
                {filteredQuestions.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    No published questions match this filter yet.
                  </p>
                ) : (
                  filteredQuestions.map((q) => (
                    <label
                      key={q.id}
                      className="flex cursor-pointer items-start gap-2.5 rounded-lg p-2 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedQIds.includes(q.id)}
                        onChange={() => toggleQuestion(q.id)}
                        className="mt-1 h-4 w-4 accent-[#2563EB]"
                      />
                      <div className="text-xs">
                        <span className="font-semibold text-[#2563EB]">[{q.subject_name}] </span>
                        <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-600">
                          {q.difficulty}
                        </span>
                        <span className="text-slate-800">{q.prompt}</span>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? "Creating Examination..." : "Create Examination"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Published &amp; Draft Examinations ({exams.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {exams.map((ex) => (
            <div
              key={ex.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">{ex.title}</p>
                  <Badge className="capitalize">{ex.mode}</Badge>
                  {ex.test_category && (
                    <Badge variant="outline" className="capitalize">
                      {ex.test_category.replace(/_/g, " ")}
                    </Badge>
                  )}
                  {ex.regulation_id && (
                    <Badge variant="outline">{regMap.get(ex.regulation_id) || "Reg"}</Badge>
                  )}
                  {ex.branch_id && (
                    <Badge variant="outline">{branchMap.get(ex.branch_id) || "Branch"}</Badge>
                  )}
                  <Badge variant={ex.is_published ? "success" : "secondary"}>
                    {ex.is_published ? "Published" : "Draft"}
                  </Badge>
                  <Badge variant="outline">{ex.access_tier}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {ex.total_questions} Qs • {ex.duration_minutes} mins • +{ex.marks_per_question} /
                  -{ex.negative_marks_per_wrong}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => void togglePublish(ex)}>
                {ex.is_published ? "Unpublish" : "Publish"}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
