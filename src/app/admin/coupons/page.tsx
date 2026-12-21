import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { CouponsAdminClient, type AdminCouponRow } from "@/components/admin/coupons-client";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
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

  const [couponsRes, redemptionsRes, ordersRes] = await Promise.all([
    admin.from("examhub_coupons").select("*").order("created_at", { ascending: false }),
    admin.from("examhub_coupon_redemptions").select("coupon_id, order_id, status"),
    admin
      .from("examhub_orders")
      .select("id, coupon_id, amount_inr, status")
      .eq("status", "paid")
      .not("coupon_id", "is", null),
  ]);

  const migrationNeeded = Boolean(couponsRes.error?.message?.includes("does not exist"));

  const coupons: AdminCouponRow[] = (couponsRes.data ?? []).map((c) => {
    const reds = (redemptionsRes.data ?? []).filter((r) => r.coupon_id === c.id);
    const verifiedOrders = (ordersRes.data ?? []).filter((o) => o.coupon_id === c.id);
    return {
      ...c,
      applicable_plan_codes: Array.isArray(c.applicable_plan_codes) ? c.applicable_plan_codes : [],
      verifiedUses: reds.filter((r) => r.status === "redeemed").length,
      reservedUses: reds.filter((r) => r.status === "reserved").length,
      verifiedRevenueInr: verifiedOrders.reduce((s, o) => s + Number(o.amount_inr || 0), 0),
    };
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
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">
            Coupon &amp; Discount Management
          </h1>
          <p className="text-sm text-[#475569]">
            Create percentage or fixed-amount coupons, enforce usage limits &amp; plan
            restrictions, and monitor verified coupon revenue.
          </p>
        </div>
        <CouponsAdminClient coupons={coupons} migrationNeeded={migrationNeeded} />
      </div>
    </DashboardShell>
  );
}
