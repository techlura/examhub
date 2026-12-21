import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { AcademicAdminClient } from "@/components/admin/academic-admin-client";

export default async function AdminAcademicPage() {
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

  const [regsRes, branchesRes] = await Promise.all([
    admin.from("examhub_regulations").select("*").order("sort_order"),
    admin.from("examhub_branches").select("*").order("sort_order"),
  ]);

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
          <h1 className="text-2xl font-extrabold text-[#172033]">
            Regulations, Branches &amp; Semesters
          </h1>
          <p className="text-sm text-[#475569]">
            Manage Anna University regulations, activate additional B.E./B.Tech. branches, and
            initialize semesters.
          </p>
        </div>
        <AcademicAdminClient
          regulations={regsRes.data ?? []}
          branches={branchesRes.data ?? []}
        />
      </div>
    </DashboardShell>
  );
}
