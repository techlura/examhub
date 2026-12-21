export interface RevenuePaymentRecord {
  id: string;
  user_id: string;
  plan_code: string;
  plan_name: string;
  amount_inr: number;
  status: "pending" | "verified" | "rejected";
  created_at: string;
  verified_at: string | null;
}

export interface RevenueSubscriptionRecord {
  id: string;
  user_id: string;
  plan_code: string;
  plan_name: string;
  status: "active" | "expired" | "cancelled";
  expires_at: string | null;
}

export interface PlanRevenueSummary {
  planCode: string;
  planName: string;
  verifiedSalesCount: number;
  verifiedRevenueInr: number;
  activeSubscriptions: number;
}

export interface MonthlyRevenuePoint {
  month: string; // YYYY-MM
  revenueInr: number;
  verifiedCount: number;
  rejectedCount: number;
  pendingCount: number;
}

export interface AdminRevenueReport {
  totalVerifiedRevenue: number;
  monthlyPlanRevenue: number;
  quarterlyPlanRevenue: number;
  annualPlanRevenue: number;
  placementPackRevenue: number;
  totalPaidStudents: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  pendingPayments: number;
  rejectedPayments: number;
  verifiedPaymentsCount: number;
  planBreakdown: PlanRevenueSummary[];
  monthlyTrends: MonthlyRevenuePoint[];
}

export function buildAdminRevenueReport(params: {
  payments: RevenuePaymentRecord[];
  subscriptions: RevenueSubscriptionRecord[];
  nowMs?: number;
}): AdminRevenueReport {
  const { payments, subscriptions, nowMs = Date.now() } = params;

  const verifiedPayments = payments.filter((p) => p.status === "verified");
  const pendingPayments = payments.filter((p) => p.status === "pending").length;
  const rejectedPayments = payments.filter((p) => p.status === "rejected").length;

  const totalVerifiedRevenue = verifiedPayments.reduce(
    (sum, p) => sum + Number(p.amount_inr || 0),
    0
  );

  const paidStudentIds = new Set(verifiedPayments.map((p) => p.user_id));

  const sumForPlan = (code: string) =>
    verifiedPayments
      .filter((p) => p.plan_code === code)
      .reduce((sum, p) => sum + Number(p.amount_inr || 0), 0);

  let activeSubscriptions = 0;
  let expiredSubscriptions = 0;
  const activeByPlan = new Map<string, number>();

  for (const s of subscriptions) {
    const expMs = s.expires_at ? new Date(s.expires_at).getTime() : null;
    const isElapsed = expMs !== null && !Number.isNaN(expMs) && expMs <= nowMs;
    if (s.status === "active" && !isElapsed) {
      activeSubscriptions += 1;
      activeByPlan.set(s.plan_code, (activeByPlan.get(s.plan_code) ?? 0) + 1);
    } else if (s.status === "expired" || (s.status === "active" && isElapsed)) {
      expiredSubscriptions += 1;
    }
  }

  const planAgg = new Map<string, PlanRevenueSummary>();
  for (const p of verifiedPayments) {
    const curr = planAgg.get(p.plan_code) ?? {
      planCode: p.plan_code,
      planName: p.plan_name,
      verifiedSalesCount: 0,
      verifiedRevenueInr: 0,
      activeSubscriptions: activeByPlan.get(p.plan_code) ?? 0,
    };
    curr.verifiedSalesCount += 1;
    curr.verifiedRevenueInr += Number(p.amount_inr || 0);
    planAgg.set(p.plan_code, curr);
  }
  for (const [code, cnt] of activeByPlan.entries()) {
    if (!planAgg.has(code)) {
      const sub = subscriptions.find((s) => s.plan_code === code);
      planAgg.set(code, {
        planCode: code,
        planName: sub?.plan_name || code,
        verifiedSalesCount: 0,
        verifiedRevenueInr: 0,
        activeSubscriptions: cnt,
      });
    }
  }

  const monthBuckets = new Map<string, MonthlyRevenuePoint>();
  for (const p of payments) {
    const ts = p.verified_at || p.created_at;
    const monthKey = typeof ts === "string" && ts.length >= 7 ? ts.slice(0, 7) : "unknown";
    if (monthKey === "unknown") continue;

    const pt = monthBuckets.get(monthKey) ?? {
      month: monthKey,
      revenueInr: 0,
      verifiedCount: 0,
      rejectedCount: 0,
      pendingCount: 0,
    };
    if (p.status === "verified") {
      pt.revenueInr += Number(p.amount_inr || 0);
      pt.verifiedCount += 1;
    } else if (p.status === "rejected") {
      pt.rejectedCount += 1;
    } else {
      pt.pendingCount += 1;
    }
    monthBuckets.set(monthKey, pt);
  }

  return {
    totalVerifiedRevenue,
    monthlyPlanRevenue: sumForPlan("MONTHLY_PLAN"),
    quarterlyPlanRevenue: sumForPlan("QUARTERLY_PLAN"),
    annualPlanRevenue: sumForPlan("ANNUAL_PLAN"),
    placementPackRevenue: sumForPlan("PLACEMENT_PACK"),
    totalPaidStudents: paidStudentIds.size,
    activeSubscriptions,
    expiredSubscriptions,
    pendingPayments,
    rejectedPayments,
    verifiedPaymentsCount: verifiedPayments.length,
    planBreakdown: Array.from(planAgg.values()).sort(
      (a, b) => b.verifiedRevenueInr - a.verifiedRevenueInr
    ),
    monthlyTrends: Array.from(monthBuckets.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    ),
  };
}
