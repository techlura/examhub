export const FUNNEL_EVENT_SEQUENCE = [
  "landing_viewed",
  "registration_started",
  "registration_completed",
  "pricing_viewed",
  "checkout_started",
  "payment_submitted",
  "payment_approved",
  "subscription_activated",
] as const;

export type FunnelEventName = (typeof FUNNEL_EVENT_SEQUENCE)[number];

export interface GrowthAnalyticsInput {
  profiles: Array<{
    id: string;
    student_category: string | null;
    created_at: string;
  }>;
  subscriptions: Array<{
    id: string;
    user_id: string;
    plan_code: string;
    plan_name: string;
    status: string;
    starts_at: string;
    expires_at: string | null;
  }>;
  orders: Array<{
    id: string;
    user_id: string;
    plan_code: string;
    plan_name: string;
    amount_inr: number;
    original_amount_inr: number | null;
    discount_amount_inr: number;
    coupon_id: string | null;
    coupon_code: string | null;
    campaign_id: string | null;
    status: string;
    created_at: string;
  }>;
  payments: Array<{
    id: string;
    user_id: string;
    order_id: string;
    amount_inr: number;
    status: string;
    created_at: string;
    verified_at: string | null;
  }>;
  referrals: Array<{
    id: string;
    status: string;
    reward_amount_inr: number;
    created_at: string;
  }>;
  referralRewards: Array<{
    id: string;
    reward_amount_inr: number;
    status: string;
  }>;
  coupons: Array<{
    id: string;
    code: string;
    is_active: boolean;
  }>;
  campaigns: Array<{
    id: string;
    title: string;
    is_active: boolean;
  }>;
  events: Array<{
    id: string;
    event_name: FunnelEventName;
    user_id: string | null;
    plan_code: string | null;
    created_at: string;
  }>;
  attempts: Array<{
    id: string;
    user_id: string;
    status: string;
    created_at: string;
  }>;
  studySessionUsers: string[];
  revisionUsers: string[];
  nowMs?: number;
}

function toIstDay(iso: string): string {
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return "";
  return new Date(ms + 330 * 60 * 1000).toISOString().slice(0, 10);
}

