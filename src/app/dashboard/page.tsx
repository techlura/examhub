import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Flame,
  GraduationCap,
  Layers,
  Lock,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentIntelligenceBundle } from "@/lib/data/student-intelligence-loader";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ScoreTrendChart } from "@/components/analytics/performance-charts";
import { formatDateTime } from "@/lib/utils";

export default async function StudentDashboardPage() {
  const session = await requireAuthenticatedSession();
  if (session.dbError) {
    if (session.roleVerified && session.isAdmin) {
      return (
        <DashboardShell
          userName={session.profile?.full_name || "Admin"}
          userEmail={session.email}
          studentCategory={session.profile?.student_category ?? null}
          isAdmin={true}
          hasPremium={false}
        >
          <AdminDbErrorCard error={session.dbError} />
        </DashboardShell>
      );
    }

    return (
      <DashboardShell
        userName={session.profile?.full_name || "Student"}
        userEmail={session.email}
        studentCategory={session.profile?.student_category ?? null}
        isAdmin={false}
        hasPremium={false}
      >
        <Card className="border-amber-200 bg-[#FFFFFF]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-[#172033]">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Service Temporarily Unavailable
            </CardTitle>
            <CardDescription>
              We could not load your student dashboard right now. Please try again shortly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/dashboard">Retry</Link>
            </Button>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  if (!session.profile?.student_category) {
    redirect("/onboarding");
  }

  const category = session.profile.student_category;
  // Require first-time academic branch & regulation setup for Anna University college students
  if (category === "college" && (!session.profile.branch_id || !session.profile.regulation_id)) {
    redirect("/onboarding");
  }

  const bundle = await getStudentIntelligenceBundle(session);
  const data = bundle.dashboard;
  const { report, recommendations, recommendedExams, achievements, revisionItems } = bundle;
  const studyMinutes = Math.round(report.kpis.totalStudyTimeSeconds / 60);
  const pendingRevisionCount = revisionItems.filter(
    (item) => item.revisionStatus !== "mastered"
  ).length;
  const unlockedAchievementCount = achievements.filter((a) => a.unlocked).length;
  const ent = session.entitlements;
  const hasPaidPlan = ent.hasActivePro || ent.hasActivePlacement;

  const activeSub = data.activeSubscriptions.find((s) => s.status === "active");
  const branchCode = session.branch?.code || null;
  const regCode = session.regulation?.code || null;
  const academicBadge =
    category === "college" && branchCode && regCode
      ? `${branchCode} • ${regCode} • Sem ${session.profile.current_semester || 1}`
      : category === "school"
        ? `Class ${session.schoolProfile?.class_level || 10}`
        : null;

  const planBadge = ent.hasActivePro
    ? activeSub?.plan_name || "Pro Plan"
    : ent.hasActivePlacement
      ? "Placement Pack"
      : "Free Plan";

  const trendData = [...data.results]
    .slice(0, 6)
    .reverse()
    .map((r, idx) => ({
      label: `Test ${idx + 1}`,
      percentage: r.percentage,
    }));

  const currentSemSubjects = data.branchSubjects.filter(
    (s) => s.semester_number === session.profile?.current_semester
  );

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={category}
      isAdmin={session.isAdmin}
      hasPremium={hasPaidPlan}
      academicBadge={academicBadge}
      planBadge={planBadge}
    >
      <div className="space-y-6">
        {/* Subscription Expiry Renewal Notice */}
        {ent.hasExpiredSubscription && !hasPaidPlan && (
          <Card className="border-amber-300 bg-amber-50/70">
            <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
                <div>
                  <p className="font-bold">Your paid subscription has expired.</p>
                  <p className="text-xs">
                    Your 4 Free Branch Sample Tests and previous exam history remain accessible.
                    Renew your plan to unlock the full branch test bank again.
                  </p>
                </div>
              </div>
              <Button asChild size="sm">
                <Link href="/billing">Renew Plan</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Welcome & Academic Profile Card */}
        <Card className="border-[#E2E8F0] bg-[#FFFFFF]">
          <CardContent className="flex flex-col justify-between gap-5 p-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="gap-1.5 px-3 py-1">
                  {category === "college" ? (
                    <>
                      <Building2 className="h-3.5 w-3.5" />
                      {session.profile.university || "Anna University"} •{" "}
                      {session.profile.degree || session.branch?.degree} {branchCode} •{" "}
                      {session.regulation?.name || regCode} • Semester{" "}
                      {session.profile.current_semester || 1}
                    </>
                  ) : (
                    <>
                      <GraduationCap className="h-3.5 w-3.5" /> School Mode • Class{" "}
                      {session.schoolProfile?.class_level ?? 10}
                    </>
                  )}
                </Badge>
                <Badge variant={hasPaidPlan ? "success" : "secondary"}>{planBadge}</Badge>
              </div>
              <h1 className="text-2xl font-extrabold text-[#172033] sm:text-3xl">
                Welcome back, {session.profile.full_name}
              </h1>
              <p className="max-w-2xl text-sm text-[#475569]">
                {category === "college"
                  ? `Your dashboard is personalized for ${session.branch?.name || branchCode} (${regCode}). Take your 4 free branch sample tests or explore unit, subject, and placement practice.`
                  : "Pick a subject to practise chapter questions or start a timed mock exam."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button asChild>
                <Link href={category === "college" ? "/branch" : "/school"}>
                  {category === "college" ? "Open My Branch" : "Open School Hub"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/profile">Update Semester / Branch</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Subscription Status + Placement Pack Note */}
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="border-blue-200 bg-[#EFF6FF]/60 lg:col-span-8">
            <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  <Layers className="h-4 w-4" /> Quick Study Launch
                </p>
                <h2 className="text-lg font-bold text-[#172033]">
                  {category === "college"
                    ? `Semester ${session.profile.current_semester || 1} & Unit-Wise Practice`
                    : "Chapter-Wise Practice Quiz"}
                </h2>
                <p className="text-sm text-[#475569]">
                  {currentSemSubjects.length > 0
                    ? `${currentSemSubjects.length} verified subject(s) loaded for Semester ${session.profile.current_semester}.`
                    : "Browse verified subjects, unit notes, formulas, and practice tests."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <Link href={category === "college" ? "/unit-practice" : "/school"}>
                    Unit Practice
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href="/subjects">View Syllabus</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-6">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#475569]">
                  <CreditCard className="h-4 w-4 text-[#2563EB]" /> Current Plan
                </p>
                <p className="mt-1.5 text-lg font-extrabold text-[#172033]">{planBadge}</p>
                <p className="mt-0.5 text-xs text-[#475569]">
                  {activeSub?.expires_at
                    ? `Expires on ${formatDateTime(activeSub.expires_at)}`
                    : ent.hasActivePro
                      ? "Full Branch Question Bank Unlocked"
                      : "4 Free Branch Sample Tests Included"}
                </p>
              </div>
              <Button asChild variant={ent.hasActivePro ? "outline" : "default"} size="sm">
                <Link href="/billing">
                  {ent.hasActivePro ? "Manage Subscription" : "Upgrade Plan (₹99+)"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Phase 6 Intelligence KPI Strip (Real Supabase Activity Only) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569]">Tests Attempted</p>
              <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                {report.kpis.totalTestsAttempted}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569]">Questions Answered</p>
              <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                {report.kpis.totalQuestionsAnswered}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569]">Overall Accuracy</p>
              <p className="mt-1 text-2xl font-extrabold text-[#2563EB]">
                {report.kpis.overallAccuracyPercentage}%
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569]">Average Score</p>
              <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">
                {report.kpis.averageTestScore}%
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569]">Study Time</p>
              <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                {studyMinutes} min
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="flex items-center gap-1 text-xs font-medium text-[#475569]">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                Learning Streak
              </p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">
                {report.kpis.currentLearningStreak}d
              </p>
              <p className="text-[11px] text-[#475569]">
                Best: {report.kpis.bestLearningStreak} days
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recommended For You + Smart Learning Tools */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#2563EB]" />
                  Recommended For You
                </CardTitle>
                <CardDescription>
                  Personalized next steps, weak-topic drills, and unlocked examinations for your
                  plan
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/performance">Full Analytics</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">{rec.badge}</Badge>
                      <p className="text-sm font-bold text-[#172033]">{rec.title}</p>
                    </div>
                    <p className="text-xs text-[#475569]">{rec.reason}</p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="shrink-0">
                    <Link href={rec.href}>{rec.actionLabel}</Link>
                  </Button>
                </div>
              ))}

              {recommendedExams.length > 0 && (
                <div className="pt-2">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Ready to Attempt (Entitled Tests)
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {recommendedExams.slice(0, 4).map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#172033]">{ex.title}</p>
                          <p className="text-[11px] text-[#475569]">
                            {ex.total_questions} Qs • {ex.duration_minutes} mins
                          </p>
                        </div>
                        <Button asChild size="sm" className="shrink-0">
                          <Link href={`/exams/${ex.id}`}>Start</Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="text-base">Smart Revision &amp; Milestones</CardTitle>
              <CardDescription>
                Revision queue, study planner &amp; unlocked achievements
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#172033]">
                    <RotateCcw className="h-3.5 w-3.5 text-[#2563EB]" /> Revision Queue
                  </span>
                  <Badge variant={pendingRevisionCount > 0 ? "warning" : "success"}>
                    {pendingRevisionCount} pending
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#475569]">
                  Incorrect, unanswered, and bookmarked questions ready to master.
                </p>
                <Button asChild size="sm" variant="outline" className="mt-2.5 w-full">
                  <Link href="/revision">Open Revision Centre</Link>
                </Button>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#172033]">
                    <CalendarCheck2 className="h-3.5 w-3.5 text-[#2563EB]" /> Study Planner
                  </span>
                  <Badge variant="outline">Goals</Badge>
                </div>
                <p className="mt-1 text-xs text-[#475569]">
                  Plan daily/weekly subject goals and log completed study sessions.
                </p>
                <Button asChild size="sm" variant="outline" className="mt-2.5 w-full">
                  <Link href="/study-planner">Open Study Planner</Link>
                </Button>
              </div>

              <div className="rounded-xl border border-blue-200 bg-[#EFF6FF]/60 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#172033]">
                    <Award className="h-3.5 w-3.5 text-[#2563EB]" /> Achievements
                  </span>
                  <Badge variant="default">
                    {unlockedAchievementCount}/{achievements.length}
                  </Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {achievements
                    .filter((a) => a.unlocked)
                    .slice(0, 4)
                    .map((a) => (
                      <Badge key={a.code} variant="success" className="text-[10px]">
                        {a.title}
                      </Badge>
                    ))}
                  {unlockedAchievementCount === 0 && (
                    <span className="text-[11px] text-[#475569]">
                      Complete your first test to unlock badges.
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 4 Free Branch Sample Tests (Strictly Branch Filtered) */}
        {category === "college" && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-[#2563EB]" />
                  Your {branchCode} Free Sample Tests (4 Included)
                </CardTitle>
                <CardDescription>
                  10 distinct MCQs • 15 minutes • Instant explanations • Tailored strictly for{" "}
                  {branchCode}
                </CardDescription>
              </div>
              <Badge variant="success">Free Plan • ₹0</Badge>
            </CardHeader>
            <CardContent>
              {data.freeBranchTests.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No free sample tests found for this branch"
                  description="Check your branch selection in Profile or ask an admin to publish branch free tests."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {data.freeBranchTests.map((test, idx) => (
                    <div
                      key={test.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <Badge>Free Test #{idx + 1}</Badge>
                          <span className="text-xs font-medium text-[#475569]">
                            {test.total_questions} Qs • {test.duration_minutes} mins
                          </span>
                        </div>
                        <p className="pt-1 font-bold text-[#172033]">{test.title}</p>
                        <p className="text-xs text-[#475569]">{test.description}</p>
                      </div>
                      <Button asChild size="sm" className="w-fit">
                        <Link href={`/exams/${test.id}`}>Start Free Test</Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Locked / Unlocked Paid Branch Test Library Preview */}
        {category === "college" && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-[#2563EB]" />
                  {branchCode} Premium Test Library
                </CardTitle>
                <CardDescription>
                  Unit-wise, Subject-wise, Numerical, Semester Model &amp; Arrear Tests
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/branch">Browse Full Library</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.branchPaidTests.length === 0 ? (
                <p className="text-sm text-[#475569]">
                  Explore Unit Practice &amp; Topic Practice to generate tests from your branch
                  question bank.
                </p>
              ) : (
                data.branchPaidTests.slice(0, 4).map((exam) => (
                  <div
                    key={exam.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[#172033]">{exam.title}</p>
                        <Badge variant="outline" className="capitalize">
                          {exam.test_category.replace("_", " ")}
                        </Badge>
                        <Badge variant={exam.has_access ? "success" : "warning"}>
                          {exam.has_access ? "Unlocked" : "Paid Plan"}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#475569]">
                        {exam.total_questions} Questions • {exam.duration_minutes} mins
                      </p>
                    </div>
                    {exam.has_access ? (
                      <Button asChild size="sm">
                        <Link href={`/exams/${exam.id}`}>Start Test</Link>
                      </Button>
                    ) : (
                      <Button asChild size="sm" variant="outline">
                        <Link href="/billing">
                          <Lock className="h-3.5 w-3.5" /> Upgrade to Unlock
                        </Link>
                      </Button>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}

        {/* Performance Summary + Recent Results */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Overall Performance</CardTitle>
              <CardDescription>Completed tests, average score &amp; weak units</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
                  <CheckCircle2 className="mx-auto h-4 w-4 text-[#2563EB]" />
                  <p className="mt-1 text-xl font-extrabold text-[#172033]">
                    {data.stats.totalCompleted}
                  </p>
                  <p className="text-[11px] font-medium text-[#475569]">Completed</p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
                  <Target className="mx-auto h-4 w-4 text-[#16A34A]" />
                  <p className="mt-1 text-xl font-extrabold text-[#172033]">
                    {data.stats.averagePercentage}%
                  </p>
                  <p className="text-[11px] font-medium text-[#475569]">Average</p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
                  <Award className="mx-auto h-4 w-4 text-amber-600" />
                  <p className="mt-1 text-xl font-extrabold text-[#172033]">
                    {data.stats.highestScore}%
                  </p>
                  <p className="text-[11px] font-medium text-[#475569]">Best Score</p>
                </div>
              </div>
              <ScoreTrendChart data={trendData} />
              <div className="grid gap-2 sm:grid-cols-2">
                {report.strongSubjects.length > 0 && (
                  <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-900">
                    <strong>Strong Subjects:</strong>{" "}
                    {report.strongSubjects.map((s) => `${s.name} (${s.accuracy}%)`).join(", ")}
                  </div>
                )}
                {(report.weakSubjects.length > 0 || report.weakTopics.length > 0) && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>Needs Focus:</strong>{" "}
                    {[...report.weakSubjects, ...report.weakTopics]
                      .slice(0, 3)
                      .map((w) => `${w.name} (${w.accuracy}%)`)
                      .join(", ")}
                  </div>
                )}
              </div>
              {report.unitStats.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                  <p className="font-bold text-[#172033]">Recent Unit Accuracy</p>
                  {report.unitStats.slice(0, 3).map((u) => (
                    <div key={u.id} className="flex items-center justify-between text-[#475569]">
                      <span className="truncate pr-2">{u.name}</span>
                      <span className="font-semibold text-[#172033]">
                        {u.accuracy}% ({u.classification})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Attempts &amp; Results</CardTitle>
                <CardDescription>
                  History remains preserved even if you change branch or regulation
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/results">All Results</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {data.results.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="No attempts yet"
                  description="Start one of your 4 Free Branch Sample Tests above to view detailed results."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                        <th className="py-2 pr-3">Exam</th>
                        <th className="py-2 pr-3">Marks</th>
                        <th className="py-2 pr-3">Score</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {data.results.slice(0, 5).map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 font-semibold text-[#172033]">
                            {r.exam_title}
                            <p className="text-[11px] font-normal text-[#475569]">
                              {formatDateTime(r.evaluated_at)}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3 text-[#475569]">
                            {r.obtained_marks} / {r.total_marks}
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge variant={r.percentage >= 60 ? "success" : "warning"}>
                              {r.percentage}%
                            </Badge>
                          </td>
                          <td className="py-2.5 text-right">
                            <Button asChild size="sm" variant="ghost">
                              <Link href={`/results/${r.attempt_id}`}>Review</Link>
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

        {/* Placement Pack Quick Callout */}
        {category === "college" && (
          <Card className="border-[#E2E8F0]">
            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-[#172033]">
                    Placement Preparation Pack (Separate Product – ₹199)
                  </p>
                  <p className="text-xs text-[#475569]">
                    Aptitude, Logical Reasoning, Verbal, Coding Challenges, DBMS/OS/CN Interviews &amp;
                    Company-Style Mocks.
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/college">Open Placement Prep</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
