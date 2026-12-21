"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  FileQuestion,
  Layers,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { ContentCoverageReport } from "@/lib/admin/coverage";

export function CoverageAdminClient({ report }: { report: ContentCoverageReport }) {
  const [regFilter, setRegFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [semFilter, setSemFilter] = useState("");
  const [gapFilter, setGapFilter] = useState<
    "all" | "zero" | "below_target" | "unverified" | "verified"
  >("all");
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);

  const filteredSubjects = useMemo(() => {
    return report.subjects.filter((s) => {
      if (regFilter && s.regulationId !== regFilter) return false;
      if (branchFilter && s.branchId !== branchFilter) return false;
      if (semFilter && s.semesterNumber !== Number(semFilter)) return false;
      if (gapFilter === "zero" && s.totalQuestions !== 0) return false;
      if (gapFilter === "below_target" && s.totalQuestions >= s.targetQuestions) return false;
      if (gapFilter === "unverified" && s.verificationStatus === "verified") return false;
      if (gapFilter === "verified" && s.verificationStatus !== "verified") return false;
      return true;
    });
  }, [report.subjects, regFilter, branchFilter, semFilter, gapFilter]);

  const kpis = [
    {
      label: "Total & Approved Qs",
      value: `${report.summary.approvedQuestions} / ${report.summary.totalQuestions}`,
      sub: `${report.summary.pendingQuestions} pending review • ${report.summary.rejectedQuestions} rejected`,
      icon: FileQuestion,
    },
    {
      label: "PYQ & AI Provenance",
      value: `${report.summary.verifiedPyqQuestions} PYQ • ${report.summary.aiGeneratedQuestions} AI`,
      sub: `${report.summary.originalQuestions} original • ${report.summary.publishedQuestions} published`,
      icon: CheckCircle2,
    },
    {
      label: "Subjects With 0 Questions",
      value: report.summary.subjectsWithZeroQuestions,
      sub: `${report.summary.verifiedSubjects}/${report.summary.totalSubjects} syllabi verified`,
      icon: AlertTriangle,
    },
    {
      label: "Below 100-Q Target",
      value: report.summary.subjectsBelowTarget,
      sub: `${report.summary.unverifiedSubjects} unverified subject(s)`,
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label}>
              <CardContent className="flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold text-[#475569]">{k.label}</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#172033]">{k.value}</p>
                  <p className="mt-1 text-[11px] text-[#64748B]">{k.sub}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Regulation, Branch & Semester Breakdown */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Questions per Regulation</CardTitle>
            <CardDescription>Syllabus and question bank coverage by regulation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.byRegulation.map((r) => (
              <div
                key={r.regulationId}
                className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#172033]">{r.code}</p>
                  <p className="text-[#475569]">
                    {r.verifiedSubjectCount}/{r.subjectCount} verified subjects
                  </p>
                </div>
                <Badge>{r.questionCount} Qs</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Questions per Branch</CardTitle>
            <CardDescription>Active and inactive B.E./B.Tech. branches.</CardDescription>
          </CardHeader>
          <CardContent className="max-h-72 space-y-2.5 overflow-y-auto">
            {report.byBranch.map((b) => (
              <div
                key={b.branchId}
                className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[#172033]">{b.code}</span>
                    {!b.isActive && <Badge variant="secondary">Locked</Badge>}
                  </div>
                  <p className="text-[#475569]">
                    {b.verifiedSubjectCount}/{b.subjectCount} verified subjects
                  </p>
                </div>
                <Badge variant={b.questionCount > 0 ? "default" : "outline"}>
                  {b.questionCount} Qs
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Questions per Semester (1–8)</CardTitle>
            <CardDescription>Coverage across all eight engineering semesters.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2.5">
            {report.bySemester.map((s) => (
              <div
                key={s.semesterNumber}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#172033]">Sem {s.semesterNumber}</span>
                  <Badge variant={s.questionCount > 0 ? "success" : "secondary"}>
                    {s.questionCount} Qs
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-[#475569]">
                  {s.verifiedSubjectCount}/{s.subjectCount} verified
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Subject, Unit & Topic Coverage Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle>
                Subject, Unit &amp; Topic Coverage ({filteredSubjects.length})
              </CardTitle>
              <CardDescription>
                Target benchmark: 100 verified questions per subject (~20 per unit for 5-unit
                subjects).
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={regFilter}
                onChange={(e) => setRegFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
              >
                <option value="">All Regulations</option>
                {report.byRegulation.map((r) => (
                  <option key={r.regulationId} value={r.regulationId}>
                    {r.code}
                  </option>
                ))}
              </select>
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
              >
                <option value="">All Branches</option>
                {report.byBranch.map((b) => (
                  <option key={b.branchId} value={b.branchId}>
                    {b.code}
                  </option>
                ))}
              </select>
              <select
                value={semFilter}
                onChange={(e) => setSemFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
              >
                <option value="">All Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Sem {sem}
                  </option>
                ))}
              </select>
              <select
                value={gapFilter}
                onChange={(e) =>
                  setGapFilter(
                    e.target.value as
                      | "all"
                      | "zero"
                      | "below_target"
                      | "unverified"
                      | "verified"
                  )
                }
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
              >
                <option value="all">All Subjects</option>
                <option value="zero">Zero Questions Only</option>
                <option value="below_target">Below 100-Q Target</option>
                <option value="unverified">Pending Verification Only</option>
                <option value="verified">Verified Syllabus Only</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {filteredSubjects.map((s) => {
            const pct = Math.min(100, Math.round((s.totalQuestions / s.targetQuestions) * 100));
            const expanded = expandedSubjectId === s.subjectId;
            return (
              <div
                key={s.subjectId}
                className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge>{s.subjectCode}</Badge>
                      <Badge variant="outline">{s.regulationCode}</Badge>
                      <Badge variant="outline">{s.branchCode}</Badge>
                      {s.semesterNumber && (
                        <Badge variant="outline">Sem {s.semesterNumber}</Badge>
                      )}
                      <Badge variant={s.verificationStatus === "verified" ? "success" : "warning"}>
                        {s.verificationStatus === "verified" ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Verified Syllabus
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" /> Pending Verification
                          </span>
                        )}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-[#172033]">{s.subjectName}</p>
                    <p className="text-xs text-[#475569]">
                      Units: {s.mappedUnits}/{s.expectedUnits} • Approved: {s.approvedQuestions} •
                      Pending: {s.pendingQuestions} • Rejected: {s.rejectedQuestions} • PYQ:{" "}
                      {s.verifiedPyqQuestions} • AI: {s.aiGeneratedQuestions}
                      {s.syllabusSource ? ` • Source: ${s.syllabusSource}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="w-40 space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>
                          {s.totalQuestions} / {s.targetQuestions} Qs
                        </span>
                        <span className="text-[#475569]">{pct}%</span>
                      </div>
                      <Progress value={pct} />
                    </div>
                    {s.unitStats.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setExpandedSubjectId(expanded ? null : s.subjectId)
                        }
                      >
                        <Layers className="h-3.5 w-3.5" />
                        {expanded ? "Hide Units" : "Units & Topics"}
                      </Button>
                    )}
                    <Button asChild size="sm">
                      <Link href={`/admin/questions?subjectId=${s.subjectId}`}>
                        <Plus className="h-3.5 w-3.5" /> Add Qs
                      </Link>
                    </Button>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-4 grid gap-2.5 border-t border-[#E2E8F0] pt-3 sm:grid-cols-2">
                    {s.unitStats.map((u) => (
                      <div
                        key={u.unitId}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#172033]">
                            Unit {u.unitNumber}: {u.title}
                          </span>
                          <Badge variant={u.questionCount >= 20 ? "success" : "secondary"}>
                            {u.questionCount} Qs
                          </Badge>
                        </div>
                        {u.topics.length > 0 && (
                          <div className="mt-2 space-y-1 border-t border-slate-200 pt-1.5">
                            {u.topics.map((t) => (
                              <div
                                key={t.topicId}
                                className="flex items-center justify-between text-[11px] text-[#475569]"
                              >
                                <span className="truncate">{t.title}</span>
                                <span className="font-semibold">{t.questionCount} Qs</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
