import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import { getStudentIntelligenceBundle } from "@/lib/data/student-intelligence-loader";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RevisionClient } from "@/components/student/revision-client";
import { AiAssistantCard } from "@/components/student/ai-assistant-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function RevisionCentrePage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const resolvedParams = await searchParams;
  const rawFilter = resolvedParams?.filter;
  const initialCategory =
    rawFilter === "incorrect" ||
    rawFilter === "bookmarked" ||
    rawFilter === "unanswered" ||
    rawFilter === "mastered"
      ? rawFilter
      : "all";
  const session = await requireAuthenticatedSession();
  const bundle = await getStudentIntelligenceBundle(session);

  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
  const regsRes = db
    ? await db.from("examhub_regulations").select("id, code, name").eq("is_active", true).order("code")
    : { data: [] };

  const subjects =
    bundle.dashboard.branchSubjects.length > 0
      ? bundle.dashboard.branchSubjects
      : bundle.dashboard.subjects;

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
              <RotateCcw className="h-5 w-5 text-[#2563EB]" />
              <h1 className="text-2xl font-extrabold text-[#172033] dark:text-white">
                Smart Revision Centre
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
              Review previously incorrect, unanswered, and bookmarked questions across completed
              tests and master weak syllabus topics.
            </p>
          </div>
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <AiAssistantCard
          subjects={subjects.map((s) => ({
            id: s.id,
            name: s.name,
            subject_code: s.subject_code,
          }))}
          defaultMode="suggest_revision"
        />

        <RevisionClient
          initialItems={bundle.revisionItems}
          regulations={regsRes.data ?? []}
          subjects={subjects}
          units={bundle.dashboard.units}
          topics={bundle.dashboard.topics}
          weakTopics={bundle.report.weakTopics}
          phase6MigrationNeeded={bundle.phase6MigrationNeeded}
          initialCategory={initialCategory}
        />
      </div>
    </DashboardShell>
  );
}
