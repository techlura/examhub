import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardCheck, Lock } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { canAccessExamTier } from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default async function MockExaminationsPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const data = await getStudentDashboardData(session);
  const category = session.profile.student_category;
  const hasPremium = canAccessExamTier("premium", session.productGrants);

  const mockExams = data.exams.filter(
    (e) => e.mode === category && ["mock", "placement_test"].includes(e.exam_kind)
  );

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={category}
      isAdmin={session.isAdmin}
      hasPremium={hasPremium}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mock Examinations</h1>
          <p className="text-sm text-slate-500">
            Full-length timed simulations with server-enforced scoring and negative marking rules.
          </p>
        </div>

        {mockExams.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No mock examinations published yet"
            description="Check back soon or ask your administrator to publish new mock assessments."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mockExams.map((exam) => (
              <Card key={exam.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="capitalize">
                      {exam.exam_kind.replace("_", " ")}
                    </Badge>
                    <Badge variant={exam.access_tier === "free" ? "success" : "warning"}>
                      {exam.access_tier === "free"
                        ? "Free"
                        : exam.access_tier === "placement_pack"
                          ? "Placement Pack"
                          : "Premium"}
                    </Badge>
                  </div>
                  <CardTitle className="pt-2">{exam.title}</CardTitle>
                  <CardDescription>{exam.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="text-xs text-slate-500">
                    {exam.total_questions} Qs • {exam.duration_minutes} mins •{" "}
                    {exam.negative_marks_per_wrong > 0
                      ? `-${exam.negative_marks_per_wrong} wrong`
                      : "No negative marking"}
                  </div>
                  {exam.has_access ? (
                    <Button asChild size="sm">
                      <Link href={`/exams/${exam.id}`}>Begin Mock</Link>
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline">
                      <Link href="/billing">
                        <Lock className="h-3.5 w-3.5" /> Unlock
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
