export const SUBJECT_QUESTION_TARGET = 100;

export interface CoverageRegulationRow {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
}

export interface CoverageBranchRow {
  id: string;
  code: string;
  name: string;
  degree: string;
  is_active: boolean;
}

export interface CoverageSubjectRow {
  id: string;
  slug: string;
  name: string;
  subject_code: string | null;
  mode: "school" | "college";
  regulation_id: string | null;
  branch_id: string | null;
  semester_number: number | null;
  unit_count: number | null;
  syllabus_source: string | null;
  verification_status: string | null;
}

export interface CoverageUnitRow {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
}

export interface CoverageTopicRow {
  id: string;
  unit_id: string;
  subject_id: string;
  title: string;
}

export interface CoverageQuestionRow {
  id: string;
  subject_id: string;
  unit_id: string | null;
  topic_id: string | null;
  source_type?: string | null;
  verification_status: string | null;
  is_published: boolean;
}

export interface UnitCoverageStat {
  unitId: string;
  unitNumber: number;
  title: string;
  questionCount: number;
  verifiedQuestionCount: number;
  topics: Array<{
    topicId: string;
    title: string;
    questionCount: number;
  }>;
}

export interface SubjectCoverageReportRow {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  mode: "school" | "college";
  regulationId: string | null;
  regulationCode: string;
  branchId: string | null;
  branchCode: string;
  semesterNumber: number | null;
  verificationStatus: "verified" | "pending_verification" | "draft";
  syllabusSource: string | null;
  totalQuestions: number;
  approvedQuestions: number;
  verifiedQuestions: number;
  pendingQuestions: number;
  rejectedQuestions: number;
  verifiedPyqQuestions: number;
  aiGeneratedQuestions: number;
  originalQuestions: number;
  publishedQuestions: number;
  targetQuestions: number;
  gapToTarget: number;
  mappedUnits: number;
  expectedUnits: number;
  unitStats: UnitCoverageStat[];
}

export interface ContentCoverageReport {
  summary: {
    totalQuestions: number;
    approvedQuestions: number;
    verifiedQuestions: number;
    pendingQuestions: number;
    rejectedQuestions: number;
    verifiedPyqQuestions: number;
    aiGeneratedQuestions: number;
    originalQuestions: number;
    publishedQuestions: number;
    totalSubjects: number;
    verifiedSubjects: number;
    unverifiedSubjects: number;
    subjectsWithZeroQuestions: number;
    subjectsBelowTarget: number;
  };
  byRegulation: Array<{
    regulationId: string;
    code: string;
    name: string;
    subjectCount: number;
    verifiedSubjectCount: number;
    questionCount: number;
    verifiedQuestionCount: number;
  }>;
  byBranch: Array<{
    branchId: string;
    code: string;
    name: string;
    isActive: boolean;
    subjectCount: number;
    verifiedSubjectCount: number;
    questionCount: number;
  }>;
  bySemester: Array<{
    semesterNumber: number;
    subjectCount: number;
    verifiedSubjectCount: number;
    questionCount: number;
  }>;
  subjects: SubjectCoverageReportRow[];
}

function isApprovedStatus(status: string | null | undefined): boolean {
  return status === "verified" || status === "approved";
}

function isRejectedStatus(status: string | null | undefined): boolean {
  return status === "rejected";
}

