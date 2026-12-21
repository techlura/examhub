import Link from "next/link";
import { ArrowLeft, Award, BarChart3, Flame, Target, TrendingUp } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentIntelligenceBundle } from "@/lib/data/student-intelligence-loader";
import { PERFORMANCE_THRESHOLDS, type MasteryClassification } from "@/lib/analytics/student-intelligence";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  AnswerBreakdownChart,
  DifficultyAccuracyChart,
  ScoreTrendChart,
  SubjectAccuracyChart,
  WeeklyActivityChart,
} from "@/components/analytics/performance-charts";
import { AiAssistantCard } from "@/components/student/ai-assistant-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

function classificationVariant(
  cls: MasteryClassification
): "success" | "default" | "warning" | "destructive" | "secondary" {
  switch (cls) {
    case "Strong":
      return "success";
    case "Improving":
      return "default";
    case "Needs Practice":
      return "warning";
    case "Weak":
      return "destructive";
    default:
      return "secondary";
  }
}

export default async function PerformancePage() {
  const session = await requireAuthenticatedSession();
  const { dashboard, report, achievements } = await getStudentIntelligenceBundle(session);

  const trendData = [...dashboard.results]
    .reverse()
    .map((r, i) => ({
      label: `#${i + 1}`,
      percentage: r.percentage,
    }));

  const subjectChartData =
    report.subjectStats.length > 0
      ? report.subjectStats.map((s) => ({
          subject: (s.code || s.name).slice(0, 14),
          accuracy: s.accuracy,
        }))
      : dashboard.subjectPerformance.map((s) => ({
          subject: s.subject.slice(0, 14),
          accuracy: s.accuracy,
        }));

  const studyMinutes = Math.round(report.kpis.totalStudyTimeSeconds / 60);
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
              <BarChart3 className="h-5 w-5 text-[#2563EB]" />
              <h1 className="text-2xl font-extrabold text-[#172033] dark:text-white">
                Performance Analytics
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
              Comprehensive breakdown of test accuracy, subject mastery, unit/topic trends, and
              weak-area classification from real completed attempts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/revision">
              <Button variant="outline" size="sm">
                Open Revision Centre
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Dashboard
              </Button>
            </Link>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
                Tests Attempted
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#172033] dark:text-white">
                {report.kpis.totalTestsAttempted}
              </p>
            </CardContent>
          </Card>
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
                Questions Answered
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#172033] dark:text-white">
                {report.kpis.totalQuestionsAnswered}
              </p>
            </CardContent>
          </Card>
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
                Overall Accuracy
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#2563EB]">
                {report.kpis.overallAccuracyPercentage}%
              </p>
            </CardContent>
          </Card>
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
                Average Score
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">
                {report.kpis.averageTestScore}%
              </p>
            </CardContent>
          </Card>
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569] dark:text-slate-400">Study Time</p>
              <p className="mt-1 text-2xl font-extrabold text-[#172033] dark:text-white">
                {studyMinutes} min
              </p>
            </CardContent>
          </Card>
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="pt-5">
              <p className="flex items-center gap-1 text-xs font-medium text-[#475569] dark:text-slate-400">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                Learning Streak
              </p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">
                {report.kpis.currentLearningStreak}d
              </p>
              <p className="text-[11px] text-[#475569] dark:text-slate-400">
                Best: {report.kpis.bestLearningStreak} days
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 1 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base">Overall Performance & Score Progression</CardTitle>
              <CardDescription>Attempt-by-attempt percentage across completed tests</CardDescription>
            </CardHeader>
            <CardContent>
              <ScoreTrendChart data={trendData} />
            </CardContent>
          </Card>

          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base">Subject-Wise Accuracy (%)</CardTitle>
              <CardDescription>Accuracy comparison across practiced subjects</CardDescription>
            </CardHeader>
            <CardContent>
              <SubjectAccuracyChart data={subjectChartData} />
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base">Weekly Learning Activity (7 Days)</CardTitle>
              <CardDescription>Questions answered & tests completed per day</CardDescription>
            </CardHeader>
            <CardContent>
              <WeeklyActivityChart data={report.weeklyActivity} />
            </CardContent>
          </Card>

          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base">Correct vs Incorrect vs Skipped</CardTitle>
              <CardDescription>Overall question response quality</CardDescription>
            </CardHeader>
            <CardContent>
              <AnswerBreakdownChart
                correct={report.kpis.totalCorrect}
                incorrect={report.kpis.totalIncorrect}
                skipped={report.kpis.totalSkipped}
              />
            </CardContent>
          </Card>

          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base">Difficulty-Wise Accuracy</CardTitle>
              <CardDescription>Easy vs Medium vs Hard accuracy</CardDescription>
            </CardHeader>
            <CardContent>
              <DifficultyAccuracyChart data={report.difficultyStats} />
            </CardContent>
          </Card>
        </div>

        {/* Classification Thresholds Explanation */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs text-[#475569] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <span className="font-bold text-[#172033] dark:text-slate-100">
            Smart Mastery Classification Rules:{" "}
          </span>
          Strong ≥ {PERFORMANCE_THRESHOLDS.strongAccuracy}% accuracy • Improving ≥{" "}
          {PERFORMANCE_THRESHOLDS.improvingAccuracy}% accuracy or +{PERFORMANCE_THRESHOLDS.improvingTrendDelta}%
          upward trend across recent answers • Needs Practice ≥{" "}
          {PERFORMANCE_THRESHOLDS.needsPracticeAccuracy}% • Weak &lt;{" "}
          {PERFORMANCE_THRESHOLDS.needsPracticeAccuracy}% • Topics with fewer than{" "}
          {PERFORMANCE_THRESHOLDS.minAnsweredForClassification} answered questions remain{" "}
          <strong>Insufficient Data</strong> to avoid misleading signals.
        </div>

        {/* Strong vs Weak Areas */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-[#16A34A]" />
                Strong Areas ({report.strongSubjects.length + report.strongTopics.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {report.strongSubjects.length === 0 && report.strongTopics.length === 0 ? (
                <p className="text-sm text-[#475569] dark:text-slate-400">
                  Answer at least {PERFORMANCE_THRESHOLDS.minAnsweredForClassification} questions in a
                  subject or topic at ≥ {PERFORMANCE_THRESHOLDS.strongAccuracy}% accuracy to earn Strong
                  status.
                </p>
              ) : (
                [...report.strongSubjects, ...report.strongTopics].slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50/70 px-3 py-2 text-sm dark:border-green-900/50 dark:bg-green-950/20"
                  >
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {item.name}
                    </span>
                    <Badge variant="success">
                      {item.accuracy}% ({item.answeredCount} Qs)
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4 text-amber-600" />
                Areas Needing Practice ({report.weakSubjects.length + report.weakTopics.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {report.weakSubjects.length === 0 && report.weakTopics.length === 0 ? (
                <p className="text-sm text-[#475569] dark:text-slate-400">
                  No weak subjects or topics detected yet. Keep practicing to monitor mastery.
                </p>
              ) : (
                [...report.weakTopics, ...report.weakSubjects].slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-sm dark:border-amber-900/50 dark:bg-amber-950/20"
                  >
                    <div>
                      <p className="font-medium text-[#172033] dark:text-slate-100">{item.name}</p>
                      <p className="text-xs text-[#475569] dark:text-slate-400">
                        {item.incorrectCount} incorrect of {item.answeredCount} answered
                      </p>
                    </div>
                    <Badge variant={classificationVariant(item.classification)}>
                      {item.classification} ({item.accuracy}%)
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Unit & Topic Detailed Breakdown */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base">Unit-Wise Mastery Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              {report.unitStats.length === 0 ? (
                <p className="text-sm text-[#475569] dark:text-slate-400">
                  Complete unit-tagged questions to unlock unit-by-unit accuracy breakdown.
                </p>
              ) : (
                <div className="space-y-2">
                  {report.unitStats.slice(0, 12).map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm dark:border-slate-800"
                    >
                      <div>
                        <p className="font-semibold text-[#172033] dark:text-slate-100">{u.name}</p>
                        <p className="text-xs text-[#475569] dark:text-slate-400">
                          {u.correctCount}/{u.answeredCount} correct • Trend{" "}
                          {u.trendDelta >= 0 ? `+${u.trendDelta}%` : `${u.trendDelta}%`}
                        </p>
                      </div>
                      <Badge variant={classificationVariant(u.classification)}>
                        {u.classification} ({u.accuracy}%)
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base">Topic Improvement Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {report.topicStats.length === 0 ? (
                <p className="text-sm text-[#475569] dark:text-slate-400">
                  Topic-level trends appear once you practice topic-tagged questions.
                </p>
              ) : (
                <div className="space-y-2">
                  {report.topicStats.slice(0, 12).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm dark:border-slate-800"
                    >
                      <div>
                        <p className="font-semibold text-[#172033] dark:text-slate-100">{t.name}</p>
                        <p className="text-xs text-[#475569] dark:text-slate-400">
                          {t.correctCount}/{t.answeredCount} correct • Trend{" "}
                          {t.trendDelta >= 0 ? `+${t.trendDelta}%` : `${t.trendDelta}%`}
                        </p>
                      </div>
                      <Badge variant={classificationVariant(t.classification)}>
                        {t.classification} ({t.accuracy}%)
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Achievements */}
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-5 w-5 text-[#2563EB]" />
              Learning Achievements ({achievements.filter((a) => a.unlocked).length} /{" "}
              {achievements.length})
            </CardTitle>
            <CardDescription>
              Milestones unlock strictly when verified learning activity meets each target.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {achievements.map((a) => (
              <div
                key={a.code}
                className={`rounded-xl border p-3.5 text-sm ${
                  a.unlocked
                    ? "border-blue-200 bg-[#EFF6FF] dark:border-blue-900/50 dark:bg-blue-950/30"
                    : "border-[#E2E8F0] bg-[#F8FAFC] opacity-75 dark:border-slate-800 dark:bg-slate-950"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#172033] dark:text-slate-100">{a.title}</span>
                  <Badge variant={a.unlocked ? "success" : "secondary"}>
                    {a.unlocked ? "Unlocked" : "Locked"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">{a.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* AI Learning Assistant */}
        <AiAssistantCard
          subjects={subjects.map((s) => ({
            id: s.id,
            name: s.name,
            subject_code: s.subject_code,
          }))}
          defaultMode="suggest_revision"
        />

        {/* Test Score History */}
        <Card className="dark:border-slate-800 dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-base">Test Score History</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.results.length === 0 ? (
              <p className="text-sm text-[#475569] dark:text-slate-400">
                No completed examinations yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569] dark:border-slate-800 dark:text-slate-400">
                    <tr>
                      <th className="py-2.5 pr-4">Examination</th>
                      <th className="py-2.5 pr-4">Score</th>
                      <th className="py-2.5 pr-4">Accuracy</th>
                      <th className="py-2.5 pr-4">Time Taken</th>
                      <th className="py-2.5 text-right">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {dashboard.results.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-4 font-medium text-[#172033] dark:text-slate-100">
                          {r.exam_title}
                        </td>
                        <td className="py-2.5 pr-4">
                          {r.obtained_marks}/{r.total_marks} ({r.percentage}%)
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-[#475569] dark:text-slate-300">
                          {r.correct_count}C / {r.incorrect_count}W / {r.unanswered_count}S
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-[#475569] dark:text-slate-300">
                          {Math.floor(r.time_taken_seconds / 60)}m {r.time_taken_seconds % 60}s
                        </td>
                        <td className="py-2.5 text-right">
                          <Link
                            href={`/results/${r.attempt_id}`}
                            className="font-semibold text-[#2563EB] hover:underline"
                          >
                            View
                          </Link>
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
