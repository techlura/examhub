import { redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TopicPracticeClient } from "@/components/anna/topic-practice-client";

export default async function TopicPracticePage({
  searchParams,
}: {
  searchParams: Promise<{ subjectId?: string }>;
}) {
  const { subjectId } = await searchParams;
  const session = await requireAuthenticatedSession();
  if (!session.profile?.branch_id || !session.profile?.regulation_id) {
    redirect("/onboarding");
  }

  const data = await getStudentDashboardData(session);
  const ent = session.entitlements;

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={ent.hasActivePro || ent.hasActivePlacement}
      academicBadge={`${session.branch?.code} • ${session.regulation?.code}`}
      planBadge={ent.hasActivePro ? "Pro Plan" : "Free Plan"}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">Topic-Wise Practice</h1>
          <p className="text-sm text-[#475569]">
            Practise 10 targeted questions per topic across Easy, Medium, and Hard difficulty levels.
          </p>
        </div>

        <TopicPracticeClient
          subjects={data.branchSubjects}
          units={data.units}
          topics={data.topics}
          initialSubjectId={subjectId}
          canAccessBranchBank={ent.canAccessBranchBank || session.isAdmin}
        />
      </div>
    </DashboardShell>
  );
}
