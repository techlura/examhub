import { redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { CollegeModeClient } from "@/components/modes/college-mode-client";

export default async function CollegeModePage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const data = await getStudentDashboardData(session);
  // Keep Placement Pack isolated from semester branch-specific academic subjects
  const collegeSubjects = data.subjects.filter((s) => s.mode === "college" && !s.branch_id);
  const collegeExams = data.exams.filter(
    (e) => e.mode === "college" && (!e.branch_id || e.access_tier === "placement_pack")
  );
  const collegeResults = data.results.filter((r) => r.exam_mode === "college");
  const hasPlacementAccess =
    session.entitlements.canAccessPlacementPack || session.entitlements.hasActivePro;

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={hasPlacementAccess}
    >
      <CollegeModeClient
        subjects={collegeSubjects}
        chapters={data.chapters}
        exams={collegeExams}
        recentResults={collegeResults}
        weakTopics={data.weakTopics}
        hasPremiumOrPlacement={hasPlacementAccess}
      />
    </DashboardShell>
  );
}