export function buildGrowthAndFunnelReport(input: GrowthAnalyticsInput) {
  const nowMs = input.nowMs ?? Date.now();
  const todayIst = toIstDay(new Date(nowMs).toISOString());
  const sevenDaysAgoMs = nowMs - 7 * 86_400_000;
  const thirtyDaysAgoMs = nowMs - 30 * 86_400_000;
  const oneDayAgoMs = nowMs - 86_400_000;

  const totalRegisteredStudents = input.profiles.length;
  const newToday = input.profiles.filter((p) => toIstDay(p.created_at) === todayIst).length;
  const newThisWeek = input.profiles.filter(
    (p) => new Date(p.created_at).getTime() >= sevenDaysAgoMs
  ).length;
  const newThisMonth = input.profiles.filter(
    (p) => new Date(p.created_at).getTime() >= thirtyDaysAgoMs
  ).length;

  const verifiedPayments = input.payments.filter((p) => p.status === "verified");
  const paidStudentIds = new Set(verifiedPayments.map((p) => p.user_id));

  const activeSubs = input.subscriptions.filter((s) => {
    if (s.status !== "active") return false;
    if (!s.expires_at) return true;
    const ms = new Date(s.expires_at).getTime();
    return !Number.isNaN(ms) && ms > nowMs;
  });

  const activeSubscriberUserIds = new Set(activeSubs.map((s) => s.user_id));
  const freeStudentsCount = Math.max(0, totalRegisteredStudents - paidStudentIds.size);
  const conversionRatePct =
    totalRegisteredStudents > 0
      ? Number(((paidStudentIds.size / totalRegisteredStudents) * 100).toFixed(1))
      : 0;

  // Actual Collected Verified Revenue vs Monthly Recurring Indicator (clearly labeled estimate)
  const actualVerifiedRevenueInr = verifiedPayments.reduce(
    (s, p) => s + Number(p.amount_inr || 0),
    0
  );
  const monthlyRecurringIndicatorInr = Math.round(
    activeSubs.reduce((sum, s) => {
      if (s.plan_code === "MONTHLY_PLAN") return sum + 99;
      if (s.plan_code === "QUARTERLY_PLAN") return sum + 249 / 3;
      if (s.plan_code === "ANNUAL_PLAN") return sum + 799 / 12;
      if (s.plan_code === "PLACEMENT_PACK") return sum + 199 / 3;
      return sum;
    }, 0)
  );

  // Daily registrations (last 14 IST days)
  const dailyRegistrations: Array<{ label: string; count: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const dStr = toIstDay(new Date(nowMs - i * 86_400_000).toISOString());
    dailyRegistrations.push({
      label: dStr.slice(5),
      count: input.profiles.filter((p) => toIstDay(p.created_at) === dStr).length,
    });
  }

  // Monthly registrations (by YYYY-MM)
  const regMonthMap = new Map<string, number>();
  for (const p of input.profiles) {
    const m = (p.created_at || "").slice(0, 7);
    if (m.length === 7) {
      regMonthMap.set(m, (regMonthMap.get(m) ?? 0) + 1);
    }
  }
  const monthlyRegistrations = Array.from(regMonthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, count]) => ({ month, count }));

  // Weekly registrations (last 8 weeks)
  const weeklyRegistrations: Array<{ label: string; count: number }> = [];
  for (let w = 7; w >= 0; w--) {
    const startMs = nowMs - (w + 1) * 7 * 86_400_000;
    const endMs = nowMs - w * 7 * 86_400_000;
    const cnt = input.profiles.filter((p) => {
      const ms = new Date(p.created_at).getTime();
      return ms >= startMs && ms < endMs;
    }).length;
    weeklyRegistrations.push({ label: `W-${w}`, count: cnt });
  }

  // Plan-wise customer growth
  const planGrowthMap = new Map<string, { planName: string; active: number; total: number }>();
  for (const s of input.subscriptions) {
    const curr = planGrowthMap.get(s.plan_code) ?? {
      planName: s.plan_name,
      active: 0,
      total: 0,
    };
    curr.total += 1;
    const isAct =
      s.status === "active" && (!s.expires_at || new Date(s.expires_at).getTime() > nowMs);
    if (isAct) curr.active += 1;
    planGrowthMap.set(s.plan_code, curr);
  }
  const planCustomerGrowth = Array.from(planGrowthMap.entries()).map(([planCode, v]) => ({
    planCode,
    planName: v.planName,
    activeSubscribers: v.active,
    totalSubscriptions: v.total,
  }));

  // Referrals
  const referralRegistrations = input.referrals.length;
  const successfulReferralPurchases = input.referrals.filter(
    (r) => r.status === "rewarded" || r.status === "qualified"
  ).length;
  const totalReferralCreditsInr = input.referralRewards
    .filter((rw) => rw.status !== "revoked")
    .reduce((s, rw) => s + Number(rw.reward_amount_inr || 0), 0);

  // Coupons & Campaigns (only verified orders count toward verified revenue)
  const paidOrderIds = new Set(verifiedPayments.map((p) => p.order_id));
  const verifiedCouponOrders = input.orders.filter(
    (o) => o.coupon_id && paidOrderIds.has(o.id)
  );
  const couponUsageCount = verifiedCouponOrders.length;
  const revenueFromCouponPurchases = verifiedCouponOrders.reduce(
    (s, o) => s + Number(o.amount_inr || 0),
    0
  );

  const campaignPerformance = input.campaigns.map((c) => {
    const cOrders = input.orders.filter((o) => o.campaign_id === c.id && paidOrderIds.has(o.id));
    return {
      campaignId: c.id,
      title: c.title,
      isActive: c.is_active,
      verifiedOrders: cOrders.length,
      verifiedRevenueInr: cOrders.reduce((s, o) => s + Number(o.amount_inr || 0), 0),
    };
  });

  // 8-stage Conversion Funnel
  const eventCounts = new Map<FunnelEventName, number>();
  for (const name of FUNNEL_EVENT_SEQUENCE) {
    eventCounts.set(name, 0);
  }
  for (const ev of input.events) {
    eventCounts.set(ev.event_name, (eventCounts.get(ev.event_name) ?? 0) + 1);
  }
  const funnelSteps = FUNNEL_EVENT_SEQUENCE.map((stage) => ({
    stage,
    label: stage
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    count: eventCounts.get(stage) ?? 0,
  }));

  // Checkout Abandonment Analytics
  const abandonedOrders = input.orders.filter((o) => o.status === "pending_payment");
  const totalCheckoutsStarted = input.orders.length;
  const submittedOrCompletedOrders = input.orders.filter(
    (o) => o.status !== "pending_payment"
  ).length;
  const checkoutConversionRatePct =
    totalCheckoutsStarted > 0
      ? Number(((verifiedPayments.length / totalCheckoutsStarted) * 100).toFixed(1))
      : 0;
  const checkoutAbandonmentRatePct =
    totalCheckoutsStarted > 0
      ? Number(((abandonedOrders.length / totalCheckoutsStarted) * 100).toFixed(1))
      : 0;

  const abandonByPlanMap = new Map<string, { planName: string; started: number; abandoned: number }>();
  for (const o of input.orders) {
    const curr = abandonByPlanMap.get(o.plan_code) ?? {
      planName: o.plan_name,
      started: 0,
      abandoned: 0,
    };
    curr.started += 1;
    if (o.status === "pending_payment") curr.abandoned += 1;
    abandonByPlanMap.set(o.plan_code, curr);
  }

  // Engagement & Retention Metrics (aggregated, non-PII)
  const dauSet = new Set<string>();
  const wauSet = new Set<string>();
  const mauSet = new Set<string>();
  const userDistinctDays = new Map<string, Set<string>>();

  for (const a of input.attempts) {
    const ms = new Date(a.created_at).getTime();
    if (ms >= oneDayAgoMs) dauSet.add(a.user_id);
    if (ms >= sevenDaysAgoMs) wauSet.add(a.user_id);
    if (ms >= thirtyDaysAgoMs) mauSet.add(a.user_id);
    const day = toIstDay(a.created_at);
    if (day) {
      const s = userDistinctDays.get(a.user_id) ?? new Set<string>();
      s.add(day);
      userDistinctDays.set(a.user_id, s);
    }
  }
  const returningStudentsCount = Array.from(userDistinctDays.values()).filter(
    (s) => s.size >= 2
  ).length;
  const completedAttempts = input.attempts.filter(
    (a) => a.status === "submitted" || a.status === "auto_submitted"
  ).length;
  const renewalCount = input.subscriptions.filter((s) => s.status === "cancelled").length; // superseded by renewal
  const expirationCount = input.subscriptions.filter((s) => {
    if (s.status === "expired") return true;
    return s.status === "active" && s.expires_at && new Date(s.expires_at).getTime() <= nowMs;
  }).length;

  return {
    kpis: {
      totalRegisteredStudents,
      newToday,
      newThisWeek,
      newThisMonth,
      freeStudentsCount,
      paidStudentsCount: paidStudentIds.size,
      activeSubscribersCount: activeSubscriberUserIds.size,
      conversionRatePct,
      actualVerifiedRevenueInr,
      monthlyRecurringIndicatorInr,
      referralRegistrations,
      successfulReferralPurchases,
      totalReferralCreditsInr,
      couponUsageCount,
      revenueFromCouponPurchases,
    },
    charts: {
      dailyRegistrations,
      weeklyRegistrations,
      monthlyRegistrations,
      planCustomerGrowth,
    },
    funnelSteps,
    checkoutAbandonment: {
      totalCheckoutsStarted,
      submittedOrCompletedOrders,
      abandonedCount: abandonedOrders.length,
      checkoutAbandonmentRatePct,
      checkoutConversionRatePct,
      byPlan: Array.from(abandonByPlanMap.values()),
      recentAbandoned: abandonedOrders.slice(0, 12).map((o) => ({
        orderId: o.id,
        planName: o.plan_name,
        amountInr: o.amount_inr,
        createdAt: o.created_at,
      })),
    },
    engagement: {
      dau: dauSet.size,
      wau: wauSet.size,
      mau: mauSet.size,
      returningStudentsCount,
      completedAttempts,
      totalAttempts: input.attempts.length,
      studyPlannerActiveUsers: new Set(input.studySessionUsers).size,
      revisionActiveUsers: new Set(input.revisionUsers).size,
      renewalCount,
      expirationCount,
    },
    campaignPerformance,
  };
}