export function buildContentCoverageReport(params: {
  regulations: CoverageRegulationRow[];
  branches: CoverageBranchRow[];
  subjects: CoverageSubjectRow[];
  units: CoverageUnitRow[];
  topics: CoverageTopicRow[];
  questions: CoverageQuestionRow[];
}): ContentCoverageReport {
  const { regulations, branches, subjects, units, topics, questions } = params;

  const regMap = new Map(regulations.map((r) => [r.id, r]));
  const brMap = new Map(branches.map((b) => [b.id, b]));

  const qBySubject = new Map<string, CoverageQuestionRow[]>();
  for (const q of questions) {
    const arr = qBySubject.get(q.subject_id) ?? [];
    arr.push(q);
    qBySubject.set(q.subject_id, arr);
  }

  const unitsBySubject = new Map<string, CoverageUnitRow[]>();
  for (const u of units) {
    const arr = unitsBySubject.get(u.subject_id) ?? [];
    arr.push(u);
    unitsBySubject.set(u.subject_id, arr);
  }

  const topicsByUnit = new Map<string, CoverageTopicRow[]>();
  for (const t of topics) {
    const arr = topicsByUnit.get(t.unit_id) ?? [];
    arr.push(t);
    topicsByUnit.set(t.unit_id, arr);
  }

  const subjectRows: SubjectCoverageReportRow[] = subjects.map((s) => {
    const qs = qBySubject.get(s.id) ?? [];
    const subUnits = [...(unitsBySubject.get(s.id) ?? [])].sort(
      (a, b) => a.unit_number - b.unit_number
    );
    const verifiedStatus = (
      s.verification_status === "verified" || s.verification_status === "draft"
        ? s.verification_status
        : "pending_verification"
    ) as "verified" | "pending_verification" | "draft";

    const approvedQuestions = qs.filter((q) => isApprovedStatus(q.verification_status)).length;
    const rejectedQuestions = qs.filter((q) => isRejectedStatus(q.verification_status)).length;
    const pendingQuestions = qs.length - approvedQuestions - rejectedQuestions;
    const verifiedPyqQuestions = qs.filter(
      (q) => q.source_type === "previous_year" && isApprovedStatus(q.verification_status)
    ).length;
    const aiGeneratedQuestions = qs.filter((q) => q.source_type === "ai_generated").length;
    const originalQuestions = qs.filter(
      (q) => !q.source_type || q.source_type === "original"
    ).length;
    const publishedQuestions = qs.filter((q) => q.is_published).length;

    const unitStats: UnitCoverageStat[] = subUnits.map((u) => {
      const unitQs = qs.filter((q) => q.unit_id === u.id);
      const uTopics = topicsByUnit.get(u.id) ?? [];
      return {
        unitId: u.id,
        unitNumber: u.unit_number,
        title: u.title,
        questionCount: unitQs.length,
        verifiedQuestionCount: unitQs.filter((q) => isApprovedStatus(q.verification_status)).length,
        topics: uTopics.map((t) => ({
          topicId: t.id,
          title: t.title,
          questionCount: qs.filter((q) => q.topic_id === t.id).length,
        })),
      };
    });

    return {
      subjectId: s.id,
      subjectCode: s.subject_code || s.slug,
      subjectName: s.name,
      mode: s.mode,
      regulationId: s.regulation_id,
      regulationCode: s.regulation_id ? regMap.get(s.regulation_id)?.code || "—" : "General",
      branchId: s.branch_id,
      branchCode: s.branch_id ? brMap.get(s.branch_id)?.code || "—" : "General",
      semesterNumber: s.semester_number,
      verificationStatus: verifiedStatus,
      syllabusSource: s.syllabus_source,
      totalQuestions: qs.length,
      approvedQuestions,
      verifiedQuestions: approvedQuestions,
      pendingQuestions,
      rejectedQuestions,
      verifiedPyqQuestions,
      aiGeneratedQuestions,
      originalQuestions,
      publishedQuestions,
      targetQuestions: SUBJECT_QUESTION_TARGET,
      gapToTarget: Math.max(0, SUBJECT_QUESTION_TARGET - qs.length),
      mappedUnits: subUnits.length,
      expectedUnits: s.unit_count ?? 5,
      unitStats,
    };
  });

  const byRegulation = regulations.map((r) => {
    const regSubjects = subjectRows.filter((s) => s.regulationId === r.id);
    return {
      regulationId: r.id,
      code: r.code,
      name: r.name,
      subjectCount: regSubjects.length,
      verifiedSubjectCount: regSubjects.filter((s) => s.verificationStatus === "verified").length,
      questionCount: regSubjects.reduce((sum, s) => sum + s.totalQuestions, 0),
      verifiedQuestionCount: regSubjects.reduce((sum, s) => sum + s.approvedQuestions, 0),
    };
  });

  const byBranch = branches.map((b) => {
    const brSubjects = subjectRows.filter((s) => s.branchId === b.id);
    return {
      branchId: b.id,
      code: b.code,
      name: b.name,
      isActive: b.is_active,
      subjectCount: brSubjects.length,
      verifiedSubjectCount: brSubjects.filter((s) => s.verificationStatus === "verified").length,
      questionCount: brSubjects.reduce((sum, s) => sum + s.totalQuestions, 0),
    };
  });

  const bySemester = [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
    const semSubjects = subjectRows.filter((s) => s.semesterNumber === sem);
    return {
      semesterNumber: sem,
      subjectCount: semSubjects.length,
      verifiedSubjectCount: semSubjects.filter((s) => s.verificationStatus === "verified").length,
      questionCount: semSubjects.reduce((sum, s) => sum + s.totalQuestions, 0),
    };
  });

  const totalApproved = questions.filter((q) => isApprovedStatus(q.verification_status)).length;
  const totalRejected = questions.filter((q) => isRejectedStatus(q.verification_status)).length;

  return {
    summary: {
      totalQuestions: questions.length,
      approvedQuestions: totalApproved,
      verifiedQuestions: totalApproved,
      pendingQuestions: questions.length - totalApproved - totalRejected,
      rejectedQuestions: totalRejected,
      verifiedPyqQuestions: questions.filter(
        (q) => q.source_type === "previous_year" && isApprovedStatus(q.verification_status)
      ).length,
      aiGeneratedQuestions: questions.filter((q) => q.source_type === "ai_generated").length,
      originalQuestions: questions.filter(
        (q) => !q.source_type || q.source_type === "original"
      ).length,
      publishedQuestions: questions.filter((q) => q.is_published).length,
      totalSubjects: subjectRows.length,
      verifiedSubjects: subjectRows.filter((s) => s.verificationStatus === "verified").length,
      unverifiedSubjects: subjectRows.filter((s) => s.verificationStatus !== "verified").length,
      subjectsWithZeroQuestions: subjectRows.filter((s) => s.totalQuestions === 0).length,
      subjectsBelowTarget: subjectRows.filter((s) => s.totalQuestions < SUBJECT_QUESTION_TARGET).length,
    },
    byRegulation,
    byBranch,
    bySemester,
    subjects: subjectRows,
  };
}
