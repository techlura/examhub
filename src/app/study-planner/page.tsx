import Link from "next/link";
import { ArrowLeft, CalendarCheck2 } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  StudyPlannerClient,
  type StudyPlanRow,
  type StudySessionRow,
} from "@/components/student/study-planner-client";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function StudyPlannerPage() {
  const session = await requireAuthenticatedSession();
  const dashboard = await getStudentDashboardData(session);

  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;

  let plans: StudyPlanRow[] = [];
  let sessions: StudySessionRow[] = [];
  let migrationMissing = false;

  if (db) {
    const [plansRes, sessionsRes] = await Promise.all([
      db
        .from("examhub_study_plans")
        .select("*")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false }),
      db
        .from("examhub_study_sessions")
        .select("*")
        .eq("user_id", session.userId)
        .order("planned_date", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

    if (plansRes.error?.message?.includes("does not exist") || sessionsRes.error?.message?.includes("does not exist")) {
      migrationMissing = true;
    } else {
      plans = (plansRes.data ?? []) as StudyPlanRow[];
      sessions = (sessionsRes.data ?? []) as StudySessionRow[];
    }
  }

  const subjects =
    dashboard.branchSubjects.length > 0 ? dashboard.branchSubjects : dashboard.subjects;

  const hasPaidPlan =
    session.entitlements.hasActivePro || session.entitlements.hasActivePlacement;
  const academicBadge =
    session.profile?.student_category === "college" && session.branch && session.regulation
      ? `${session.branch.code} • ${session.regulation.code} • Sem ${session.profile.current_semester || 1}`
      : null;

  return (
    <DashboardShell
      userName={session.profile?.full_name || "Student"}
      userEmail={session.email}
      studentCategory={session.profile?.student_category ?? "college"}
      isAdmin={session.isAdmin}
      hasPremium={hasPaidPlan}
      academicBadge={academicBadge}
      planBadge={hasPaidPlan ? "Paid Plan" : "Free Plan"}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="h-5 w-5 text-[#2563EB]" />
              <h1 className="text-2xl font-extrabold text-[#172033] dark:text-white">
                Personalized Study Planner
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
              Manage your daily goals, weekly targets, subject plans, and study blocks. All plans
              are private to your student account.
            </p>
          </div>
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <StudyPlannerClient
          initialPlans={plans}
          initialSessions={sessions}
          subjects={subjects}
          units={dashboard.units}
          topics={dashboard.topics}
          migrationMissing={migrationMissing}
        />
      </div>
    </DashboardShell>
  );
}
