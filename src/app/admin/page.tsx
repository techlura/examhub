import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Download,
  FileQuestion,
  GraduationCap,
  IndianRupee,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { buildAdminIntelligenceReport } from "@/lib/analytics/admin-intelligence";
import { buildAdminRevenueReport } from "@/lib/analytics/revenue-intelligence";
import { buildGrowthAndFunnelReport } from "@/lib/analytics/growth-intelligence";
import { expireElapsedSubscriptions } from "@/lib/subscriptions/lifecycle";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import {
  AdminEngagementChart,
  MonthlyRevenueChart,
  PaymentApprovalTrendChart,
} from "@/components/analytics/performance-charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrencyINR } from "@/lib/utils";

export default async function AdminOverviewPage() {
  const session = await requireAdminSession();

  if (!session.roleVerified || !session.isAdmin) {
    redirect("/dashboard");
  }

  if (session.dbError) {
    return (
      <DashboardShell
        userName={session.profile?.full_name || "Administrator"}
        userEmail={session.email}
        studentCategory={session.profile?.student_category ?? null}
        isAdmin={true}
        hasPremium={true}
        section="admin"
      >
        <AdminDbErrorCard error={session.dbError} />
      </DashboardShell>
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  await expireElapsedSubscriptions(admin);

  const [
    profilesRes,
    examsRes,
    resultsRes,
    subsRes,
    pendingPayRes,
    allPaymentsRes,
    allSubsRes,
    attemptsIntelRes,
    resultsIntelRes,
    examsListRes,
    questionsIntelRes,
    allOrdersBiRes,
    refsBiRes,
    campsBiRes,
  ] = await Promise.all([
    admin.from("examhub_profiles").select("student_category, created_at"),
    admin.from("examhub_examinations").select("id", { count: "exact", head: true }),
    admin.from("examhub_exam_results").select("id", { count: "exact", head: true }),
    admin
      .from("examhub_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    admin
      .from("examhub_payments")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    admin
      .from("examhub_payments")
      .select(
        "id, user_id, order_id, amount_inr, status, created_at, verified_at, examhub_orders(plan_code_snapshot, plan_name_snapshot, examhub_plans(code, name))"
      )
      .order("created_at", { ascending: false })
      .limit(2000),
    admin
      .from("examhub_subscriptions")
      .select("id, user_id, status, starts_at, expires_at, examhub_plans(code, name)")
      .limit(2000),
    admin
      .from("examhub_exam_attempts")
      .select("id, user_id, examination_id, status, created_at, question_order")
      .order("created_at", { ascending: false })
      .limit(1000),
    admin
      .from("examhub_exam_results")
      .select("id, examination_id, user_id, correct_count, incorrect_count, percentage, evaluated_at, topic_breakdown")
      .order("evaluated_at", { ascending: false })
      .limit(1000),
    admin.from("examhub_examinations").select("id, title, mode"),
    admin.from("examhub_questions").select("id, is_published, source_type, verification_status"),
    admin
      .from("examhub_orders")
      .select(
        "id, user_id, amount_inr, original_amount_inr, discount_amount_inr, coupon_id, coupon_code_snapshot, campaign_id, status, created_at, plan_code_snapshot, plan_name_snapshot, examhub_plans(code, name)"
      )
      .limit(2000),
    admin.from("examhub_referrals").select("id, status, reward_amount_inr, created_at"),
    admin.from("examhub_campaigns").select("id, title, is_active"),
  ]);

  const queryError =
    profilesRes.error?.message ||
    examsRes.error?.message ||
    resultsRes.error?.message ||
    subsRes.error?.message ||
    pendingPayRes.error?.message ||
    allPaymentsRes.error?.message ||
    null;

  if (queryError) {
    return (
      <DashboardShell
        userName={session.profile?.full_name || "Administrator"}
        userEmail={session.email}
        studentCategory={session.profile?.student_category ?? null}
        isAdmin={true}
        hasPremium={true}
        section="admin"
      >
        <AdminDbErrorCard error={queryError} />
      </DashboardShell>
    );
  }

  const profiles = profilesRes.data ?? [];
  const totalStudents = profiles.length;
  const schoolStudents = profiles.filter((p) => p.student_category === "school").length;
  const collegeStudents = profiles.filter((p) => p.student_category === "college").length;
  const revenueReport = buildAdminRevenueReport({
    payments: (allPaymentsRes.data ?? []).map((p) => {
      const order = Array.isArray(p.examhub_orders) ? p.examhub_orders[0] : p.examhub_orders;
      const plan = Array.isArray(order?.examhub_plans)
        ? order.examhub_plans[0]
        : order?.examhub_plans;
      return {
        id: p.id,
        user_id: p.user_id,
        plan_code:
          (order as { plan_code_snapshot?: string | null } | undefined)?.plan_code_snapshot ??
          plan?.code ??
          "OTHER",
        plan_name:
          (order as { plan_name_snapshot?: string | null } | undefined)?.plan_name_snapshot ??
          plan?.name ??
          "Plan",
        amount_inr: p.amount_inr,
        status: p.status as "pending" | "verified" | "rejected",
        created_at: p.created_at,
        verified_at: p.verified_at,
      };
    }),
    subscriptions: (allSubsRes.data ?? []).map((s) => {
      const plan = Array.isArray(s.examhub_plans) ? s.examhub_plans[0] : s.examhub_plans;
      return {
        id: s.id,
        user_id: s.user_id,
        plan_code: plan?.code ?? "OTHER",
        plan_name: plan?.name ?? "Plan",
        status: s.status as "active" | "expired" | "cancelled",
        expires_at: s.expires_at,
      };
    }),
  });
  const totalVerifiedRevenue = revenueReport.totalVerifiedRevenue;

  const growthSummary = buildGrowthAndFunnelReport({
    profiles: (profilesRes.data ?? []).map((p, idx) => ({
      id: `p-${idx}`,
      student_category: p.student_category,
      created_at: (p as { created_at?: string }).created_at ?? new Date().toISOString(),
    })),
    subscriptions: (allSubsRes.data ?? []).map((s) => {
      const plan = Array.isArray(s.examhub_plans) ? s.examhub_plans[0] : s.examhub_plans;
      return {
        id: s.id,
        user_id: s.user_id,
        plan_code: plan?.code ?? "OTHER",
        plan_name: plan?.name ?? "Plan",
        status: s.status,
        starts_at: (s as { starts_at?: string }).starts_at ?? new Date().toISOString(),
        expires_at: s.expires_at,
      };
    }),
    orders: (allOrdersBiRes.data ?? []).map((o) => {
      const plan = Array.isArray(o.examhub_plans) ? o.examhub_plans[0] : o.examhub_plans;
      return {
        id: o.id,
        user_id: o.user_id,
        plan_code:
          (o as { plan_code_snapshot?: string | null }).plan_code_snapshot ?? plan?.code ?? "",
        plan_name:
          (o as { plan_name_snapshot?: string | null }).plan_name_snapshot ?? plan?.name ?? "Plan",
        amount_inr: o.amount_inr,
        original_amount_inr:
          (o as { original_amount_inr?: number | null }).original_amount_inr ?? null,
        discount_amount_inr: Number(
          (o as { discount_amount_inr?: number | null }).discount_amount_inr ?? 0
        ),
        coupon_id: (o as { coupon_id?: string | null }).coupon_id ?? null,
        coupon_code:
          (o as { coupon_code_snapshot?: string | null }).coupon_code_snapshot ?? null,
        campaign_id: (o as { campaign_id?: string | null }).campaign_id ?? null,
        status: o.status,
        created_at: o.created_at,
      };
    }),
    payments: (allPaymentsRes.data ?? []).map((p) => ({
      id: p.id,
      user_id: p.user_id,
      order_id: (p as { order_id?: string }).order_id ?? "",
      amount_inr: p.amount_inr,
      status: p.status,
      created_at: p.created_at,
      verified_at: p.verified_at,
    })),
    referrals: refsBiRes.error ? [] : refsBiRes.data ?? [],
    referralRewards: [],
    coupons: [],
    campaigns: campsBiRes.error ? [] : campsBiRes.data ?? [],
    events: [],
    attempts: (attemptsIntelRes.data ?? []).map((a) => ({
      id: a.id,
      user_id: a.user_id,
      status: a.status,
      created_at: a.created_at,
    })),
    studySessionUsers: [],
    revisionUsers: [],
  });

  const intelligence = buildAdminIntelligenceReport({
    totalRegisteredStudents: totalStudents,
    attempts: (attemptsIntelRes.data ?? []) as Array<{
      id: string;
      user_id: string;
      examination_id: string;
      status: string;
      created_at: string;
      question_order: string[];
    }>,
    results: (resultsIntelRes.data ?? []) as Array<{
      id: string;
      examination_id: string;
      user_id: string;
      correct_count: number;
      incorrect_count: number;
      percentage: number;
      evaluated_at: string;
      topic_breakdown: Array<{
        subjectId?: string;
        subjectName?: string;
        totalQuestions?: number;
        correctCount?: number;
        incorrectCount?: number;
      }>;
    }>,
    examinations: (examsListRes.data ?? []) as Array<{ id: string; title: string; mode: string }>,
    questions: (questionsIntelRes.data ?? []) as Array<{
      id: string;
      is_published: boolean;
      source_type: string | null;
      verification_status: string | null;
    }>,
  });

  const metrics = [
    { label: "Total Registered Students", value: totalStudents, icon: Users },
    { label: "School Students", value: schoolStudents, icon: GraduationCap },
    { label: "College Students", value: collegeStudents, icon: Briefcase },
    { label: "Total Examinations", value: examsRes.count ?? 0, icon: ClipboardCheck },
    { label: "Completed Examinations", value: resultsRes.count ?? 0, icon: CheckCircle2 },
    { label: "Active Subscriptions", value: subsRes.count ?? 0, icon: CreditCard },
    { label: "Pending Payments", value: pendingPayRes.count ?? 0, icon: WalletCards },
    {
      label: "Total Verified Revenue",
      value: formatCurrencyINR(totalVerifiedRevenue),
      icon: IndianRupee,
    },
  ];

  return (
    <DashboardShell
      userName={session.profile?.full_name || "Admin"}
      userEmail={session.email}
      studentCategory={session.profile?.student_category ?? null}
      isAdmin={true}
      hasPremium={true}
      section="admin"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#172033]">
              TECHLURA Admin Overview
            </h1>
            <p className="text-sm text-[#475569]">
              Monitor students, assessments, question banks, and verified subscription revenue.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/academic">Regulations &amp; Branches</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/syllabus">Syllabus &amp; PDFs</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/questions">Manage Questions</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/question-generator">AI Generator</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/question-review">Review &amp; Publish</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/coverage">Content Coverage</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/payments">Verify Payments</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <Card key={m.label}>
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-semibold text-[#475569]">{m.label}</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#172033]">{m.value}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Question Bank &amp; CSV Import</CardTitle>
              <CardDescription>
                Author MCQs, explanations, and bulk import via CSV templates.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/questions">Open Question Bank</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Examinations &amp; Publishing</CardTitle>
              <CardDescription>
                Configure duration, negative marking, and access tiers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/examinations">Manage Exams</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Student Accounts &amp; Results</CardTitle>
              <CardDescription>
                Filter learners, review audit status, and export CSV results.
              </CardDescription>
            </CardHeader>
                <CardContent className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/students">Students</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/results">Results</Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Phase 7 Revenue & Subscription Analytics (Approved Payments Only) */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#172033]">
                <IndianRupee className="h-5 w-5 text-[#16A34A]" />
                Revenue &amp; Subscription Analytics
              </h2>
              <p className="text-xs text-[#475569]">
                Computed strictly from admin-verified payments. Pending and rejected submissions are
                excluded from revenue totals.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <a href="/api/admin/payments/export">
                  <Download className="mr-1.5 h-4 w-4" />
                  Export Payments CSV
                </a>
              </Button>
              <Button asChild size="sm">
                <Link href="/admin/payments">Review Pending ({revenueReport.pendingPayments})</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#475569]">Monthly Plan Revenue</p>
                <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                  {formatCurrencyINR(revenueReport.monthlyPlanRevenue)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#475569]">Quarterly Plan Revenue</p>
                <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                  {formatCurrencyINR(revenueReport.quarterlyPlanRevenue)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#475569]">Annual Plan Revenue</p>
                <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                  {formatCurrencyINR(revenueReport.annualPlanRevenue)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#475569]">Placement Pack Revenue</p>
                <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                  {formatCurrencyINR(revenueReport.placementPackRevenue)}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#475569]">Total Paid Students</p>
                <p className="mt-1 text-xl font-extrabold text-[#2563EB]">
                  {revenueReport.totalPaidStudents}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#475569]">Expired Subscriptions</p>
                <p className="mt-1 text-xl font-extrabold text-amber-600">
                  {revenueReport.expiredSubscriptions}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#475569]">Rejected Payments</p>
                <p className="mt-1 text-xl font-extrabold text-red-600">
                  {revenueReport.rejectedPayments}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#475569]">Verified Approvals</p>
                <p className="mt-1 text-xl font-extrabold text-[#16A34A]">
                  {revenueReport.verifiedPaymentsCount}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="text-base">Monthly Verified Revenue (₹)</CardTitle>
                <CardDescription>Approved payments grouped by month</CardDescription>
              </CardHeader>
              <CardContent>
                <MonthlyRevenueChart data={revenueReport.monthlyTrends} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="text-base">Payment Approval &amp; Rejection Trends</CardTitle>
                <CardDescription>Monthly verified vs pending vs rejected submissions</CardDescription>
              </CardHeader>
              <CardContent>
                <PaymentApprovalTrendChart data={revenueReport.monthlyTrends} />
              </CardContent>
            </Card>
          </div>

          {revenueReport.planBreakdown.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Plan-Wise Sales &amp; Active Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                        <th className="py-2 pr-4">Plan</th>
                        <th className="py-2 pr-4">Verified Sales</th>
                        <th className="py-2 pr-4">Verified Revenue</th>
                        <th className="py-2">Active Subscriptions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {revenueReport.planBreakdown.map((pb) => (
                        <tr key={pb.planCode}>
                          <td className="py-2 pr-4 font-semibold text-[#172033]">{pb.planName}</td>
                          <td className="py-2 pr-4">{pb.verifiedSalesCount}</td>
                          <td className="py-2 pr-4 font-bold text-[#16A34A]">
                            {formatCurrencyINR(pb.verifiedRevenueInr)}
                          </td>
                          <td className="py-2">{pb.activeSubscriptions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Phase 6 Platform Intelligence Analytics (Aggregated, Non-PII) */}
        <div className="space-y-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#172033]">
              <BarChart3 className="h-5 w-5 text-[#2563EB]" />
              Platform Intelligence &amp; Engagement Analytics
            </h2>
            <p className="text-xs text-[#475569]">
              Aggregated platform metrics derived from verified attempts, evaluations, and
              question bank usage. Private student identities are excluded.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-[#475569]">Active Students (30d)</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                    {intelligence.activeStudents30d}
                  </p>
                </div>
                <Activity className="h-5 w-5 text-[#2563EB]" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-[#475569]">Total Test Attempts</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                    {intelligence.totalTestAttempts}
                  </p>
                </div>
                <ClipboardCheck className="h-5 w-5 text-[#2563EB]" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-[#475569]">Avg Platform Accuracy</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">
                    {intelligence.averagePlatformAccuracy}%
                  </p>
                </div>
                <TrendingUp className="h-5 w-5 text-[#16A34A]" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-[#475569]">Question Usage</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                    {intelligence.questionUsageStats.questionsServedInAttempts}/
                    {intelligence.questionUsageStats.publishedQuestions}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    {intelligence.questionUsageStats.totalQuestionDeliveries} deliveries
                  </p>
                </div>
                <FileQuestion className="h-5 w-5 text-[#2563EB]" />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="text-base">7-Day Student Engagement Trend</CardTitle>
                <CardDescription>Daily examination attempts started</CardDescription>
              </CardHeader>
              <CardContent>
                <AdminEngagementChart data={intelligence.engagementTrends7d} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="text-base">Popular Examinations</CardTitle>
                <CardDescription>Most attempted assessments across the platform</CardDescription>
              </CardHeader>
              <CardContent>
                {intelligence.popularExaminations.length === 0 ? (
                  <p className="text-sm text-[#475569]">No examination attempts recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {intelligence.popularExaminations.map((ex) => (
                      <div
                        key={ex.examinationId}
                        className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                      >
                        <span className="truncate pr-3 font-medium text-[#172033]">
                          {ex.title}
                        </span>
                        <Badge variant="default">{ex.attemptCount} attempts</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Most Practiced Subjects</CardTitle>
                <CardDescription>Ranked by evaluated student questions</CardDescription>
              </CardHeader>
              <CardContent>
                {intelligence.mostPracticedSubjects.length === 0 ? (
                  <p className="text-sm text-[#475569]">No evaluated subject data yet.</p>
                ) : (
                  <div className="space-y-2">
                    {intelligence.mostPracticedSubjects.map((s) => (
                      <div
                        key={s.subjectName}
                        className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                      >
                        <span className="font-medium text-[#172033]">{s.subjectName}</span>
                        <span className="text-xs font-semibold text-[#475569]">
                          {s.totalQuestions} Qs • {s.accuracy}% avg accuracy
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Most Difficult Areas (Lowest Accuracy)</CardTitle>
                <CardDescription>Subjects/topics with ≥5 evaluated answers</CardDescription>
              </CardHeader>
              <CardContent>
                {intelligence.mostDifficultAreas.length === 0 ? (
                  <p className="text-sm text-[#475569]">
                    Insufficient attempt volume (≥5 answers required per area).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {intelligence.mostDifficultAreas.map((s) => (
                      <div
                        key={s.subjectName}
                        className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-sm"
                      >
                        <span className="font-medium text-[#172033]">{s.subjectName}</span>
                        <Badge variant="warning">
                          {s.accuracy}% ({s.totalQuestions} Qs)
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Phase 8 Consolidated Business Intelligence */}
        <Card className="border-blue-200 bg-white">
          <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-5 w-5 text-[#2563EB]" />
                Consolidated Business Intelligence &amp; Growth Summary
              </CardTitle>
              <CardDescription>
                Separates actual collected cash revenue from normalized recurring subscription
                indicators
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <a href="/api/admin/growth/export">
                  <Download className="mr-1.5 h-4 w-4" />
                  Export BI CSV
                </a>
              </Button>
              <Button asChild size="sm">
                <Link href="/admin/growth">Open Growth &amp; Funnel BI</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-green-200 bg-green-50/50 p-3.5">
              <p className="text-xs font-medium text-[#475569]">Actual Collected Revenue</p>
              <p className="mt-1 text-xl font-extrabold text-[#16A34A]">
                {formatCurrencyINR(growthSummary.kpis.actualVerifiedRevenueInr)}
              </p>
              <p className="text-[11px] text-[#475569]">Verified payments only</p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-[#EFF6FF]/60 p-3.5">
              <p className="text-xs font-medium text-[#475569]">Monthly Recurring Indicator</p>
              <p className="mt-1 text-xl font-extrabold text-[#2563EB]">
                {formatCurrencyINR(growthSummary.kpis.monthlyRecurringIndicatorInr)}/mo
              </p>
              <p className="text-[11px] text-[#475569]">Normalized active estimate</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-xs font-medium text-[#475569]">Referral Conversions</p>
              <p className="mt-1 text-xl font-extrabold text-[#172033]">
                {growthSummary.kpis.successfulReferralPurchases} /{" "}
                {growthSummary.kpis.referralRegistrations}
              </p>
              <p className="text-[11px] text-[#475569]">Verified purchases / signups</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-xs font-medium text-[#475569]">Checkout Conversion</p>
              <p className="mt-1 text-xl font-extrabold text-[#172033]">
                {growthSummary.checkoutAbandonment.checkoutConversionRatePct}%
              </p>
              <p className="text-[11px] text-[#475569]">
                {growthSummary.checkoutAbandonment.abandonedCount} abandoned
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-xs font-medium text-[#475569]">30d Registrations / WAU</p>
              <p className="mt-1 text-xl font-extrabold text-[#172033]">
                {growthSummary.kpis.newThisMonth} / {growthSummary.engagement.wau}
              </p>
              <p className="text-[11px] text-[#475569]">New signups / weekly active</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
