import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { QuestionsAdminClient } from "@/components/admin/questions-client";

export default async function AdminQuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ subjectId?: string }>;
}) {
  const { subjectId: initialSubjectId } = await searchParams;
  const session = await requireAdminSession();
  if (session.dbError) {
    return (
      <DashboardShell
        userName={session.profile?.full_name || "Admin"}
        userEmail={session.email}
        studentCategory={session.profile?.student_category ?? null}
        isAdmin={true}
        hasPremium={true}
        section="admin"
      >
        <AdminDbErrorCard error={session.dbError} />
      </DashboardShell>
    );
  }
  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const [regsRes, branchesRes, subjectsRes, unitsRes, topicsRes, chaptersRes, docsRes, questionsRes, optionsRes] =
    await Promise.all([
      admin.from("examhub_regulations").select("id, code, name").order("sort_order"),
      admin.from("examhub_branches").select("id, code, name, degree").order("sort_order"),
      admin.from("examhub_subjects").select("*").order("semester_number").order("name"),
      admin
        .from("examhub_units")
        .select("id, subject_id, unit_number, title")
        .order("unit_number"),
      admin
        .from("examhub_topics")
        .select("id, unit_id, subject_id, slug, title")
        .order("sort_order"),
      admin.from("examhub_chapters").select("id, subject_id, title").order("sort_order"),
      admin
        .from("examhub_syllabus_documents")
        .select("id, title, regulation_id, branch_id, verification_status")
        .order("created_at", { ascending: false }),
      admin
        .from("examhub_questions")
        .select("*, examhub_subjects(name, subject_code, regulation_id, branch_id, semester_number)")
        .order("created_at", { ascending: false })
        .limit(250),
      admin.from("examhub_question_options").select("*").order("sort_order"),
    ]);

  const regCodeMap = new Map((regsRes.data ?? []).map((r) => [r.id, r.code]));
  const branchCodeMap = new Map((branchesRes.data ?? []).map((b) => [b.id, b.code]));
  const unitMap = new Map(
    (unitsRes.data ?? []).map((u) => [u.id, `Unit ${u.unit_number}: ${u.title}`])
  );
  const topicMap = new Map((topicsRes.data ?? []).map((t) => [t.id, t.title]));

  const optMap = new Map<
    string,
    Array<{ id: string; option_label: string; option_text: string; is_correct: boolean }>
  >();
  for (const o of optionsRes.data ?? []) {
    const arr = optMap.get(o.question_id) ?? [];
    arr.push(o);
    optMap.set(o.question_id, arr);
  }

  const questions = (questionsRes.data ?? []).map((q) => {
    const subj = Array.isArray(q.examhub_subjects) ? q.examhub_subjects[0] : q.examhub_subjects;
    return {
      id: q.id,
      subject_id: q.subject_id,
      subject_name: subj?.name ?? "General",
      subject_code: subj?.subject_code ?? null,
      regulation_id: subj?.regulation_id ?? null,
      regulation_code: subj?.regulation_id ? regCodeMap.get(subj.regulation_id) ?? null : null,
      branch_id: subj?.branch_id ?? null,
      branch_code: subj?.branch_id ? branchCodeMap.get(subj.branch_id) ?? null : null,
      semester_number: subj?.semester_number ?? null,
      chapter_id: q.chapter_id,
      unit_id: q.unit_id ?? null,
      unit_label: q.unit_id ? unitMap.get(q.unit_id) ?? null : null,
      topic_id: q.topic_id ?? null,
      topic_title: q.topic_id ? topicMap.get(q.topic_id) ?? null : null,
      mode: q.mode,
      board: q.board,
      class_level: q.class_level,
      college_domain: q.college_domain,
      question_type: q.question_type || "mcq_single",
      difficulty: q.difficulty,
      prompt: q.prompt,
      explanation: q.explanation,
      answer_text: q.answer_text ?? null,
      solution_steps: q.solution_steps ?? null,
      marks: Number(q.marks),
      negative_marks: Number(q.negative_marks ?? 0),
      source_type: q.source_type || "original",
      exam_year: q.exam_year ?? null,
      exam_session: q.exam_session ?? null,
      source_reference: q.source_reference ?? null,
      source_document_id: q.source_document_id ?? null,
      verification_status: q.verification_status || "verified",
      is_published: q.is_published,
      options: optMap.get(q.id) ?? [],
    };
  });

  return (
    <DashboardShell
      userName={session.profile?.full_name || "Admin"}
      userEmail={session.email}
      studentCategory={session.profile?.student_category ?? null}
      isAdmin={true}
      hasPremium={true}
      section="admin"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#172033]">
            Academic Question Bank &amp; Bulk Import
          </h1>
          <p className="text-sm text-[#475569]">
            Author questions or verified Previous-Year Questions mapped to Regulation, Branch,
            Semester, Subject, Unit, and Topic, or bulk import verified CSV / Excel (.xlsx)
            workbooks.
          </p>
        </div>
        <QuestionsAdminClient
          regulations={regsRes.data ?? []}
          branches={branchesRes.data ?? []}
          subjects={subjectsRes.data ?? []}
          units={unitsRes.data ?? []}
          topics={topicsRes.data ?? []}
          chapters={chaptersRes.data ?? []}
          syllabusDocs={docsRes.data ?? []}
          questions={questions}
          initialSubjectId={initialSubjectId}
        />
      </div>
    </DashboardShell>
  );
}
