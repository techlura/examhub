import { redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { canAccessExamTier } from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { SchoolModeClient } from "@/components/modes/school-mode-client";

export default async function SchoolModePage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const data = await getStudentDashboardData(session);
  const schoolSubjects = data.subjects.filter((s) => s.mode === "school");
  const schoolExams = data.exams.filter((e) => e.mode === "school");
  const schoolResults = data.results.filter((r) => r.exam_mode === "school");
  const hasPremium = canAccessExamTier("premium", session.productGrants);

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={hasPremium}
    >
      <SchoolModeClient
        initialBoard={session.schoolProfile?.board ?? "CBSE"}
        initialClass={session.schoolProfile?.class_level ?? 10}
        subjects={schoolSubjects}
        chapters={data.chapters}
        exams={schoolExams}
        recentResults={schoolResults}
        hasPremium={hasPremium}
      />
    </DashboardShell>
  );
}
