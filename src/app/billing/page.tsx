import { redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { getTechluraUpiConfig } from "@/lib/env";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { BillingClient } from "@/components/billing/billing-client";
import { FunnelBeacon } from "@/components/analytics/funnel-beacon";

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ coupon?: string }>;
}) {
  const resolvedParams = await searchParams;
  const initialCouponCode = (resolvedParams?.coupon || "").trim().toUpperCase();
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const [plansRes, ordersRes, subsRes] = await Promise.all([
    admin
      .from("examhub_plans")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    admin
      .from("examhub_orders")
      .select("id, order_reference, amount_inr, status, created_at, plan_name_snapshot, examhub_plans(name)")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("examhub_subscriptions")
      .select("id, status, starts_at, expires_at, examhub_plans(name, code)")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false }),
  ]);

  const plans = (plansRes.data ?? [])
    .filter((p) => (p as { is_visible?: boolean }).is_visible !== false)
    .map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      price_inr: p.price_inr,
      duration_days: p.duration_days,
      features: Array.isArray(p.features) ? (p.features as string[]) : [],
    }));

  const orders = (ordersRes.data ?? []).map((o) => {
    const p = Array.isArray(o.examhub_plans) ? o.examhub_plans[0] : o.examhub_plans;
    return {
      id: o.id,
      order_reference: o.order_reference,
      amount_inr: o.amount_inr,
      status: o.status,
      created_at: o.created_at,
      plan_name: (o as { plan_name_snapshot?: string | null }).plan_name_snapshot ?? p?.name ?? "Plan",
    };
  });

  const subscriptions = (subsRes.data ?? []).map((s) => {
    const p = Array.isArray(s.examhub_plans) ? s.examhub_plans[0] : s.examhub_plans;
    return {
      id: s.id,
      status: s.status,
      starts_at: s.starts_at,
      expires_at: s.expires_at,
      plan_name: p?.name ?? "Plan",
      plan_code: p?.code ?? null,
    };
  });

  const ent = session.entitlements;
  const activeSub = subscriptions.find(
    (s) =>
      s.status === "active" &&
      (!s.expires_at || new Date(s.expires_at).getTime() > Date.now())
  );
  const activePlanLabel =
    activeSub?.plan_name ||
    (ent.hasActivePro ? "Pro Plan" : ent.hasActivePlacement ? "Placement Pack" : "Free Plan");

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={ent.hasActivePro || ent.hasActivePlacement}
      planBadge={activePlanLabel}
    >
      <div className="space-y-6">
        <FunnelBeacon eventName="pricing_viewed" />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#172033]">
            Pricing Plans &amp; UPI Checkout
          </h1>
          <p className="text-sm text-[#475569]">
            Choose a student plan, optionally apply a valid promotional coupon, complete UPI
            payment, and submit your UTR reference &amp; screenshot for admin verification.
          </p>
        </div>

        <BillingClient
          plans={plans}
          orders={orders}
          subscriptions={subscriptions}
          upiConfig={getTechluraUpiConfig()}
          activePlanLabel={activePlanLabel}
          hasActivePro={ent.hasActivePro}
          hasActivePlacement={ent.hasActivePlacement}
          hasExpiredSubscription={ent.hasExpiredSubscription}
          initialCouponCode={initialCouponCode}
        />
      </div>
    </DashboardShell>
  );
}
