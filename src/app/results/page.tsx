import Link from "next/link";
import { redirect } from "next/navigation";
import { FileCheck2 } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { canAccessExamTier } from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime, formatDuration } from "@/lib/utils";

export default async function ResultsHistoryPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const data = await getStudentDashboardData(session);
  const hasPremium = canAccessExamTier("premium", session.productGrants);

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={hasPremium}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Results &amp; Attempt History</h1>
          <p className="text-sm text-slate-500">
            Review marks, accuracy, time taken, and question-by-question explanations.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Completed Examinations</CardTitle>
            <CardDescription>
              {hasPremium
                ? "Full examination history unlocked"
                : "Showing your recent results (upgrade for unlimited full history)"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.results.length === 0 ? (
              <EmptyState
                icon={FileCheck2}
                title="No results yet"
                description="Complete a practice test or mock examination to view your report card."
                action={
                  <Button asChild size="sm">
                    <Link href="/dashboard/practice">Start Practice</Link>
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Examination</th>
                      <th className="py-3 pr-4">Score</th>
                      <th className="py-3 pr-4">Percentage</th>
                      <th className="py-3 pr-4">Time Taken</th>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(hasPremium ? data.results : data.results.slice(0, 5)).map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4 font-medium text-slate-900">{r.exam_title}</td>
                        <td className="py-3 pr-4">
                          {r.obtained_marks} / {r.total_marks}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={r.percentage >= 60 ? "success" : "warning"}>
                            {r.percentage}%
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 text-slate-600">
                          {formatDuration(r.time_taken_seconds)}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500">
                          {formatDateTime(r.evaluated_at)}
                        </td>
                        <td className="py-3 text-right">
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/results/${r.attempt_id}`}>Review Answers</Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
