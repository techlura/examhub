"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { readSheet } from "read-excel-file/browser";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  FileUp,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  autoDetectColumnMapping,
  IMPORT_TARGET_FIELDS,
  parseCsvMatrix,
  parseQuestionMatrix,
} from "@/lib/csv/questions";

interface RegulationOption {
  id: string;
  code: string;
  name: string;
}

interface BranchOption {
  id: string;
  code: string;
  name: string;
  degree: string;
}

interface SubjectOption {
  id: string;
  slug: string;
  name: string;
  subject_code: string | null;
  mode: "school" | "college";
  college_domain: string | null;
  regulation_id: string | null;
  branch_id: string | null;
  semester_number: number | null;
  verification_status: string | null;
}

interface UnitOption {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
}

interface TopicOption {
  id: string;
  unit_id: string;
  subject_id: string;
  slug: string;
  title: string;
}

interface ChapterOption {
  id: string;
  subject_id: string;
  title: string;
}

interface SyllabusDocOption {
  id: string;
  title: string;
  regulation_id: string;
  branch_id: string;
  verification_status: string;
}

interface QuestionItem {
  id: string;
  subject_id: string;
  subject_name: string;
  subject_code: string | null;
  regulation_id: string | null;
  regulation_code: string | null;
  branch_id: string | null;
  branch_code: string | null;
  semester_number: number | null;
  chapter_id: string | null;
  unit_id: string | null;
  unit_label: string | null;
  topic_id: string | null;
  topic_title: string | null;
  mode: "school" | "college";
  board: "CBSE" | "TN_STATE_BOARD" | "ALL" | null;
  class_level: number | null;
  college_domain: "aptitude" | "programming" | "placement" | null;
  question_type: "mcq_single" | "numerical" | "programming" | "short_answer" | "descriptive";
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  explanation: string;
  answer_text: string | null;
  solution_steps: string | null;
  marks: number;
  negative_marks: number;
  source_type: "original" | "ai_generated" | "previous_year";
  exam_year: number | null;
  exam_session: string | null;
  source_reference: string | null;
  source_document_id: string | null;
  verification_status: "verified" | "approved" | "pending_verification" | "pending_review" | "rejected";
  is_published: boolean;
  options: Array<{
    id: string;
    option_label: string;
    option_text: string;
    is_correct: boolean;
  }>;
}

interface QuestionsAdminClientProps {
  regulations: RegulationOption[];
  branches: BranchOption[];
  subjects: SubjectOption[];
  units: UnitOption[];
  topics: TopicOption[];
  chapters: ChapterOption[];
  syllabusDocs: SyllabusDocOption[];
  questions: QuestionItem[];
  initialSubjectId?: string;
}

const SAMPLE_CSV = `regulation_code,branch_code,semester_number,subject_code,unit_number,mode,difficulty,prompt,option_a,option_b,option_c,option_d,correct_option,explanation,marks,negative_marks,source_type,verification_status
R2021,CSE,3,CS3301,1,college,medium,"What is the worst-case time complexity of inserting at the head of a singly linked list?",O(1),O(log n),O(n),O(n log n),A,"Updating the head pointer requires constant time O(1).",1,0,original,verified
R2021,CSE,4,CS3492,2,college,easy,"Which SQL clause is used to filter grouped aggregate results?",WHERE,HAVING,ORDER BY,DISTINCT,B,"HAVING filters groups created by GROUP BY, whereas WHERE filters individual rows.",1,0,original,verified`;

const TEST_CATEGORY_CHOICES = [
  { value: "topic_wise", label: "Topic-Wise Practice" },
  { value: "unit_wise", label: "Unit-Wise Assessment" },
  { value: "subject_wise", label: "Subject-Wise Test" },
  { value: "internal_assessment", label: "Internal Assessment" },
  { value: "semester_model", label: "Semester Model Examination" },
  { value: "numerical_challenge", label: "Numerical Challenge" },
  { value: "programming_coding", label: "Programming / Coding" },
  { value: "arrear_prep", label: "Arrear Preparation" },
  { value: "grand_mock", label: "Grand Mock Examination" },
  { value: "previous_year", label: "Previous Year Question (PYQ)" },
  { value: "placement_prep", label: "Placement Preparation" },
] as const;

