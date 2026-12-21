import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  Download,
  Filter,
  Gift,
  ShoppingCart,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { buildGrowthAndFunnelReport } from "@/lib/analytics/growth-intelligence";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { ReferralSettingsCard } from "@/components/admin/referral-settings-card";
import {
  FunnelStagesChart,
  GrowthCountChart,
  PlanGrowthBarChart,
} from "@/components/analytics/performance-charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrencyINR, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminGrowthDashboardPage() {
  const session = await requireAdminSession();
  if (session.dbError) {
    return (
      <DashboardShell
        userName={session.profile?.full_name || "Admin"}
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

  const [
    profilesRes,
    subsRes,
    ordersRes,
    paymentsRes,
    refsRes,
    rwRes,
    refSettingsRes,
    couponsRes,
    campsRes,
    eventsRes,
    attemptsRes,
    ssRes,
    revRes,
  ] = await Promise.all([
    admin.from("examhub_profiles").select("id, student_category, created_at"),
    admin
      .from("examhub_subscriptions")
      .select("id, user_id, status, starts_at, expires_at, examhub_plans(code, name)"),
    admin
      .from("examhub_orders")
      .select(
        "id, user_id, amount_inr, original_amount_inr, discount_amount_inr, coupon_id, coupon_code_snapshot, campaign_id, status, created_at, plan_code_snapshot, plan_name_snapshot, examhub_plans(code, name)"
      )
      .order("created_at", { ascending: false }),
    admin
      .from("examhub_payments")
      .select("id, user_id, order_id, amount_inr, status, created_at, verified_at"),
    admin.from("examhub_referrals").select("id, status, reward_amount_inr, created_at"),
    admin.from("examhub_referral_rewards").select("id, reward_amount_inr, status"),
    admin.from("examhub_referral_settings").select("*").limit(1).maybeSingle(),
    admin.from("examhub_coupons").select("id, code, is_active"),
    admin.from("examhub_campaigns").select("id, title, is_active"),
    admin
      .from("examhub_analytics_events")
      .select("id, event_name, user_id, plan_code, created_at")
      .order("created_at", { ascending: false })
      .limit(5000),
    admin.from("examhub_exam_attempts").select("id, user_id, status, created_at").limit(5000),
    admin.from("examhub_study_sessions").select("user_id").limit(2000),
    admin.from("examhub_revision_progress").select("user_id").limit(2000),
  ]);

  const migrationNeeded = Boolean(
    refsRes.error?.message?.includes("does not exist") ||
      eventsRes.error?.message?.includes("does not exist")
  );

  const report = buildGrowthAndFunnelReport({
    profiles: profilesRes.data ?? [],
    subscriptions: (subsRes.data ?? []).map((s) => {
      const p = Array.isArray(s.examhub_plans) ? s.examhub_plans[0] : s.examhub_plans;
      return {
        id: s.id,
        user_id: s.user_id,
        plan_code: p?.code ?? "",
        plan_name: p?.name ?? "Plan",
        status: s.status,
        starts_at: s.starts_at,
        expires_at: s.expires_at,
      };
    }),
    orders: (ordersRes.data ?? []).map((o) => {
      const p = Array.isArray(o.examhub_plans) ? o.examhub_plans[0] : o.examhub_plans;
      return {
        id: o.id,
        user_id: o.user_id,
        plan_code: (o as { plan_code_snapshot?: string | null }).plan_code_snapshot ?? p?.code ?? "",
        plan_name: (o as { plan_name_snapshot?: string | null }).plan_name_snapshot ?? p?.name ?? "Plan",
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
    payments: paymentsRes.data ?? [],
    referrals: refsRes.error ? [] : refsRes.data ?? [],
    referralRewards: rwRes.error ? [] : rwRes.data ?? [],
    coupons: couponsRes.error ? [] : couponsRes.data ?? [],
    campaigns: campsRes.error ? [] : campsRes.data ?? [],
    events: (eventsRes.error ? [] : eventsRes.data ?? []) as Array<{
      id: string;
      event_name:
        | "landing_viewed"
        | "registration_started"
        | "registration_completed"
        | "pricing_viewed"
        | "checkout_started"
        | "payment_submitted"
        | "payment_approved"
        | "subscription_activated";
      user_id: string | null;
      plan_code: string | null;
      created_at: string;
    }>,
    attempts: attemptsRes.data ?? [],
    studySessionUsers: ssRes.error ? [] : (ssRes.data ?? []).map((r) => r.user_id),
    revisionUsers: revRes.error ? [] : (revRes.data ?? []).map((r) => r.user_id),
  });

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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#172033]">
              <TrendingUp className="h-6 w-6 text-[#2563EB]" />
              Student Growth, Funnel &amp; Business Intelligence
            </h1>
            <p className="text-sm text-[#475569]">
              Live acquisition, conversion funnel, checkout abandonment, engagement, referrals, and
              campaign performance metrics from Supabase.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <a href="/api/admin/growth/export">
                <Download className="mr-1.5 h-4 w-4" />
                Export Growth CSV
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/coupons">Coupons</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/campaigns">Campaigns</Link>
            </Button>
          </div>
        </div>

        {migrationNeeded && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Execute migration{" "}
            <code className="font-mono font-semibold">
              202612210011_phase8_growth_referrals_coupons_bi.sql
            </code>{" "}
            to enable referral tracking, coupon attribution, and funnel telemetry storage.
          </div>
        )}

        {/* Acquisition & Conversion KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                <Users className="h-3.5 w-3.5 text-[#2563EB]" /> Registered Students
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                {report.kpis.totalRegisteredStudents}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Today: {report.kpis.newToday} • Week: {report.kpis.newThisWeek} • Month:{" "}
                {report.kpis.newThisMonth}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-medium text-[#475569]">Free vs Paid Conversion</p>
              <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">
                {report.kpis.conversionRatePct}%
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Paid: {report.kpis.paidStudentsCount} • Free: {report.kpis.freeStudentsCount} •
                Active Subs: {report.kpis.activeSubscribersCount}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                <Gift className="h-3.5 w-3.5 text-[#2563EB]" /> Referral Conversions
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#2563EB]">
                {report.kpis.successfulReferralPurchases} / {report.kpis.referralRegistrations}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Promo Credits Issued: {formatCurrencyINR(report.kpis.totalReferralCreditsInr)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                <Tag className="h-3.5 w-3.5 text-[#16A34A]" /> Coupon Purchases
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#172033]">
                {report.kpis.couponUsageCount}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Verified Revenue: {formatCurrencyINR(report.kpis.revenueFromCouponPurchases)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Collected Revenue vs Projected MRR Indicator */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-green-200 bg-green-50/40">
            <CardContent className="pt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
                Actual Collected Verified Revenue
              </p>
              <p className="mt-1 text-3xl font-extrabold text-[#172033]">
                {formatCurrencyINR(report.kpis.actualVerifiedRevenueInr)}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                100% backed by admin-verified UPI payments in the database.
              </p>
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-[#EFF6FF]/50">
            <CardContent className="pt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Normalized Monthly Recurring Indicator (Estimate)
              </p>
              <p className="mt-1 text-3xl font-extrabold text-[#172033]">
                {formatCurrencyINR(report.kpis.monthlyRecurringIndicatorInr)} / mo
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Projected indicator normalizing active Monthly (₹99), Quarterly (₹249/3), Annual
                (₹799/12), and Placement (₹199/3) passes. Not collected cash.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Registration Charts */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Daily Registrations (14 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <GrowthCountChart data={report.charts.dailyRegistrations} barLabel="Signups" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Weekly Registrations (8 Weeks)</CardTitle>
            </CardHeader>
            <CardContent>
              <GrowthCountChart data={report.charts.weeklyRegistrations} barLabel="Signups" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Monthly Registrations</CardTitle>
            </CardHeader>
            <CardContent>
              <GrowthCountChart
                data={report.charts.monthlyRegistrations}
                xKey="month"
                barLabel="Signups"
              />
            </CardContent>
          </Card>
        </div>

        {/* Conversion Funnel + Plan Growth */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Filter className="h-4 w-4 text-[#2563EB]" />
                8-Stage Conversion Funnel
              </CardTitle>
              <CardDescription>
                Real tracked events from landing view to verified subscription activation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FunnelStagesChart data={report.funnelSteps} />
              <div className="grid gap-2 sm:grid-cols-4">
                {report.funnelSteps.map((s) => (
                  <div
                    key={s.stage}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-center"
                  >
                    <p className="text-lg font-extrabold text-[#172033]">{s.count}</p>
                    <p className="text-[11px] font-medium text-[#475569]">{s.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Plan-Wise Customer Growth</CardTitle>
              <CardDescription>Active vs total historical subscriptions per plan</CardDescription>
            </CardHeader>
            <CardContent>
              <PlanGrowthBarChart data={report.charts.planCustomerGrowth} />
            </CardContent>
          </Card>
        </div>

        {/* Checkout Abandonment + Engagement */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShoppingCart className="h-4 w-4 text-amber-600" />
                Checkout Abandonment Analytics
              </CardTitle>
              <CardDescription>
                Orders started as pending_payment where no payment proof was submitted
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-xl font-extrabold text-[#172033]">
                    {report.checkoutAbandonment.totalCheckoutsStarted}
                  </p>
                  <p className="text-[11px] text-[#475569]">Started</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xl font-extrabold text-amber-700">
                    {report.checkoutAbandonment.abandonedCount} (
                    {report.checkoutAbandonment.checkoutAbandonmentRatePct}%)
                  </p>
                  <p className="text-[11px] text-[#475569]">Abandoned</p>
                </div>
                <div className="rounded-xl border border-green-200 bg-green-50 p-3">
                  <p className="text-xl font-extrabold text-[#16A34A]">
                    {report.checkoutAbandonment.checkoutConversionRatePct}%
                  </p>
                  <p className="text-[11px] text-[#475569]">Verified Conv.</p>
                </div>
              </div>

              {report.checkoutAbandonment.byPlan.length > 0 && (
                <div className="space-y-1.5 text-xs">
                  {report.checkoutAbandonment.byPlan.map((bp) => (
                    <div
                      key={bp.planName}
                      className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2"
                    >
                      <span className="font-semibold text-[#172033]">{bp.planName}</span>
                      <span className="text-[#475569]">
                        {bp.abandoned} abandoned / {bp.started} started
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {report.checkoutAbandonment.recentAbandoned.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase text-[#475569]">
                    Recent Abandoned Checkouts
                  </p>
                  {report.checkoutAbandonment.recentAbandoned.slice(0, 5).map((ab) => (
                    <div
                      key={ab.orderId}
                      className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#475569]"
                    >
                      <span>
                        {ab.planName} ({formatCurrencyINR(ab.amountInr)})
                      </span>
                      <span>{formatDateTime(ab.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-[#2563EB]" />
                Student Engagement &amp; Retention Insights
              </CardTitle>
              <CardDescription>
                Aggregated behavioral retention metrics without exposing private student data
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-xs">
              {[
                ["Daily Active Students (DAU)", report.engagement.dau],
                ["Weekly Active Students (WAU)", report.engagement.wau],
                ["Monthly Active Students (MAU)", report.engagement.mau],
                ["Returning Students (2+ Active Days)", report.engagement.returningStudentsCount],
                [
                  "Quiz Completions / Started",
                  `${report.engagement.completedAttempts} / ${report.engagement.totalAttempts}`,
                ],
                ["Study Planner Users", report.engagement.studyPlannerActiveUsers],
                ["Revision Centre Users", report.engagement.revisionActiveUsers],
                [
                  "Renewals / Expirations",
                  `${report.engagement.renewalCount} / ${report.engagement.expirationCount}`,
                ],
              ].map(([label, val]) => (
                <div
                  key={label as string}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <p className="text-[#475569]">{label}</p>
                  <p className="mt-1 text-lg font-extrabold text-[#172033]">{val}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Referral Settings Configurator */}
        <ReferralSettingsCard
          initialEnabled={refSettingsRes.data?.is_enabled ?? true}
          initialRewardInr={refSettingsRes.data?.reward_amount_inr ?? 50}
          initialMinPurchaseInr={refSettingsRes.data?.min_purchase_inr ?? 99}
          migrationNeeded={migrationNeeded}
        />

        {/* Campaign Performance */}
        {report.campaignPerformance.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Promotional Campaign Attribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {report.campaignPerformance.map((cp) => (
                <div
                  key={cp.campaignId}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#172033]">{cp.title}</span>
                    <Badge variant={cp.isActive ? "success" : "secondary"}>
                      {cp.isActive ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <span className="text-xs font-bold text-[#16A34A]">
                    {cp.verifiedOrders} orders • {formatCurrencyINR(cp.verifiedRevenueInr)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
