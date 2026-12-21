import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { StudentsAdminClient } from "@/components/admin/students-client";

export default async function AdminStudentsPage() {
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

  const [profilesRes, attemptsRes] = await Promise.all([
    admin.from("examhub_profiles").select("*").order("created_at", { ascending: false }).limit(200),
    admin.from("examhub_exam_attempts").select("user_id"),
  ]);

  const counts = new Map<string, number>();
  for (const a of attemptsRes.data ?? []) {
    counts.set(a.user_id, (counts.get(a.user_id) ?? 0) + 1);
  }

  const students = (profilesRes.data ?? []).map((p) => ({
    id: p.id,
    full_name: p.full_name,
    email: p.email,
    student_category: p.student_category,
    class_or_degree: p.class_or_degree,
    state: p.state,
    account_status: p.account_status,
    created_at: p.created_at,
    attempt_count: counts.get(p.id) ?? 0,
  }));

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
          <h1 className="text-2xl font-bold tracking-tight">Student Management</h1>
          <p className="text-sm text-slate-500">
            Search learners, filter by School/College category, and manage account status with audit
            logging.
          </p>
        </div>
        <StudentsAdminClient students={students} />
      </div>
    </DashboardShell>
  );
}
