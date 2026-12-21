import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Building2, Lock } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default async function MyBranchPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.branch_id || !session.profile?.regulation_id) {
    redirect("/onboarding");
  }

  const data = await getStudentDashboardData(session);
  const ent = session.entitlements;
  const branchCode = session.branch?.code || "";
  const regCode = session.regulation?.code || "";

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={ent.hasActivePro || ent.hasActivePlacement}
      academicBadge={`${branchCode} • ${regCode} • Sem ${session.profile.current_semester || 1}`}
      planBadge={ent.hasActivePro ? "Pro Plan" : ent.hasActivePlacement ? "Placement Pack" : "Free Plan"}
    >
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Badge className="mb-2 gap-1">
                <Building2 className="h-3.5 w-3.5" /> {session.profile.university || "Anna University"}
              </Badge>
              <CardTitle className="text-2xl">
                {session.branch?.degree} {session.branch?.name} ({branchCode})
              </CardTitle>
              <CardDescription>
                {session.regulation?.name} • Semester {session.profile.current_semester || 1}
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/profile">Change Branch / Regulation</Link>
            </Button>
          </CardHeader>
        </Card>

        {/* 4 Free Branch Sample Tests */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Free Plan Sample Tests ({branchCode} Only)</CardTitle>
              <Badge variant="success">4 Free Tests • ₹0</Badge>
            </div>
            <CardDescription>
              10 distinct questions per test • 15 minutes • Full answer explanations after submission.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {data.freeBranchTests.map((test, idx) => (
              <div
                key={test.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div>
                  <Badge className="mb-1.5">Sample Test #{idx + 1}</Badge>
                  <p className="font-bold text-[#172033]">{test.title}</p>
                  <p className="mt-1 text-xs text-[#475569]">{test.description}</p>
                </div>
                <Button asChild size="sm" className="w-fit">
                  <Link href={`/exams/${test.id}`}>Start Free Test</Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Paid Test Library Categories */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Complete {branchCode} Paid Test Library</CardTitle>
              <CardDescription>
                Topic-wise, Unit-wise, Subject-wise, Internal, Semester Model, Numerical, Coding,
                Arrear &amp; Grand Mock Exams
              </CardDescription>
            </div>
            {!ent.hasActivePro && (
              <Button asChild size="sm">
                <Link href="/billing">Unlock Full Bank (₹99+)</Link>
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {data.branchPaidTests.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Use Unit Practice or Topic Practice"
                description="Generate 10-question topic tests or 20-question unit tests directly from your verified branch syllabus."
                action={
                  <Button asChild size="sm">
                    <Link href="/unit-practice">Open Unit Practice</Link>
                  </Button>
                }
              />
            ) : (
              data.branchPaidTests.map((exam) => (
                <div
                  key={exam.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-[#172033]">{exam.title}</p>
                      <Badge variant="outline" className="capitalize">
                        {exam.test_category.replace("_", " ")}
                      </Badge>
                      <Badge variant={exam.has_access ? "success" : "warning"}>
                        {exam.has_access ? "Unlocked" : "Locked"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      {exam.total_questions} Qs • {exam.duration_minutes} mins
                    </p>
                  </div>
                  {exam.has_access ? (
                    <Button asChild size="sm">
                      <Link href={`/exams/${exam.id}`}>Start Exam</Link>
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline">
                      <Link href="/billing">
                        <Lock className="h-3.5 w-3.5" /> Upgrade
                      </Link>
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
