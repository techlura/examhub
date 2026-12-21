import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { CoverageAdminClient } from "@/components/admin/coverage-client";
import { buildContentCoverageReport } from "@/lib/admin/coverage";

export default async function AdminCoveragePage() {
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

  const [regsRes, branchesRes, subjectsRes, unitsRes, topicsRes, questionsRes] =
    await Promise.all([
      admin.from("examhub_regulations").select("id, code, name, is_active").order("sort_order"),
      admin
        .from("examhub_branches")
        .select("id, code, name, degree, is_active")
        .order("sort_order"),
      admin
        .from("examhub_subjects")
        .select(
          "id, slug, name, subject_code, mode, regulation_id, branch_id, semester_number, unit_count, syllabus_source, verification_status"
        )
        .order("semester_number")
        .order("name"),
      admin.from("examhub_units").select("id, subject_id, unit_number, title").order("unit_number"),
      admin.from("examhub_topics").select("id, unit_id, subject_id, title").order("sort_order"),
      admin
        .from("examhub_questions")
        .select("id, subject_id, unit_id, topic_id, source_type, verification_status, is_published"),
    ]);

  const report = buildContentCoverageReport({
    regulations: regsRes.data ?? [],
    branches: branchesRes.data ?? [],
    subjects: subjectsRes.data ?? [],
    units: unitsRes.data ?? [],
    topics: topicsRes.data ?? [],
    questions: questionsRes.data ?? [],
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
            Content &amp; Syllabus Coverage Dashboard
          </h1>
          <p className="text-sm text-[#475569]">
            Monitor verified question counts across Regulations, Branches, Semesters, Subjects,
            Units, and Topics against the 100-question subject target.
          </p>
        </div>
        <CoverageAdminClient report={report} />
      </div>
    </DashboardShell>
  );
}