export function QuestionsAdminClient({
  regulations,
  branches,
  subjects,
  units,
  topics,
  chapters,
  syllabusDocs,
  questions,
  initialSubjectId,
}: QuestionsAdminClientProps) {
  const router = useRouter();
  const initialSubject = initialSubjectId
    ? subjects.find((s) => s.id === initialSubjectId)
    : subjects.find((s) => s.mode === "college" && s.branch_id) || subjects[0];

  const [editingId, setEditingId] = useState<string | null>(null);
  const [mode, setMode] = useState<"school" | "college">(initialSubject?.mode || "college");

  const [regulationId, setRegulationId] = useState<string>(initialSubject?.regulation_id || "");
  const [branchId, setBranchId] = useState<string>(initialSubject?.branch_id || "");
  const [semesterNumber, setSemesterNumber] = useState<string>(
    initialSubject?.semester_number ? String(initialSubject.semester_number) : ""
  );
  const [subjectId, setSubjectId] = useState<string>(initialSubject?.id || "");
  const [unitId, setUnitId] = useState<string>("");
  const [topicId, setTopicId] = useState<string>("");
  const [chapterId, setChapterId] = useState<string>("");

  const [board, setBoard] = useState<"CBSE" | "TN_STATE_BOARD" | "ALL">("ALL");
  const [classLevel, setClassLevel] = useState<number>(10);
  const [testCategory, setTestCategory] = useState<string>("topic_wise");
  const [collegeDomain, setCollegeDomain] = useState<"aptitude" | "programming" | "placement">(
    (initialSubject?.college_domain as "aptitude" | "programming" | "placement") || "programming"
  );
  const [questionType, setQuestionType] = useState<
    "mcq_single" | "numerical" | "programming" | "short_answer" | "descriptive"
  >("mcq_single");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [prompt, setPrompt] = useState("");
  const [explanation, setExplanation] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [solutionSteps, setSolutionSteps] = useState("");
  const [marks, setMarks] = useState(1);
  const [negativeMarks, setNegativeMarks] = useState(0);
  const [sourceType, setSourceType] = useState<"original" | "ai_generated" | "previous_year">("original");
  const [examYear, setExamYear] = useState<string>("");
  const [examSession, setExamSession] = useState<string>("");
  const [sourceReference, setSourceReference] = useState<string>("");
  const [sourceDocumentId, setSourceDocumentId] = useState<string>("");
  const [verificationStatus, setVerificationStatus] = useState<"verified" | "pending_verification">(
    initialSubject?.verification_status === "verified" ? "verified" : "pending_verification"
  );
  const [isPublished, setIsPublished] = useState(true);
  const [options, setOptions] = useState([
    { optionLabel: "A", optionText: "", isCorrect: true },
    { optionLabel: "B", optionText: "", isCorrect: false },
    { optionLabel: "C", optionText: "", isCorrect: false },
    { optionLabel: "D", optionText: "", isCorrect: false },
  ]);
  const [saving, setSaving] = useState(false);

  // Import states (CSV + Excel .xlsx)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState("");
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawMatrixRows, setRawMatrixRows] = useState<Array<Array<unknown>>>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [importDefaultSubjectId, setImportDefaultSubjectId] = useState<string>("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    format: string;
    insertedCount: number;
    duplicateSkipped: number;
    failedCount: number;
    errors: string[];
  } | null>(null);

  // Bank Filters
  const [filterSearch, setFilterSearch] = useState("");
  const [filterRegId, setFilterRegId] = useState("");
  const [filterBranchId, setFilterBranchId] = useState("");
  const [filterVerification, setFilterVerification] = useState("");

  const filteredSubjects = useMemo(() => {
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

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === subjectId) || null,
    [subjects, subjectId]
  );

  const subjectIsUnverified = Boolean(
    selectedSubject?.branch_id && selectedSubject.verification_status !== "verified"
  );

  const subjectUnits = useMemo(
    () => units.filter((u) => u.subject_id === subjectId),
    [units, subjectId]
  );
  const unitTopics = useMemo(
    () => topics.filter((t) => (unitId ? t.unit_id === unitId : t.subject_id === subjectId)),
    [topics, subjectId, unitId]
  );
  const subjectChapters = useMemo(
    () => chapters.filter((c) => c.subject_id === subjectId),
    [chapters, subjectId]
  );

  const importPreview = useMemo(() => {
    if (rawHeaders.length > 0 && rawMatrixRows.length > 0) {
      return parseQuestionMatrix(rawHeaders, rawMatrixRows, columnMapping, {
        allowContextSubjectFallback: Boolean(importDefaultSubjectId),
      });
    }
    if (csvText.trim()) {
      const { headers, rows } = parseCsvMatrix(csvText);
      if (headers.length === 0) return null;
      return parseQuestionMatrix(
        headers,
        rows,
        Object.keys(columnMapping).length > 0 ? columnMapping : undefined,
        { allowContextSubjectFallback: Boolean(importDefaultSubjectId) }
      );
    }
    return null;
  }, [rawHeaders, rawMatrixRows, csvText, columnMapping, importDefaultSubjectId]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (filterRegId && q.regulation_id !== filterRegId) return false;
      if (filterBranchId && q.branch_id !== filterBranchId) return false;
      if (filterVerification && q.verification_status !== filterVerification) return false;
      if (filterSearch.trim()) {
        const needle = filterSearch.toLowerCase();
        const hay = `${q.prompt} ${q.subject_name} ${q.subject_code || ""} ${q.unit_label || ""} ${q.topic_title || ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [questions, filterRegId, filterBranchId, filterVerification, filterSearch]);

  function handleSubjectSelect(nextId: string) {
    setSubjectId(nextId);
    setUnitId("");
    setTopicId("");
    setChapterId("");
    const match = subjects.find((s) => s.id === nextId);
    if (match) {
      if (match.regulation_id) setRegulationId(match.regulation_id);
      if (match.branch_id) setBranchId(match.branch_id);
      if (match.semester_number) setSemesterNumber(String(match.semester_number));
      setVerificationStatus(
        match.branch_id && match.verification_status !== "verified"
          ? "pending_verification"
          : "verified"
      );
    }
  }

  function handleTestCategoryChange(nextCat: string) {
    setTestCategory(nextCat);
    if (nextCat === "previous_year") {
      setSourceType("previous_year");
    } else if (nextCat === "placement_prep") {
      setCollegeDomain("placement");
    } else if (nextCat === "programming_coding" || nextCat === "numerical_challenge") {
      setCollegeDomain("programming");
    }
  }

  function addOptionField() {
    if (options.length >= 6) return;
    const label = String.fromCharCode(65 + options.length);
    setOptions((prev) => [...prev, { optionLabel: label, optionText: "", isCorrect: false }]);
  }

  function removeOptionField(idx: number) {
    if (options.length <= 4) return;
    setOptions((prev) => {
      const next = prev.filter((_, i) => i !== idx).map((o, i) => ({
        ...o,
        optionLabel: String.fromCharCode(65 + i),
      }));
      if (!next.some((o) => o.isCorrect) && next[0]) {
        next[0].isCorrect = true;
      }
      return next;
    });
  }

  function resetForm() {
    setEditingId(null);
    setQuestionType("mcq_single");
    setPrompt("");
    setExplanation("");
    setAnswerText("");
    setSolutionSteps("");
    setMarks(1);
    setNegativeMarks(0);
    setSourceType("original");
    setExamYear("");
    setExamSession("");
    setSourceReference("");
    setSourceDocumentId("");
    setOptions([
      { optionLabel: "A", optionText: "", isCorrect: true },
      { optionLabel: "B", optionText: "", isCorrect: false },
      { optionLabel: "C", optionText: "", isCorrect: false },
      { optionLabel: "D", optionText: "", isCorrect: false },
    ]);
  }

  function startEdit(q: QuestionItem) {
    setEditingId(q.id);
    setMode(q.mode);
    setRegulationId(q.regulation_id || "");
    setBranchId(q.branch_id || "");
    setSemesterNumber(q.semester_number ? String(q.semester_number) : "");
    setSubjectId(q.subject_id);
    setUnitId(q.unit_id || "");
    setTopicId(q.topic_id || "");
    setChapterId(q.chapter_id || "");
    setBoard(q.board || "ALL");
    setClassLevel(q.class_level || 10);
    setCollegeDomain(q.college_domain || "programming");
    setQuestionType(q.question_type || "mcq_single");
    setDifficulty(q.difficulty);
    setPrompt(q.prompt);
    setExplanation(q.explanation);
    setAnswerText(q.answer_text || "");
    setSolutionSteps(q.solution_steps || "");
    setMarks(Number(q.marks));
    setNegativeMarks(Number(q.negative_marks || 0));
    setSourceType(q.source_type || "original");
    setExamYear(q.exam_year ? String(q.exam_year) : "");
    setExamSession(q.exam_session || "");
    setSourceReference(q.source_reference || "");
    setSourceDocumentId(q.source_document_id || "");
    setVerificationStatus(
      q.verification_status === "verified" || q.verification_status === "approved"
        ? "verified"
        : "pending_verification"
    );
    setIsPublished(q.is_published);
    setOptions(
      q.options.length >= 4
        ? q.options.map((o, idx) => ({
            optionLabel: o.option_label || String.fromCharCode(65 + idx),
            optionText: o.option_text,
            isCorrect: o.is_correct,
          }))
        : [
            { optionLabel: "A", optionText: q.options[0]?.option_text || "", isCorrect: q.options[0]?.is_correct ?? true },
            { optionLabel: "B", optionText: q.options[1]?.option_text || "", isCorrect: q.options[1]?.is_correct ?? false },
            { optionLabel: "C", optionText: q.options[2]?.option_text || "", isCorrect: q.options[2]?.is_correct ?? false },
            { optionLabel: "D", optionText: q.options[3]?.option_text || "", isCorrect: q.options[3]?.is_correct ?? false },
          ]
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectId) {
      toast.error("Please select a subject");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        subjectId,
        chapterId: chapterId || null,
        unitId: mode === "college" ? unitId || null : null,
        topicId: mode === "college" ? topicId || null : null,
        mode,
        board: mode === "school" ? board : null,
        classLevel: mode === "school" ? classLevel : null,
        collegeDomain: mode === "college" ? collegeDomain : null,
        questionType,
        difficulty,
        prompt,
        explanation,
        answerText: questionType === "mcq_single" ? null : answerText || null,
        solutionSteps: solutionSteps || null,
        marks,
        negativeMarks,
        sourceType,
        examYear: sourceType === "previous_year" && examYear ? Number(examYear) : null,
        examSession: sourceType === "previous_year" && examSession ? examSession : null,
        sourceReference: sourceType === "previous_year" && sourceReference ? sourceReference : null,
        sourceDocumentId: sourceType === "previous_year" && sourceDocumentId ? sourceDocumentId : null,
        verificationStatus: subjectIsUnverified ? "pending_verification" : verificationStatus,
        isPublished,
        options: questionType === "mcq_single" ? options : [],
      };

      const url = editingId ? `/api/admin/questions/${editingId}` : "/api/admin/questions";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save question");
        return;
      }
      toast.success(editingId ? "Question updated!" : "Question created!");
      resetForm();
      router.refresh();
    } catch {
      toast.error("Network error saving question");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this question permanently?")) return;
    try {
      const res = await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Could not delete question");
        return;
      }
      toast.success("Question deleted");
      router.refresh();
    } catch {
      toast.error("Network error deleting question");
    }
  }

  async function handleImportFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportResult(null);
    setUploadedFile(file);
    const name = file.name.toLowerCase();

    try {
      if (name.endsWith(".xlsx")) {
        setCsvText("");
        const sheetRows = await readSheet(file);
        if (!sheetRows || sheetRows.length < 2) {
          toast.error("Excel file must contain a header row and at least one data row.");
          return;
        }
        const headers = sheetRows[0].map((c) => String(c ?? "").trim());
        const rows = sheetRows.slice(1);
        setRawHeaders(headers);
        setRawMatrixRows(rows);
        setColumnMapping(autoDetectColumnMapping(headers));
      } else {
        const text = await file.text();
        setCsvText(text);
        const { headers, rows } = parseCsvMatrix(text);
        setRawHeaders(headers);
        setRawMatrixRows(rows);
        setColumnMapping(autoDetectColumnMapping(headers));
      }
    } catch {
      toast.error("Could not read file. Verify it is a valid .csv or .xlsx workbook.");
    }
  }

  function handleCsvTextareaChange(val: string) {
    setUploadedFile(null);
    setCsvText(val);
    const { headers, rows } = parseCsvMatrix(val);
    setRawHeaders(headers);
    setRawMatrixRows(rows);
    if (headers.length > 0) {
      setColumnMapping(autoDetectColumnMapping(headers));
    } else {
      setColumnMapping({});
    }
    setImportResult(null);
  }

  async function handleExecuteImport() {
    if (!uploadedFile && !csvText.trim()) {
      toast.error("Upload a .xlsx / .csv file or paste CSV rows first.");
      return;
    }
    setImporting(true);
    setImportResult(null);
    try {
      let res: Response;
      if (uploadedFile) {
        const fd = new FormData();
        fd.append("file", uploadedFile);
        fd.append("columnMapping", JSON.stringify(columnMapping));
        if (importDefaultSubjectId) fd.append("defaultSubjectId", importDefaultSubjectId);
        res = await fetch("/api/admin/questions/import", {
          method: "POST",
          body: fd,
        });
      } else {
        res = await fetch("/api/admin/questions/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            csvText,
            columnMapping,
            defaultSubjectId: importDefaultSubjectId || null,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Import failed");
        if (data.errors) {
          setImportResult({
            format: uploadedFile?.name.endsWith(".xlsx") ? "xlsx" : "csv",
            insertedCount: 0,
            duplicateSkipped: 0,
            failedCount: data.errors.length,
            errors: data.errors,
          });
        }
        return;
      }

      setImportResult({
        format: data.format || "csv",
        insertedCount: data.insertedCount ?? 0,
        duplicateSkipped: data.duplicateSkipped ?? 0,
        failedCount: data.failedCount ?? 0,
        errors: data.errors ?? [],
      });
      toast.success(
        `Imported ${data.insertedCount} question(s) (${data.duplicateSkipped ?? 0} duplicate skipped).`
      );
      router.refresh();
    } catch {
      toast.error("Network error during bulk import");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create / Edit Question Form */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-[#2563EB]" />
              {editingId ? "Edit Question" : "Author Academic / Practice MCQ"}
            </CardTitle>
            <CardDescription>
              Map every question to Regulation, Branch, Semester, Subject, Unit, Topic, Difficulty,
              and official verification status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveQuestion} className="space-y-4">
              {/* Mode & Academic Cascade */}
              <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Mode</Label>
                  <select
                    value={mode}
                    onChange={(e) => {
                      const next = e.target.value as "school" | "college";
                      setMode(next);
                      const first = subjects.find((s) => s.mode === next);
                      setSubjectId(first?.id || "");
                      setUnitId("");
                      setTopicId("");
                      setChapterId("");
                    }}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="college">College / Anna University</option>
                    <option value="school">School Mode (6–12)</option>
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
                          setUnitId("");
                          setTopicId("");
                        }}
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        <option value="">All Regulations / General</option>
                        {regulations.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.code} — {r.name}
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
                          setUnitId("");
                          setTopicId("");
                        }}
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        <option value="">All / Placement General</option>
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.code} — {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Semester (1–8)</Label>
                      <select
                        value={semesterNumber}
                        onChange={(e) => {
                          setSemesterNumber(e.target.value);
                          setSubjectId("");
                          setUnitId("");
                          setTopicId("");
                        }}
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        <option value="">All Semesters</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                          <option key={sem} value={String(sem)}>
                            Semester {sem}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Subject *</Label>
                  <select
                    value={subjectId}
                    onChange={(e) => handleSubjectSelect(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Select subject...</option>
                    {filteredSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subject_code ? `${s.subject_code} – ` : ""}
                        {s.name}
                        {s.semester_number ? ` (Sem ${s.semester_number})` : ""}
                        {s.branch_id && s.verification_status !== "verified"
                          ? " [Pending Syllabus]"
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {mode === "college" ? (
                  <>
                    <div className="space-y-1.5">
                      <Label>Unit (Filtered by Subject)</Label>
                      <select
                        value={unitId}
                        onChange={(e) => {
                          setUnitId(e.target.value);
                          setTopicId("");
                        }}
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        <option value="">All Units / General</option>
                        {subjectUnits.map((u) => (
                          <option key={u.id} value={u.id}>
                            Unit {u.unit_number}: {u.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Topic (Filtered by Unit)</Label>
                      <select
                        value={topicId}
                        onChange={(e) => setTopicId(e.target.value)}
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        <option value="">All Topics / General</option>
                        {unitTopics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <Label>Chapter</Label>
                      <select
                        value={chapterId}
                        onChange={(e) => setChapterId(e.target.value)}
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        <option value="">General</option>
                        {subjectChapters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Board</Label>
                      <select
                        value={board}
                        onChange={(e) =>
                          setBoard(e.target.value as "CBSE" | "TN_STATE_BOARD" | "ALL")
                        }
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        <option value="ALL">All Boards</option>
                        <option value="CBSE">CBSE</option>
                        <option value="TN_STATE_BOARD">TN State Board</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Class</Label>
                      <select
                        value={classLevel}
                        onChange={(e) => setClassLevel(Number(e.target.value))}
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        {[6, 7, 8, 9, 10, 11, 12].map((c) => (
                          <option key={c} value={c}>
                            Class {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>

              {subjectIsUnverified && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                  <span>
                    Selected subject is currently marked{" "}
                    <strong>{selectedSubject?.verification_status}</strong>. Questions created under
                    it remain <strong>pending_verification</strong> until an official syllabus PDF is
                    verified.
                  </span>
                </div>
              )}

              {/* Question Metadata */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {mode === "college" && (
                  <div className="space-y-1.5">
                    <Label>Test Category Track</Label>
                    <select
                      value={testCategory}
                      onChange={(e) => handleTestCategoryChange(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      {TEST_CATEGORY_CHOICES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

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
                    <option value="mcq_single">Single-Choice MCQ</option>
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
                    onChange={(e) =>
                      setDifficulty(e.target.value as "easy" | "medium" | "hard")
                    }
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Source Type</Label>
                  <select
                    value={sourceType}
                    disabled={sourceType === "ai_generated"}
                    onChange={(e) =>
                      setSourceType(e.target.value as "original" | "previous_year")
                    }
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
                  >
                    {sourceType === "ai_generated" ? (
                      <option value="ai_generated">AI Generated (Locked)</option>
                    ) : (
                      <>
                        <option value="original">Original / Official Practice</option>
                        <option value="previous_year">Verified Previous Year (PYQ)</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {sourceType === "previous_year" && (
                <div className="grid gap-3 rounded-xl border border-blue-200 bg-[#EFF6FF]/60 p-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Exam Year</Label>
                    <Input
                      type="number"
                      min={1990}
                      max={2100}
                      value={examYear}
                      onChange={(e) => setExamYear(e.target.value)}
                      placeholder="e.g., 2024"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Exam Session</Label>
                    <Input
                      value={examSession}
                      onChange={(e) => setExamSession(e.target.value)}
                      placeholder="e.g., Nov/Dec 2024"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Official Question Paper / Source Reference</Label>
                    <Input
                      value={sourceReference}
                      onChange={(e) => setSourceReference(e.target.value)}
                      placeholder="e.g., AU QP Code 50214 / COE Archive"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Source PDF Document (Optional)</Label>
                    <select
                      value={sourceDocumentId}
                      onChange={(e) => setSourceDocumentId(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="">None / Text Reference Only</option>
                      {syllabusDocs.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} ({d.verification_status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Question Text *</Label>
                <Textarea
                  required
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Enter clear, syllabus-accurate question statement..."
                />
              </div>

              {questionType === "mcq_single" ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Answer Options (Select the correct radio option)</Label>
                    {options.length < 6 && (
                      <Button type="button" size="sm" variant="outline" onClick={addOptionField}>
                        <Plus className="h-3.5 w-3.5" /> Add Option
                      </Button>
                    )}
                  </div>
                  {options.map((opt, idx) => (
                    <div key={opt.optionLabel} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={opt.isCorrect}
                        onChange={() =>
                          setOptions((prev) =>
                            prev.map((o, i) => ({ ...o, isCorrect: i === idx }))
                          )
                        }
                        className="h-4 w-4 accent-[#2563EB]"
                      />
                      <span className="w-6 text-xs font-bold">{opt.optionLabel}.</span>
                      <Input
                        required
                        value={opt.optionText}
                        onChange={(e) =>
                          setOptions((prev) =>
                            prev.map((o, i) =>
                              i === idx ? { ...o, optionText: e.target.value } : o
                            )
                          )
                        }
                        placeholder={`Option ${opt.optionLabel}`}
                      />
                      {options.length > 4 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => removeOptionField(idx)}
                          aria-label={`Remove option ${opt.optionLabel}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Expected Model Answer *</Label>
                    <Textarea
                      required
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      placeholder="Final numeric value, code snippet, or expected answer..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Solution Steps (Optional)</Label>
                    <Textarea
                      value={solutionSteps}
                      onChange={(e) => setSolutionSteps(e.target.value)}
                      placeholder="Step-by-step derivation or marking rubric..."
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Detailed Explanation *</Label>
                <Textarea
                  required
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Step-by-step concept or calculation explanation..."
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Marks</Label>
                  <Input
                    type="number"
                    min={0.5}
                    max={20}
                    step="0.5"
                    value={marks}
                    onChange={(e) => setMarks(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Negative Marks</Label>
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    step="0.25"
                    value={negativeMarks}
                    onChange={(e) => setNegativeMarks(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Verification Status</Label>
                  <select
                    value={subjectIsUnverified ? "pending_verification" : verificationStatus}
                    disabled={subjectIsUnverified}
                    onChange={(e) =>
                      setVerificationStatus(e.target.value as "verified" | "pending_verification")
                    }
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100"
                  >
                    <option value="verified">Verified</option>
                    <option value="pending_verification">Pending Verification</option>
                  </select>
                </div>
                <div className="flex items-end gap-2 pb-2">
                  <input
                    id="q-pub-chk"
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#2563EB]"
                  />
                  <Label htmlFor="q-pub-chk">Published</Label>
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Question" : "Save Question"}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel Edit
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Bulk CSV & Excel (.xlsx) Import */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#2563EB]" />
              Bulk CSV &amp; Excel (.xlsx) Import
            </CardTitle>
            <CardDescription>
              Upload `.xlsx` workbooks or `.csv` files, verify column mapping, preview rows, and
              validate academic references &amp; duplicates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Input
                type="file"
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleImportFileSelect}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCsvTextareaChange(SAMPLE_CSV)}
              >
                Load Academic CSV Template
              </Button>
            </div>

            {uploadedFile && (
              <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-[#EFF6FF] px-3 py-2 text-xs text-[#172033]">
                <span className="truncate font-semibold">
                  Selected file: {uploadedFile.name} ({rawMatrixRows.length} data row(s))
                </span>
                <button
                  type="button"
                  className="text-[#2563EB] hover:underline"
                  onClick={() => {
                    setUploadedFile(null);
                    setRawHeaders([]);
                    setRawMatrixRows([]);
                    setColumnMapping({});
                  }}
                >
                  Clear
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Fallback Subject (Optional if sheet omits subject_code / subject_slug)</Label>
              <select
                value={importDefaultSubjectId}
                onChange={(e) => setImportDefaultSubjectId(e.target.value)}
                className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
              >
                <option value="">Resolve per row from file columns</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.subject_code ? `${s.subject_code} – ` : ""}
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <Textarea
              className="min-h-[120px] font-mono text-xs"
              placeholder="Or paste CSV rows here..."
              value={csvText}
              onChange={(e) => handleCsvTextareaChange(e.target.value)}
            />

            {/* Column Mapping */}
            {rawHeaders.length > 0 && (
              <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-xs font-bold text-[#172033]">
                  Column Mapping ({rawHeaders.length} detected column(s))
                </p>
                <div className="grid max-h-40 gap-2 overflow-y-auto sm:grid-cols-2">
                  {rawHeaders.map((hdr) => (
                    <div key={hdr} className="flex items-center gap-1.5 text-[11px]">
                      <span className="w-24 truncate font-mono text-[#475569]" title={hdr}>
                        {hdr}
                      </span>
                      <span>→</span>
                      <select
                        value={columnMapping[hdr] || ""}
                        onChange={(e) =>
                          setColumnMapping((prev) => ({
                            ...prev,
                            [hdr]: e.target.value,
                          }))
                        }
                        className="h-7 flex-1 rounded border border-slate-200 bg-white px-1.5 text-[11px]"
                      >
                        <option value="">Ignore</option>
                        {IMPORT_TARGET_FIELDS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Preview before import */}
            {importPreview && (
              <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span className="text-[#16A34A]">
                    Ready to validate: {importPreview.validRows.length} valid row(s)
                  </span>
                  {importPreview.errors.length > 0 && (
                    <span className="text-red-600">{importPreview.errors.length} issue(s)</span>
                  )}
                </div>
                {importPreview.validRows.slice(0, 4).map((r) => (
                  <p key={r.rowNumber} className="truncate text-[#475569]">
                    #{r.rowNumber} [{r.subjectCode || r.subjectSlug || "Context"}]
                    {r.unitNumber ? ` U${r.unitNumber}` : ""} • {r.prompt} (Ans: {r.correctOption})
                  </p>
                ))}
                {importPreview.errors.slice(0, 4).map((err, i) => (
                  <p key={i} className="text-red-600">
                    {err}
                  </p>
                ))}
              </div>
            )}

            {importResult && (
              <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/60 p-3 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-[#172033]">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  Import Summary ({importResult.format.toUpperCase()})
                </p>
                <p className="text-[#475569]">
                  Inserted: <strong>{importResult.insertedCount}</strong> • Duplicates Skipped:{" "}
                  <strong>{importResult.duplicateSkipped}</strong> • Rejected/Errors:{" "}
                  <strong>{importResult.failedCount}</strong>
                </p>
                {importResult.errors.slice(0, 6).map((err, i) => (
                  <p key={i} className="text-red-700">
                    {err}
                  </p>
                ))}
              </div>
            )}

            <Button onClick={handleExecuteImport} disabled={importing} className="w-full">
              <FileUp className="h-4 w-4" />
              {importing ? "Validating & Importing..." : "Import Verified Questions"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Question Bank List with Academic Filters */}
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <CardTitle>
              Question Bank ({filteredQuestions.length} of {questions.length})
            </CardTitle>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="Search prompt or code..."
                  className="h-9 w-48 pl-8 text-xs"
                />
              </div>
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
                value={filterVerification}
                onChange={(e) => setFilterVerification(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
              >
                <option value="">All Verification</option>
                <option value="verified">Verified</option>
                <option value="pending_verification">Pending</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {filteredQuestions.slice(0, 60).map((q) => (
            <div
              key={q.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge className="capitalize">{q.mode}</Badge>
                  {q.regulation_code && <Badge variant="outline">{q.regulation_code}</Badge>}
                  {q.branch_code && <Badge variant="outline">{q.branch_code}</Badge>}
                  {q.semester_number && <Badge variant="outline">Sem {q.semester_number}</Badge>}
                  <Badge variant="outline">
                    {q.subject_code ? `${q.subject_code} – ` : ""}
                    {q.subject_name}
                  </Badge>
                  {q.unit_label && <Badge variant="secondary">{q.unit_label}</Badge>}
                  {q.topic_title && <Badge variant="secondary">{q.topic_title}</Badge>}
                  <Badge variant="secondary" className="capitalize">
                    {q.difficulty}
                  </Badge>
                  <Badge
                    variant={
                      q.verification_status === "verified" || q.verification_status === "approved"
                        ? "success"
                        : q.verification_status === "rejected"
                          ? "destructive"
                          : "warning"
                    }
                  >
                    {q.verification_status.replace("_", " ")}
                  </Badge>
                  {q.source_type === "previous_year" ? (
                    <Badge variant="outline">
                      Verified PYQ {q.exam_year || ""} {q.exam_session || ""}
                    </Badge>
                  ) : q.source_type === "ai_generated" ? (
                    <Badge variant="secondary">AI Generated</Badge>
                  ) : (
                    <Badge variant="outline">Original Practice</Badge>
                  )}
                  <span className="text-xs text-slate-500">
                    +{q.marks}m{q.negative_marks > 0 ? ` / -${q.negative_marks}` : ""}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900">{q.prompt}</p>
                <p className="text-xs text-slate-500">
                  {q.question_type === "mcq_single"
                    ? `Correct: ${q.options.find((o) => o.is_correct)?.option_text || "Not set"} (${q.options.length} options)`
                    : `Answer: ${q.answer_text || "—"}`}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" variant="outline" onClick={() => startEdit(q)}>
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button size="sm" variant="destructive" onClick={() => void handleDelete(q.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
