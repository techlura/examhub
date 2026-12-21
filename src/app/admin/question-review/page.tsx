import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { QuestionReviewClient } from "@/components/admin/question-review-client";

export default async function AdminQuestionReviewPage() {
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

  const [regsRes, branchesRes, subjectsRes, unitsRes, questionsRes, optionsRes] = await Promise.all([
    admin.from("examhub_regulations").select("id, code, name").order("sort_order"),
    admin.from("examhub_branches").select("id, code, name").order("sort_order"),
    admin
      .from("examhub_subjects")
      .select("id, subject_code, name, regulation_id, branch_id, semester_number, verification_status")
      .order("name"),
    admin.from("examhub_units").select("id, subject_id, unit_number, title").order("unit_number"),
    admin
      .from("examhub_questions")
      .select("*, examhub_subjects(name, subject_code, regulation_id, branch_id, semester_number, verification_status)")
      .in("verification_status", ["pending_review", "pending_verification", "approved", "verified", "rejected"])
      .order("created_at", { ascending: false })
      .limit(350),
    admin.from("examhub_question_options").select("*").order("sort_order"),
  ]);

  const regCodeMap = new Map((regsRes.data ?? []).map((r) => [r.id, r.code]));
  const brCodeMap = new Map((branchesRes.data ?? []).map((b) => [b.id, b.code]));
  const unitLabelMap = new Map(
    (unitsRes.data ?? []).map((u) => [u.id, `Unit ${u.unit_number}: ${u.title}`])
  );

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
      subject_name: subj?.name ?? "Subject",
      subject_code: subj?.subject_code ?? null,
      subject_verified: !subj?.branch_id || subj?.verification_status === "verified",
      regulation_id: subj?.regulation_id ?? null,
      regulation_code: subj?.regulation_id ? regCodeMap.get(subj.regulation_id) ?? null : null,
      branch_id: subj?.branch_id ?? null,
      branch_code: subj?.branch_id ? brCodeMap.get(subj.branch_id) ?? null : null,
      semester_number: subj?.semester_number ?? null,
      unit_id: q.unit_id ?? null,
      unit_label: q.unit_id ? unitLabelMap.get(q.unit_id) ?? null : null,
      question_type: q.question_type || "mcq_single",
      difficulty: q.difficulty,
      prompt: q.prompt,
      explanation: q.explanation || "",
      answer_text: q.answer_text ?? null,
      solution_steps: q.solution_steps ?? null,
      marks: Number(q.marks),
      negative_marks: Number(q.negative_marks ?? 0),
      source_type: q.source_type || "original",
      verification_status: q.verification_status || "pending_review",
      rejection_reason: q.rejection_reason ?? null,
      ai_provider: q.ai_provider ?? null,
      ai_model: q.ai_model ?? null,
      is_published: Boolean(q.is_published),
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
            Question Review, Approval &amp; Bulk Publishing
          </h1>
          <p className="text-sm text-[#475569]">
            Inspect pending AI-generated or draft questions, edit prompts/answers, approve or reject
            with reason, and bulk publish approved questions cleanly.
          </p>
        </div>

        <QuestionReviewClient
          regulations={regsRes.data ?? []}
          branches={branchesRes.data ?? []}
          subjects={subjectsRes.data ?? []}
          units={unitsRes.data ?? []}
          questions={questions}
        />
      </div>
    </DashboardShell>
  );
}
