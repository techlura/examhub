import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { expireElapsedSubscriptions } from "@/lib/subscriptions/lifecycle";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { PricingAdminClient } from "@/components/admin/pricing-client";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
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

  await expireElapsedSubscriptions(admin);

  const [plansRes, entRes, subsRes] = await Promise.all([
    admin.from("examhub_plans").select("*").order("sort_order", { ascending: true }),
    admin.from("examhub_plan_entitlements").select("*"),
    admin
      .from("examhub_subscriptions")
      .select("id, user_id, status, starts_at, expires_at, examhub_plans(name)")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const userIds = Array.from(new Set((subsRes.data ?? []).map((s) => s.user_id)));
  const { data: profiles } =
    userIds.length > 0
      ? await admin.from("examhub_profiles").select("id, full_name, email").in("id", userIds)
      : { data: [] };

  const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const subscriptions = (subsRes.data ?? []).map((s) => {
    const prof = profMap.get(s.user_id);
    const plan = Array.isArray(s.examhub_plans) ? s.examhub_plans[0] : s.examhub_plans;
    return {
      id: s.id,
      student_name: prof?.full_name || "Student",
      student_email: prof?.email || "",
      plan_name: plan?.name || "Plan",
      status: s.status,
      starts_at: s.starts_at,
      expires_at: s.expires_at,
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
            Pricing Plans &amp; Database Entitlements
          </h1>
          <p className="text-sm text-[#475569]">
            Configure plan pricing, durations, entitlements, and view student subscriptions.
          </p>
        </div>
        <PricingAdminClient
          plans={plansRes.data ?? []}
          entitlements={entRes.data ?? []}
          subscriptions={subscriptions}
        />
      </div>
    </DashboardShell>
  );
}
