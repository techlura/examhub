import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, RotateCcw } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function ArrearPrepPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.branch_id || !session.profile?.regulation_id) {
    redirect("/onboarding");
  }

  const data = await getStudentDashboardData(session);
  const ent = session.entitlements;
  const arrearExams = data.branchPaidTests.filter((e) => e.test_category === "arrear_prep");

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
        <Card>
          <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Badge className="mb-2 gap-1">
                <RotateCcw className="h-3.5 w-3.5" /> Arrear Preparation
              </Badge>
              <CardTitle className="text-2xl">
                {session.branch?.code} Arrear Revision &amp; Subject Mocks
              </CardTitle>
              <CardDescription>
                Focused unit revision, mistake-based practice, and full-subject mock exams included
                in Quarterly (₹249) and Annual (₹799) plans.
              </CardDescription>
            </div>
            {!ent.canAccessArrearPrep && (
              <Button asChild size="sm">
                <Link href="/billing">Unlock Arrear Prep (₹249+)</Link>
              </Button>
            )}
          </CardHeader>
        </Card>

        {data.weakTopics.length > 0 && (
          <Card className="border-amber-200 bg-amber-50/50">
            <CardHeader>
              <CardTitle className="text-base">Mistake-Based Revision Targets</CardTitle>
              <CardDescription>
                Subjects below 60% accuracy in your previous attempts: {data.weakTopics.join(", ")}
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {arrearExams.map((exam) => (
            <Card key={exam.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">Arrear Prep</Badge>
                  <Badge variant={ent.canAccessArrearPrep ? "success" : "warning"}>
                    {ent.canAccessArrearPrep ? "Unlocked" : "Quarterly / Annual"}
                  </Badge>
                </div>
                <CardTitle className="pt-1 text-base">{exam.title}</CardTitle>
                <CardDescription>{exam.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                <span className="text-xs text-[#475569]">
                  {exam.total_questions} Qs • {exam.duration_minutes} mins
                </span>
                {ent.canAccessArrearPrep ? (
                  <Button asChild size="sm">
                    <Link href={`/exams/${exam.id}`}>Start Arrear Mock</Link>
                  </Button>
                ) : (
                  <Button asChild size="sm" variant="outline">
                    <Link href="/billing">
                      <Lock className="h-3.5 w-3.5" /> Upgrade
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
