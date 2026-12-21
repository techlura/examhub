import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Lock } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { canAccessExamTier } from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default async function PracticeTestsPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const data = await getStudentDashboardData(session);
  const category = session.profile.student_category;
  const hasPremium = canAccessExamTier("premium", session.productGrants);

  const practiceExams = data.exams.filter(
    (e) => e.mode === category && ["practice", "topic_test", "daily_quiz"].includes(e.exam_kind)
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
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Practice Tests &amp; Daily Quizzes</h1>
            <p className="text-sm text-slate-500">
              Topic-focused practice drills tailored for {category === "school" ? "School" : "College"} Mode.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={category === "school" ? "/school" : "/college"}>
              Custom Topic Practice
            </Link>
          </Button>
        </div>

        {practiceExams.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No standalone practice tests found"
            description="Launch a custom chapter or topic drill directly from your School or College Hub."
            action={
              <Button asChild>
                <Link href={category === "school" ? "/school" : "/college"}>Open Hub</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {practiceExams.map((exam) => (
              <Card key={exam.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="capitalize">
                      {exam.exam_kind.replace("_", " ")}
                    </Badge>
                    <Badge variant={exam.access_tier === "free" ? "success" : "warning"}>
                      {exam.access_tier === "free" ? "Free" : "Premium"}
                    </Badge>
                  </div>
                  <CardTitle className="pt-2">{exam.title}</CardTitle>
                  <CardDescription>{exam.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-500">
                    {exam.total_questions} Qs • {exam.duration_minutes} mins
                  </span>
                  {exam.has_access ? (
                    <Button asChild size="sm">
                      <Link href={`/exams/${exam.id}`}>Start Practice</Link>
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
        )}
      </div>
    </DashboardShell>
  );
}
