"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  Plus,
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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

interface SubjectRow {
  id: string;
  subject_code: string | null;
  name: string;
  regulation_id: string | null;
  branch_id: string | null;
  semester_number: number | null;
  unit_count: number;
  verification_status: "verified" | "pending_verification" | "draft";
  syllabus_source: string | null;
  academic_year: string | null;
  branch_code: string;
  regulation_code: string;
  question_count: number;
  mapped_units: number;
}

interface UnitRow {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
  topics_summary: string;
  important_concepts: string;
  important_formulas: string;
}

interface TopicRow {
  id: string;
  unit_id: string;
  subject_id: string;
  title: string;
  subtopics: string;
}

interface SyllabusDocRow {
  id: string;
  title: string;
  regulation_id: string;
  branch_id: string;
  semester_number: number | null;
  subject_id: string | null;
  academic_year: string | null;
  source_url: string | null;
  signed_url: string | null;
  verification_status: string;
  extraction_status: string;
  extracted_payload: unknown;
  review_notes: string | null;
  branch_code: string;
  regulation_code: string;
}

export function SyllabusAdminClient({
  regulations,
  branches,
  subjects,
  units,
  topics,
  documents,
}: {
  regulations: RegItem[];
  branches: BranchItem[];
  subjects: SubjectRow[];
  units: UnitRow[];
  topics: TopicRow[];
  documents: SyllabusDocRow[];
}) {
  const router = useRouter();
  const [filterRegId, setFilterRegId] = useState("");
  const [filterBranchId, setFilterBranchId] = useState("");
  const [filterSem, setFilterSem] = useState("");

  // Subject Add/Edit state
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [regId, setRegId] = useState(regulations[0]?.id || "");
  const [branchId, setBranchId] = useState(branches[0]?.id || "");
  const [sem, setSem] = useState(3);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [unitCount, setUnitCount] = useState(5);
  const [academicYear, setAcademicYear] = useState("2025-2026");
  const [source, setSource] = useState("");
  const [verStatus, setVerStatus] = useState<"verified" | "pending_verification">(
    "pending_verification"
  );

  // Unit Add/Edit state
  const [unitSubjectId, setUnitSubjectId] = useState(subjects[0]?.id || "");
  const [unitNum, setUnitNum] = useState(1);
  const [unitTitle, setUnitTitle] = useState("");
  const [unitTopics, setUnitTopics] = useState("");
  const [unitConcepts, setUnitConcepts] = useState("");
  const [unitFormulas, setUnitFormulas] = useState("");

  // Topic Add/Edit state
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [topicUnitId, setTopicUnitId] = useState(units[0]?.id || "");
  const [topicTitle, setTopicTitle] = useState("");
  const [topicSubtopics, setTopicSubtopics] = useState("");

  // PDF upload & preview
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfSubjectId, setPdfSubjectId] = useState("");
  const [pdfAcademicYear, setPdfAcademicYear] = useState("2025-2026");
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfVerifyChoice, setPdfVerifyChoice] = useState<"verified" | "pending_verification">(
    "pending_verification"
  );
  const [previewDoc, setPreviewDoc] = useState<SyllabusDocRow | null>(null);

  // Extracted syllabus review draft
  const [extractDocId, setExtractDocId] = useState(documents[0]?.id || "");
  const [extractSubjectId, setExtractSubjectId] = useState(subjects[0]?.id || "");
  const [extractJson, setExtractJson] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const filteredSubjects = useMemo(() => {
    return subjects.filter((s) => {
      if (filterRegId && s.regulation_id !== filterRegId) return false;
      if (filterBranchId && s.branch_id !== filterBranchId) return false;
      if (filterSem && s.semester_number !== Number(filterSem)) return false;
      return true;
    });
  }, [subjects, filterRegId, filterBranchId, filterSem]);

  const subjectUnits = useMemo(
    () => units.filter((u) => u.subject_id === unitSubjectId),
    [units, unitSubjectId]
  );

  function loadSubjectForEdit(s: SubjectRow) {
    setEditingSubjectId(s.id);
    if (s.regulation_id) setRegId(s.regulation_id);
    if (s.branch_id) setBranchId(s.branch_id);
    setSem(s.semester_number || 3);
    setCode(s.subject_code || "");
    setName(s.name);
    setUnitCount(s.unit_count || 5);
    setAcademicYear(s.academic_year || "");
    setSource(s.syllabus_source || "");
    setVerStatus(s.verification_status === "verified" ? "verified" : "pending_verification");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveSubject(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = editingSubjectId
        ? {
            type: "edit_subject",
            subjectId: editingSubjectId,
            subjectCode: code,
            name,
            semesterNumber: sem,
            unitCount,
            syllabusSource: source,
            academicYear,
            verificationStatus: verStatus,
          }
        : {
            type: "subject",
            regulationId: regId,
            branchId,
            semesterNumber: sem,
            subjectCode: code,
            name,
            unitCount,
            syllabusSource: source,
            academicYear,
            verificationStatus: verStatus,
          };

      const res = await fetch("/api/admin/syllabus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save subject");
        return;
      }
      toast.success(editingSubjectId ? "Subject updated" : "Subject saved");
      setEditingSubjectId(null);
      setCode("");
      setName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function saveUnit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/syllabus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "unit",
          subjectId: unitSubjectId,
          unitNumber: unitNum,
          title: unitTitle,
          topicsSummary: unitTopics,
          importantConcepts: unitConcepts,
          importantFormulas: unitFormulas,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save unit");
        return;
      }
      toast.success(`Unit ${unitNum} saved`);
      setUnitTitle("");
      setUnitTopics("");
      setUnitConcepts("");
      setUnitFormulas("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function saveTopic(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = editingTopicId
        ? {
            type: "edit_topic",
            topicId: editingTopicId,
            title: topicTitle,
            subtopics: topicSubtopics,
          }
        : (() => {
            const u = units.find((item) => item.id === topicUnitId);
            if (!u) return null;
            return {
              type: "topic",
              unitId: u.id,
              subjectId: u.subject_id,
              title: topicTitle,
              subtopics: topicSubtopics,
            };
          })();

      if (!payload) return;

      const res = await fetch("/api/admin/syllabus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save topic");
        return;
      }
      toast.success(editingTopicId ? "Topic updated" : "Topic added");
      setEditingTopicId(null);
      setTopicTitle("");
      setTopicSubtopics("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function uploadPdf(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("title", pdfTitle);
      fd.append("regulationId", regId);
      fd.append("branchId", branchId);
      fd.append("semesterNumber", String(sem));
      if (pdfSubjectId) fd.append("subjectId", pdfSubjectId);
      if (pdfAcademicYear) fd.append("academicYear", pdfAcademicYear);
      fd.append("sourceUrl", pdfUrl);
      fd.append("verificationStatus", pdfVerifyChoice);
      if (pdfFile) fd.append("file", pdfFile);

      const res = await fetch("/api/admin/syllabus/upload-pdf", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "PDF upload failed");
        return;
      }
      toast.success("Syllabus PDF saved!");
      setPdfTitle("");
      setPdfUrl("");
      setPdfFile(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleVerifySubject(subj: SubjectRow) {
    const nextStatus =
      subj.verification_status === "verified" ? "pending_verification" : "verified";
    const res = await fetch("/api/admin/syllabus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "verify_subject",
        subjectId: subj.id,
        verificationStatus: nextStatus,
      }),
    });
    if (res.ok) {
      toast.success(`${subj.subject_code} marked ${nextStatus.replace("_", " ")}`);
      router.refresh();
    }
  }

  async function verifyDocument(docId: string, status: "verified" | "pending_verification" | "rejected") {
    const res = await fetch("/api/admin/syllabus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "verify_document",
        documentId: docId,
        verificationStatus: status,
      }),
    });
    if (res.ok) {
      toast.success(`Syllabus PDF marked ${status.replace("_", " ")}`);
      router.refresh();
    }
  }

  async function submitExtractionDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!extractDocId || !extractJson.trim()) return;
    setBusy(true);
    try {
      let parsed: unknown;
      try {
        parsed = JSON.parse(extractJson);
      } catch {
        toast.error("Extracted JSON must be valid JSON");
        return;
      }
      const res = await fetch("/api/admin/syllabus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "submit_extracted_syllabus",
          documentId: extractDocId,
          subjectId: extractSubjectId || null,
          extractedPayload: parsed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to stage extracted syllabus");
        return;
      }
      toast.success("Extracted syllabus staged for review (pending verification).");
      setExtractJson("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function reviewExtraction(doc: SyllabusDocRow, decision: "approved" | "rejected") {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/syllabus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "review_extracted_syllabus",
          documentId: doc.id,
          decision,
          applyToSubjectId: doc.subject_id || extractSubjectId || null,
          reviewNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not review extraction");
        return;
      }
      toast.success(
        decision === "approved"
          ? "Extracted units & topics approved and applied to subject (mark subject Verified after final PDF check)."
          : "Extracted draft rejected."
      );
      setReviewNotes("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const pendingExtractions = documents.filter((d) => d.extraction_status === "pending_review");

  return (
    <div className="space-y-6">
      {/* Add/Edit Subject & Upload Official Syllabus PDF */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {editingSubjectId ? "Edit Official Subject" : "Add / Map Official Subject"}
            </CardTitle>
            <CardDescription>
              Never publish fabricated subject codes; mark unverified subjects as pending
              verification until checked against the official PDF.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveSubject} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={regId}
                  onChange={(e) => setRegId(e.target.value)}
                  className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  {regulations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code}
                    </option>
                  ))}
                </select>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code}
                    </option>
                  ))}
                </select>
                <select
                  value={sem}
                  onChange={(e) => setSem(Number(e.target.value))}
                  className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Sem {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  required
                  placeholder="Code (CS3492)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
                <Input
                  required
                  className="sm:col-span-2"
                  placeholder="Official Subject Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  placeholder="Academic Year (2025-2026)"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                />
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={unitCount}
                  onChange={(e) => setUnitCount(Number(e.target.value))}
                  placeholder="Units (5)"
                />
                <select
                  value={verStatus}
                  onChange={(e) =>
                    setVerStatus(e.target.value as "verified" | "pending_verification")
                  }
                  className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="pending_verification">Pending Verification</option>
                  <option value="verified">Officially Verified</option>
                </select>
              </div>
              <Input
                placeholder="Official Syllabus Source / PDF Reference"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={busy}>
                  <Plus className="h-4 w-4" />
                  {editingSubjectId ? "Update Subject" : "Save Subject"}
                </Button>
                {editingSubjectId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingSubjectId(null);
                      setCode("");
                      setName("");
                    }}
                  >
                    Cancel Edit
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Official Syllabus PDF Upload, Preview & Download */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileUp className="h-5 w-5 text-[#2563EB]" /> Official Syllabus PDF Upload &amp; Preview
            </CardTitle>
            <CardDescription>
              Upload Anna University curriculum &amp; syllabus PDFs (up to 10 MB) for verification
              and PYQ source linking.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={uploadPdf} className="space-y-3">
              <Input
                required
                placeholder="Document Title (e.g. R2021 CSE Sem 3 Official Syllabus PDF)"
                value={pdfTitle}
                onChange={(e) => setPdfTitle(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  placeholder="Academic Year (2025-2026)"
                  value={pdfAcademicYear}
                  onChange={(e) => setPdfAcademicYear(e.target.value)}
                />
                <select
                  value={pdfSubjectId}
                  onChange={(e) => setPdfSubjectId(e.target.value)}
                  className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="">All Subjects in Semester</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subject_code} – {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                placeholder="Official Source URL (e.g. https://cac.annauniv.edu/...)"
                value={pdfUrl}
                onChange={(e) => setPdfUrl(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Attach PDF File</Label>
                  <Input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  />
                </div>
                <div>
                  <Label className="text-xs">Initial Document Verification</Label>
                  <select
                    value={pdfVerifyChoice}
                    onChange={(e) =>
                      setPdfVerifyChoice(e.target.value as "verified" | "pending_verification")
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                  >
                    <option value="pending_verification">Pending Verification</option>
                    <option value="verified">Checked Against Official Source</option>
                  </select>
                </div>
              </div>
              <Button type="submit" disabled={busy}>
                Upload Syllabus PDF
              </Button>
            </form>

            {documents.length > 0 && (
              <div className="mt-4 max-h-52 space-y-2 overflow-y-auto border-t border-[#E2E8F0] pt-3">
                {documents.map((d) => {
                  const fileHref = d.signed_url || d.source_url;
                  return (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#172033]">
                          [{d.regulation_code} • {d.branch_code}] {d.title}
                        </p>
                        <p className="text-[11px] text-[#475569]">
                          {d.academic_year || "—"} • Extraction: {d.extraction_status}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={d.verification_status === "verified" ? "success" : "warning"}>
                          {d.verification_status}
                        </Badge>
                        {fileHref && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPreviewDoc(d)}
                            >
                              <Eye className="h-3.5 w-3.5" /> Preview
                            </Button>
                            <Button asChild size="sm" variant="outline">
                              <a href={fileHref} download target="_blank" rel="noreferrer">
                                <Download className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          </>
                        )}
                        {d.verification_status !== "verified" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void verifyDocument(d.id, "verified")}
                          >
                            Verify PDF
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Extracted Syllabus Review Workflow */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#2563EB]" /> Extracted Syllabus Staging &amp; Review
          </CardTitle>
          <CardDescription>
            Stage structured Unit &amp; Topic JSON drafts from uploaded syllabus PDFs for human
            review. Staged drafts remain pending verification until explicitly approved.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submitExtractionDraft} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={extractDocId}
                onChange={(e) => setExtractDocId(e.target.value)}
                className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs"
              >
                <option value="">Select uploaded PDF...</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    [{d.regulation_code} {d.branch_code}] {d.title}
                  </option>
                ))}
              </select>
              <select
                value={extractSubjectId}
                onChange={(e) => setExtractSubjectId(e.target.value)}
                className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs"
              >
                <option value="">Target Subject...</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.subject_code} – {s.name}
                  </option>
                ))}
              </select>
            </div>
            <Textarea
              className="min-h-[110px] font-mono text-xs"
              placeholder='{"units":[{"unitNumber":1,"title":"Stacks & Queues","topicsSummary":"ADT, Circular Queue","topics":[{"title":"Infix to Postfix","subtopics":"Operator precedence"}]}]}'
              value={extractJson}
              onChange={(e) => setExtractJson(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy || !extractDocId}>
              Stage Extracted Draft (Pending Review)
            </Button>
          </form>

          <div className="space-y-3">
            <p className="text-xs font-bold uppercase text-[#475569]">
              Pending Extraction Reviews ({pendingExtractions.length})
            </p>
            {pendingExtractions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-[#64748B]">
                No extracted syllabus drafts awaiting review.
              </p>
            ) : (
              pendingExtractions.map((doc) => (
                <div
                  key={doc.id}
                  className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-xs"
                >
                  <p className="font-bold text-[#172033]">{doc.title}</p>
                  <pre className="max-h-28 overflow-auto rounded bg-white p-2 text-[11px]">
                    {JSON.stringify(doc.extracted_payload, null, 2)}
                  </pre>
                  <Input
                    placeholder="Optional review notes..."
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => void reviewExtraction(doc, "approved")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Apply Units
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => void reviewExtraction(doc, "rejected")}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject Draft
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Unit 1–5 & Topic Management */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Unit 1–5 Management (Add / Edit)</CardTitle>
            <CardDescription>
              Selecting an existing unit number updates that unit cleanly; click any listed unit to
              load it for editing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={saveUnit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-4">
                <select
                  value={unitSubjectId}
                  onChange={(e) => setUnitSubjectId(e.target.value)}
                  className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm sm:col-span-3"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.regulation_code} {s.branch_code}] {s.subject_code} – {s.name}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={unitNum}
                  onChange={(e) => setUnitNum(Number(e.target.value))}
                />
              </div>
              <Input
                required
                placeholder="Official Unit Title"
                value={unitTitle}
                onChange={(e) => setUnitTitle(e.target.value)}
              />
              <Textarea
                placeholder="Syllabus topics & subtopics..."
                value={unitTopics}
                onChange={(e) => setUnitTopics(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  placeholder="Important concepts"
                  value={unitConcepts}
                  onChange={(e) => setUnitConcepts(e.target.value)}
                />
                <Input
                  placeholder="Important formulas"
                  value={unitFormulas}
                  onChange={(e) => setUnitFormulas(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm" disabled={busy}>
                Save / Update Unit
              </Button>
            </form>

            {subjectUnits.length > 0 && (
              <div className="max-h-40 space-y-1.5 overflow-y-auto border-t border-slate-200 pt-3">
                {subjectUnits.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setUnitNum(u.unit_number);
                      setUnitTitle(u.title);
                      setUnitTopics(u.topics_summary || "");
                      setUnitConcepts(u.important_concepts || "");
                      setUnitFormulas(u.important_formulas || "");
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-1.5 text-left text-xs hover:bg-slate-50"
                  >
                    <span className="font-semibold">
                      Unit {u.unit_number}: {u.title}
                    </span>
                    <span className="text-[#2563EB]">Edit</span>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {editingTopicId ? "Edit Topic" : "Topic Management (Add / Edit)"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={saveTopic} className="space-y-3">
              {!editingTopicId && (
                <select
                  value={topicUnitId}
                  onChange={(e) => setTopicUnitId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit {u.unit_number}: {u.title}
                    </option>
                  ))}
                </select>
              )}
              <Input
                required
                placeholder="Topic Title"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
              />
              <Textarea
                placeholder="Subtopics..."
                value={topicSubtopics}
                onChange={(e) => setTopicSubtopics(e.target.value)}
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={busy}>
                  {editingTopicId ? "Update Topic" : "Add Topic"}
                </Button>
                {editingTopicId && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingTopicId(null);
                      setTopicTitle("");
                      setTopicSubtopics("");
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>

            <div className="max-h-40 space-y-1.5 overflow-y-auto border-t border-slate-200 pt-3">
              {topics
                .filter((t) => t.unit_id === topicUnitId)
                .map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setEditingTopicId(t.id);
                      setTopicTitle(t.title);
                      setTopicSubtopics(t.subtopics || "");
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-1.5 text-left text-xs hover:bg-slate-50"
                  >
                    <span className="truncate font-medium">{t.title}</span>
                    <span className="text-[#2563EB]">Edit</span>
                  </button>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subject Verification & Coverage Matrix */}
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle>
                Academic Syllabus Directory ({filteredSubjects.length} of {subjects.length})
              </CardTitle>
              <CardDescription>
                Filter by Regulation, Branch, or Semester. Verify only after checking official PDFs.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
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
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 pr-4">Reg / Branch / Sem</th>
                <th className="py-2.5 pr-4">Units</th>
                <th className="py-2.5 pr-4">Questions</th>
                <th className="py-2.5 pr-4">Verification</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredSubjects.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-4">
                    <p className="font-bold text-[#172033]">
                      {s.subject_code} — {s.name}
                    </p>
                    <p className="text-xs text-[#475569]">
                      {s.syllabus_source || "No source attached"}
                      {s.academic_year ? ` • ${s.academic_year}` : ""}
                    </p>
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {s.regulation_code} • {s.branch_code} • Sem {s.semester_number || "—"}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={s.mapped_units >= s.unit_count ? "success" : "warning"}>
                      {s.mapped_units} / {s.unit_count} Units
                    </Badge>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={s.question_count >= 100 ? "success" : "secondary"}>
                      {s.question_count} / 100 Qs
                    </Badge>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge
                      variant={s.verification_status === "verified" ? "success" : "warning"}
                      className="gap-1"
                    >
                      {s.verification_status === "verified" ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" /> Pending
                        </>
                      )}
                    </Badge>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => loadSubjectForEdit(s)}>
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void toggleVerifySubject(s)}
                      >
                        {s.verification_status === "verified" ? "Mark Pending" : "Verify"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* PDF Preview Modal */}
      <Dialog open={Boolean(previewDoc)} onOpenChange={(o) => !o && setPreviewDoc(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{previewDoc?.title}</DialogTitle>
            <DialogDescription>
              {previewDoc?.regulation_code} • {previewDoc?.branch_code} •{" "}
              {previewDoc?.academic_year || "Official Reference"}
            </DialogDescription>
          </DialogHeader>
          {(previewDoc?.signed_url || previewDoc?.source_url) && (
            <div className="space-y-3">
              <iframe
                src={previewDoc.signed_url || previewDoc.source_url || ""}
                title={previewDoc.title}
                className="h-[65vh] w-full rounded-xl border border-slate-200"
              />
              <div className="flex justify-end gap-2">
                <Button asChild variant="outline" size="sm">
                  <a
                    href={previewDoc.signed_url || previewDoc.source_url || "#"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open in New Tab
                  </a>
                </Button>
                <Button asChild size="sm">
                  <a
                    href={previewDoc.signed_url || previewDoc.source_url || "#"}
                    download
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Download className="h-3.5 w-3.5" /> Download PDF
                  </a>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
