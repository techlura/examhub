import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { CampaignsAdminClient, type AdminCampaignRow } from "@/components/admin/campaigns-client";

export const dynamic = "force-dynamic";

export default async function AdminCampaignsPage() {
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

  const [campsRes, couponsRes, ordersRes] = await Promise.all([
    admin.from("examhub_campaigns").select("*").order("created_at", { ascending: false }),
    admin.from("examhub_coupons").select("id, code").order("code"),
    admin
      .from("examhub_orders")
      .select("id, campaign_id, amount_inr, status")
      .eq("status", "paid")
      .not("campaign_id", "is", null),
  ]);

  const migrationNeeded = Boolean(campsRes.error?.message?.includes("does not exist"));
  const couponMap = new Map((couponsRes.data ?? []).map((c) => [c.id, c.code]));

  const campaigns: AdminCampaignRow[] = (campsRes.data ?? []).map((c) => {
    const campOrders = (ordersRes.data ?? []).filter((o) => o.campaign_id === c.id);
    return {
      ...c,
      applicable_plan_codes: Array.isArray(c.applicable_plan_codes) ? c.applicable_plan_codes : [],
      coupon_code: c.coupon_id ? couponMap.get(c.coupon_id) ?? null : null,
      verifiedOrders: campOrders.length,
      verifiedRevenueInr: campOrders.reduce((s, o) => s + Number(o.amount_inr || 0), 0),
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
            Promotional Campaign Management
          </h1>
          <p className="text-sm text-[#475569]">
            Publish semester, welcome, placement, and referral offers to /offers and track verified
            campaign revenue.
          </p>
        </div>
        <CampaignsAdminClient
          campaigns={campaigns}
          coupons={couponsRes.data ?? []}
          migrationNeeded={migrationNeeded}
        />
      </div>
    </DashboardShell>
  );
}
