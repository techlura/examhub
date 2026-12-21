import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { ExaminationsAdminClient } from "@/components/admin/examinations-client";

export default async function AdminExaminationsPage() {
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

  const [regsRes, branchesRes, subjectsRes, unitsRes, topicsRes, examsRes, questionsRes] =
    await Promise.all([
      admin.from("examhub_regulations").select("id, code, name").order("sort_order"),
      admin.from("examhub_branches").select("id, code, name").order("sort_order"),
      admin
        .from("examhub_subjects")
        .select("id, name, subject_code, mode, regulation_id, branch_id, semester_number, verification_status")
        .order("semester_number")
        .order("name"),
      admin.from("examhub_units").select("id, subject_id, unit_number, title").order("unit_number"),
      admin.from("examhub_topics").select("id, unit_id, subject_id, title").order("sort_order"),
      admin.from("examhub_examinations").select("*").order("created_at", { ascending: false }),
      admin
        .from("examhub_questions")
        .select("id, mode, subject_id, unit_id, topic_id, difficulty, prompt, examhub_subjects(name, subject_code)")
        .eq("is_published", true)
        .in("verification_status", ["verified", "approved"])
        .eq("question_type", "mcq_single")
        .order("created_at", { ascending: false })
        .limit(400),
    ]);

  const questions = (questionsRes.data ?? []).map((q) => {
    const subj = Array.isArray(q.examhub_subjects) ? q.examhub_subjects[0] : q.examhub_subjects;
    return {
      id: q.id,
      mode: q.mode,
      subject_id: q.subject_id,
      unit_id: q.unit_id ?? null,
      topic_id: q.topic_id ?? null,
      difficulty: q.difficulty,
      prompt: q.prompt,
      subject_name: subj?.subject_code ? `${subj.subject_code} ${subj.name}` : subj?.name ?? "General",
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
            Examination Management &amp; Test Publishing
          </h1>
          <p className="text-sm text-[#475569]">
            Build Topic-wise, Unit-wise, Subject-wise, Internal, Semester Model, Numerical,
            Coding, Arrear, and Grand Mock examinations with strict branch &amp; plan access
            controls.
          </p>
        </div>
        <ExaminationsAdminClient
          regulations={regsRes.data ?? []}
          branches={branchesRes.data ?? []}
          subjects={subjectsRes.data ?? []}
          units={unitsRes.data ?? []}
          topics={topicsRes.data ?? []}
          exams={examsRes.data ?? []}
          questions={questions}
        />
      </div>
    </DashboardShell>
  );
}
