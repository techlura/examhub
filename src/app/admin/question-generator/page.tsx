import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { getServerAiProviderConfig } from "@/lib/env";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { QuestionGeneratorClient } from "@/components/admin/question-generator-client";

export default async function AdminQuestionGeneratorPage() {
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

  const [regsRes, branchesRes, subjectsRes, unitsRes, topicsRes] = await Promise.all([
    admin.from("examhub_regulations").select("id, code, name").order("sort_order"),
    admin.from("examhub_branches").select("id, code, name").order("sort_order"),
    admin
      .from("examhub_subjects")
      .select("id, subject_code, name, regulation_id, branch_id, semester_number, verification_status")
      .not("branch_id", "is", null)
      .order("semester_number")
      .order("subject_code"),
    admin
      .from("examhub_units")
      .select("id, subject_id, unit_number, title")
      .order("unit_number"),
    admin
      .from("examhub_topics")
      .select("id, unit_id, subject_id, title")
      .order("sort_order"),
  ]);

  const aiCfg = getServerAiProviderConfig();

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
            AI Syllabus Question Generator
          </h1>
          <p className="text-sm text-[#475569]">
            Generate syllabus-grounded questions saved cleanly to the Pending Review queue.
            AI-generated items are never marked as Previous-Year Questions or published without
            human approval.
          </p>
        </div>

        <QuestionGeneratorClient
          aiConfigured={aiCfg.configured}
          aiProvider={aiCfg.provider}
          aiModel={aiCfg.model || null}
          regulations={regsRes.data ?? []}
          branches={branchesRes.data ?? []}
          subjects={subjectsRes.data ?? []}
          units={unitsRes.data ?? []}
          topics={topicsRes.data ?? []}
        />
      </div>
    </DashboardShell>
  );
}
