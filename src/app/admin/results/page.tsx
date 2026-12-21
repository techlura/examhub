import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { ResultsAdminClient } from "@/components/admin/results-client";

export default async function AdminResultsPage() {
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

  const { data: rawResults } = await admin
    .from("examhub_exam_results")
    .select(
      "id, attempt_id, user_id, total_marks, obtained_marks, percentage, evaluated_at, examhub_examinations(title, mode)"
    )
    .order("evaluated_at", { ascending: false })
    .limit(200);

  const userIds = Array.from(new Set((rawResults ?? []).map((r) => r.user_id)));
  const { data: profiles } =
    userIds.length > 0
      ? await admin.from("examhub_profiles").select("id, full_name, email").in("id", userIds)
      : { data: [] };

  const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const results = (rawResults ?? []).map((r) => {
    const p = profMap.get(r.user_id);
    const ex = Array.isArray(r.examhub_examinations)
      ? r.examhub_examinations[0]
      : r.examhub_examinations;
    return {
      id: r.id,
      attempt_id: r.attempt_id,
      student_name: p?.full_name || "Student",
      student_email: p?.email || "",
      exam_title: ex?.title || "Examination",
      exam_mode: ex?.mode || "school",
      obtained_marks: Number(r.obtained_marks),
      total_marks: Number(r.total_marks),
      percentage: Number(r.percentage),
      evaluated_at: r.evaluated_at,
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
          <h1 className="text-2xl font-bold tracking-tight">Result Management &amp; Export</h1>
          <p className="text-sm text-slate-500">
            Inspect student scores, review attempt breakdowns, and export CSV reports.
          </p>
        </div>
        <ResultsAdminClient results={results} />
      </div>
    </DashboardShell>
  );
}
