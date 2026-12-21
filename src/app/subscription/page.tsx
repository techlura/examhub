import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { syncStudentLifecycleNotifications } from "@/lib/subscriptions/lifecycle";
import { getRemainingDays, isExpiringSoon } from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatCurrencyINR, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SubscriptionManagementPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  await syncStudentLifecycleNotifications(admin, session.userId);

  const [subsRes, paymentsRes] = await Promise.all([
    admin
      .from("examhub_subscriptions")
      .select(
        "id, status, starts_at, expires_at, created_at, purchased_at, activated_at, amount_paid_inr, examhub_plans(code, name, duration_days, price_inr)"
      )
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false }),
    admin
      .from("examhub_payments")
      .select(
        "id, amount_inr, submitted_amount_inr, transaction_reference, payment_date, status, rejection_reason, verified_at, created_at, examhub_orders(order_reference, plan_name_snapshot, examhub_plans(name, code))"
      )
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const nowMs = Date.now();
  const subs = (subsRes.data ?? []).map((s) => {
    const plan = Array.isArray(s.examhub_plans) ? s.examhub_plans[0] : s.examhub_plans;
    const expMs = s.expires_at ? new Date(s.expires_at).getTime() : null;
    const effectivelyExpired =
      s.status === "expired" || (s.status === "active" && expMs !== null && expMs <= nowMs);
    return {
      id: s.id,
      status: effectivelyExpired ? "expired" : s.status,
      starts_at: s.starts_at,
      expires_at: s.expires_at,
      purchased_at: (s as { purchased_at?: string | null }).purchased_at || s.created_at,
      activated_at: (s as { activated_at?: string | null }).activated_at || s.starts_at,
      amount_paid_inr: (s as { amount_paid_inr?: number | null }).amount_paid_inr ?? plan?.price_inr ?? null,
      plan_name: plan?.name ?? "Plan",
      plan_code: plan?.code ?? "",
      duration_days: plan?.duration_days ?? null,
    };
  });

  const activeSubs = subs.filter((s) => s.status === "active");
  const primaryActive = activeSubs[0] ?? null;
  const previousSubs = subs.filter((s) => s.id !== primaryActive?.id);

  const payments = (paymentsRes.data ?? []).map((p) => {
    const order = Array.isArray(p.examhub_orders) ? p.examhub_orders[0] : p.examhub_orders;
    const plan = Array.isArray(order?.examhub_plans)
      ? order.examhub_plans[0]
      : order?.examhub_plans;
    return {
      id: p.id,
      order_reference: order?.order_reference ?? "—",
      plan_name:
        (order as { plan_name_snapshot?: string | null } | undefined)?.plan_name_snapshot ??
        plan?.name ??
        "Plan",
      amount_inr:
        (p as { submitted_amount_inr?: number | null }).submitted_amount_inr ?? p.amount_inr,
      transaction_reference: p.transaction_reference,
      payment_date: (p as { payment_date?: string | null }).payment_date ?? p.created_at.slice(0, 10),
      status: p.status as "pending" | "verified" | "rejected",
      rejection_reason: p.rejection_reason,
      verified_at: p.verified_at,
      created_at: p.created_at,
    };
  });

  const pendingPayments = payments.filter((p) => p.status === "pending");
  const rejectedPayments = payments.filter((p) => p.status === "rejected");

  const ent = session.entitlements;
  const hasPaidAccess = ent.hasActivePro || ent.hasActivePlacement;
  const remainingDays = primaryActive ? getRemainingDays(primaryActive.expires_at, nowMs) : null;
  const expiringSoon = primaryActive
    ? isExpiringSoon(primaryActive.expires_at, 5, nowMs)
    : false;
  const progressPct =
    primaryActive && primaryActive.duration_days && remainingDays !== null
      ? Math.min(100, Math.round((remainingDays / Math.max(1, primaryActive.duration_days)) * 100))
      : primaryActive
        ? 100
        : 0;

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={hasPaidAccess}
      planBadge={primaryActive?.plan_name || (hasPaidAccess ? "Paid Plan" : "Free Plan")}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172033]">
              Subscription &amp; Billing Management
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Track your active plan, remaining validity, renewal options, and verified UPI payment
              records.
            </p>
          </div>
          <Button asChild>
            <Link href="/billing">
              <CreditCard className="mr-2 h-4 w-4" />
              {primaryActive ? "Renew or Upgrade Plan" : "Upgrade Plan (₹99+)"}
            </Link>
          </Button>
        </div>

        {/* Expiry Warning / Expired Alert */}
        {expiringSoon && primaryActive && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
              <div>
                <p className="font-bold">
                  Your {primaryActive.plan_name} expires in {remainingDays} day
                  {remainingDays === 1 ? "" : "s"}
                </p>
                <p className="text-xs">
                  Renew early to extend directly from {formatDateTime(primaryActive.expires_at!)} —
                  zero remaining days are lost.
                </p>
              </div>
            </div>
            <Button asChild size="sm">
              <Link href="/billing">Renew Early</Link>
            </Button>
          </div>
        )}

        {ent.hasExpiredSubscription && !hasPaidAccess && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-bold">Your Paid Subscription Has Expired</p>
                <p className="text-xs">
                  Paid question banks are paused, while your 4 free branch tests and previous test
                  results remain accessible. Renew anytime to reactivate access.
                </p>
              </div>
            </div>
            <Button asChild size="sm">
              <Link href="/billing">Renew Subscription</Link>
            </Button>
          </div>
        )}

        {/* Current Plan & Entitlements */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CalendarClock className="h-5 w-5 text-[#2563EB]" />
                  Current Plan Status
                </CardTitle>
                <Badge variant={primaryActive ? "success" : "secondary"}>
                  {primaryActive ? "Active" : "Free Plan"}
                </Badge>
              </div>
              <CardDescription>
                {primaryActive
                  ? "Verified active subscription details"
                  : "4 Free Branch Sample Tests included on the Free Tier"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {primaryActive ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      <p className="text-xs text-[#475569]">Plan Name</p>
                      <p className="mt-0.5 font-bold text-[#172033]">
                        {primaryActive.plan_name}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      <p className="text-xs text-[#475569]">Remaining Validity</p>
                      <p className="mt-0.5 font-bold text-[#2563EB]">
                        {remainingDays !== null ? `${remainingDays} days remaining` : "No expiry"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      <p className="text-xs text-[#475569]">Purchase / Submission Date</p>
                      <p className="mt-0.5 text-xs font-semibold text-[#172033]">
                        {formatDateTime(primaryActive.purchased_at)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      <p className="text-xs text-[#475569]">Activation Date</p>
                      <p className="mt-0.5 text-xs font-semibold text-[#172033]">
                        {formatDateTime(primaryActive.activated_at)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:col-span-2">
                      <p className="text-xs text-[#475569]">Expiry Date (Server Enforced)</p>
                      <p className="mt-0.5 text-xs font-semibold text-[#172033]">
                        {primaryActive.expires_at
                          ? formatDateTime(primaryActive.expires_at)
                          : "Unlimited"}
                      </p>
                    </div>
                  </div>
                  {remainingDays !== null && (
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-[#475569]">
                        <span>Remaining Cycle</span>
                        <span>{progressPct}% left</span>
                      </div>
                      <Progress value={progressPct} className="h-2" />
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#475569]">
                  You are currently on the <strong>Free Plan (₹0)</strong>. Upgrade to Monthly
                  (₹99), Quarterly (₹249), Annual (₹799), or Placement Pack (₹199) to unlock full
                  question banks.
                </div>
              )}

              {activeSubs.length > 1 && (
                <div className="space-y-2 rounded-xl border border-blue-200 bg-[#EFF6FF]/60 p-3 text-xs">
                  <p className="font-bold text-[#172033]">Additional Active Entitlements</p>
                  {activeSubs.slice(1).map((sub) => (
                    <div key={sub.id} className="flex justify-between">
                      <span>{sub.plan_name}</span>
                      <span>
                        {sub.expires_at
                          ? `Expires ${formatDateTime(sub.expires_at)}`
                          : "Active"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                Active Feature Entitlements
              </CardTitle>
              <CardDescription>Server-enforced permissions for your account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {[
                ["4 Free Branch Sample Tests", true],
                ["Full Branch & Semester Bank", ent.canAccessBranchBank],
                ["Unit & Subject Practice Tests", ent.canAccessUnitTests],
                ["Semester Model Exams & PYQs", ent.canAccessSemesterModels],
                ["Arrear Prep & Grand Mocks", ent.canAccessArrearPrep],
                ["Placement Preparation Pack", ent.canAccessPlacementPack],
              ].map(([label, enabled]) => (
                <div
                  key={label as string}
                  className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2"
                >
                  <span className="font-medium text-[#172033]">{label as string}</span>
                  <Badge variant={enabled ? "success" : "secondary"}>
                    {enabled ? "Unlocked" : "Locked"}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Pending Verification Requests */}
        {pendingPayments.length > 0 && (
          <Card className="border-amber-200 bg-amber-50/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-4 w-4 text-[#F59E0B]" />
                Pending Payment Verification ({pendingPayments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {pendingPayments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#172033]">
                      {p.plan_name} — {formatCurrencyINR(p.amount_inr)}
                    </p>
                    <p className="text-xs text-[#475569]">
                      Order {p.order_reference} • UTR{" "}
                      <span className="font-mono font-semibold">{p.transaction_reference}</span> •
                      Paid {p.payment_date}
                    </p>
                  </div>
                  <Badge variant="warning">Awaiting Admin Verification</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Rejected Payments Alert */}
        {rejectedPayments.length > 0 && (
          <Card className="border-red-200 bg-red-50/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-red-900">
                <XCircle className="h-4 w-4 text-red-600" />
                Rejected Payment Requests ({rejectedPayments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {rejectedPayments.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-red-200 bg-white p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#172033]">
                      {p.plan_name} ({formatCurrencyINR(p.amount_inr)}) • UTR{" "}
                      {p.transaction_reference}
                    </span>
                    <Badge variant="destructive">Rejected</Badge>
                  </div>
                  <p className="mt-1 text-xs text-red-700">
                    Reason: {p.rejection_reason || "Could not verify transaction reference."}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Complete Payment History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment History ({payments.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-sm text-[#475569]">
                No payment submissions yet. Visit Pricing Plans when you are ready to upgrade.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                      <th className="py-2.5 pr-4">Order Ref</th>
                      <th className="py-2.5 pr-4">Plan</th>
                      <th className="py-2.5 pr-4">Amount</th>
                      <th className="py-2.5 pr-4">UTR Reference</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5">Submitted / Verified</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                          {p.order_reference}
                        </td>
                        <td className="py-2.5 pr-4">{p.plan_name}</td>
                        <td className="py-2.5 pr-4 font-semibold">
                          {formatCurrencyINR(p.amount_inr)}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs">
                          {p.transaction_reference}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge
                            variant={
                              p.status === "verified"
                                ? "success"
                                : p.status === "rejected"
                                  ? "destructive"
                                  : "warning"
                            }
                            className="capitalize"
                          >
                            {p.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-xs text-[#475569]">
                          <div>Submitted: {formatDateTime(p.created_at)}</div>
                          {p.verified_at && (
                            <div className="text-[#16A34A]">
                              Processed: {formatDateTime(p.verified_at)}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Previous / Historical Subscriptions */}
        {previousSubs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckCircle2 className="h-4 w-4 text-[#475569]" />
                Previous Plans &amp; Subscription History
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {previousSubs.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#172033]">{sub.plan_name}</p>
                    <p className="text-xs text-[#475569]">
                      Started {formatDateTime(sub.starts_at)} •{" "}
                      {sub.expires_at
                        ? `Ended / Expiry ${formatDateTime(sub.expires_at)}`
                        : "Unlimited"}
                    </p>
                  </div>
                  <Badge variant="secondary" className="capitalize">
                    {sub.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
