import { NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { buildGrowthAndFunnelReport } from "@/lib/analytics/growth-intelligence";
import { escapeCsvCell } from "@/lib/csv/questions";

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const [profilesRes, subsRes, ordersRes, paymentsRes, refsRes, rwRes, couponsRes, campsRes, eventsRes, attemptsRes, ssRes, revRes] =
    await Promise.all([
      admin.from("examhub_profiles").select("id, student_category, created_at"),
      admin.from("examhub_subscriptions").select("id, user_id, status, starts_at, expires_at, examhub_plans(code, name)"),
      admin.from("examhub_orders").select("id, user_id, amount_inr, original_amount_inr, discount_amount_inr, coupon_id, coupon_code_snapshot, campaign_id, status, created_at, plan_code_snapshot, plan_name_snapshot, examhub_plans(code, name)"),
      admin.from("examhub_payments").select("id, user_id, order_id, amount_inr, status, created_at, verified_at"),
      admin.from("examhub_referrals").select("id, status, reward_amount_inr, created_at"),
      admin.from("examhub_referral_rewards").select("id, reward_amount_inr, status"),
      admin.from("examhub_coupons").select("id, code, is_active"),
      admin.from("examhub_campaigns").select("id, title, is_active"),
      admin.from("examhub_analytics_events").select("id, event_name, user_id, plan_code, created_at").limit(5000),
      admin.from("examhub_exam_attempts").select("id, user_id, status, created_at").limit(5000),
      admin.from("examhub_study_sessions").select("user_id").limit(2000),
      admin.from("examhub_revision_progress").select("user_id").limit(2000),
    ]);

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
        original_amount_inr: (o as { original_amount_inr?: number | null }).original_amount_inr ?? null,
        discount_amount_inr: Number((o as { discount_amount_inr?: number | null }).discount_amount_inr ?? 0),
        coupon_id: (o as { coupon_id?: string | null }).coupon_id ?? null,
        coupon_code: (o as { coupon_code_snapshot?: string | null }).coupon_code_snapshot ?? null,
        campaign_id: (o as { campaign_id?: string | null }).campaign_id ?? null,
        status: o.status,
        created_at: o.created_at,
      };
    }),
    payments: paymentsRes.data ?? [],
    referrals: refsRes.data ?? [],
    referralRewards: rwRes.data ?? [],
    coupons: couponsRes.data ?? [],
    campaigns: campsRes.data ?? [],
    events: (eventsRes.data ?? []) as Array<{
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
    studySessionUsers: (ssRes.data ?? []).map((r) => r.user_id),
    revisionUsers: (revRes.data ?? []).map((r) => r.user_id),
  });

  const rows: Array<[string, string | number, string]> = [
    ["KPI", report.kpis.totalRegisteredStudents, "Total Registered Students"],
    ["KPI", report.kpis.newToday, "New Registrations Today (IST)"],
    ["KPI", report.kpis.newThisWeek, "New Registrations This Week"],
    ["KPI", report.kpis.newThisMonth, "New Registrations This Month"],
    ["KPI", report.kpis.freeStudentsCount, "Free Students"],
    ["KPI", report.kpis.paidStudentsCount, "Paid Students (Verified)"],
    ["KPI", report.kpis.activeSubscribersCount, "Active Subscribers"],
    ["KPI", `${report.kpis.conversionRatePct}%`, "Free-to-Paid Conversion Rate"],
    ["Revenue", report.kpis.actualVerifiedRevenueInr, "Actual Collected Verified Revenue (INR)"],
    ["Revenue", report.kpis.monthlyRecurringIndicatorInr, "Normalized Active Monthly Recurring Indicator (Estimate INR)"],
    ["Referrals", report.kpis.referralRegistrations, "Referral Registrations"],
    ["Referrals", report.kpis.successfulReferralPurchases, "Successful Referral Purchases"],
    ["Referrals", report.kpis.totalReferralCreditsInr, "Total Referral Promo Credits (INR)"],
    ["Coupons", report.kpis.couponUsageCount, "Verified Coupon Purchases"],
    ["Coupons", report.kpis.revenueFromCouponPurchases, "Verified Revenue From Coupon Purchases (INR)"],
    ["Checkout", report.checkoutAbandonment.totalCheckoutsStarted, "Total Checkouts Started"],
    ["Checkout", report.checkoutAbandonment.abandonedCount, "Abandoned Checkouts (Pending Payment Only)"],
    ["Checkout", `${report.checkoutAbandonment.checkoutConversionRatePct}%`, "Checkout-to-Verified Conversion Rate"],
    ["Engagement", report.engagement.dau, "Daily Active Students (Attempted Exam)"],
    ["Engagement", report.engagement.wau, "Weekly Active Students"],
    ["Engagement", report.engagement.mau, "Monthly Active Students"],
    ["Engagement", report.engagement.returningStudentsCount, "Returning Students (2+ Active Days)"],
  ];

  for (const step of report.funnelSteps) {
    rows.push(["Funnel", step.count, step.label]);
  }

  const csv = [
    ["Section", "Value", "Metric"].map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="techlura-examhub-growth-business-report.csv"`,
    },
  });
}
