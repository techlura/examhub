import { redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/env";
import {
  buildDeterministicReferralCode,
  maskReferredStudentLabel,
} from "@/lib/growth/referrals";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ReferralsClient } from "@/components/growth/referrals-client";

export const dynamic = "force-dynamic";

export default async function ReferralsPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const [settingsRes, codeRes, referralsRes, rewardsRes] = await Promise.all([
    admin.from("examhub_referral_settings").select("*").limit(1).maybeSingle(),
    admin
      .from("examhub_referral_codes")
      .select("code")
      .eq("user_id", session.userId)
      .maybeSingle(),
    admin
      .from("examhub_referrals")
      .select("id, status, reward_amount_inr, qualified_at, rewarded_at, created_at")
      .eq("referrer_id", session.userId)
      .order("created_at", { ascending: false }),
    admin
      .from("examhub_referral_rewards")
      .select("id, reward_amount_inr, reward_type, status, notes, created_at")
      .eq("referrer_id", session.userId)
      .order("created_at", { ascending: false }),
  ]);

  const migrationNeeded = Boolean(codeRes.error?.message?.includes("does not exist"));
  let referralCode: string | null = codeRes.data?.code ?? null;

  if (!migrationNeeded && !referralCode) {
    const candidate = buildDeterministicReferralCode(
      session.profile.full_name,
      session.userId
    );
    const { data: upserted } = await admin
      .from("examhub_referral_codes")
      .upsert(
        { user_id: session.userId, code: candidate, is_active: true },
        { onConflict: "user_id" }
      )
      .select("code")
      .maybeSingle();
    referralCode = upserted?.code ?? candidate;
  }

  const shareUrl = referralCode
    ? `${getAppUrl()}/register?ref=${encodeURIComponent(referralCode)}`
    : `${getAppUrl()}/register`;

  const anonymizedReferrals = (referralsRes.data ?? []).map((r, idx) => ({
    id: r.id,
    referredLabel: maskReferredStudentLabel(r.id, idx),
    status: r.status,
    rewardAmountInr: r.reward_amount_inr,
    qualifiedAt: r.qualified_at,
    rewardedAt: r.rewarded_at,
    createdAt: r.created_at,
  }));

  const ent = session.entitlements;

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={ent.hasActivePro || ent.hasActivePlacement}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">
            Refer &amp; Earn Promotional Credits
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Invite engineering &amp; school classmates to TECHLURA ExamHub and track verified
            referral rewards.
          </p>
        </div>

        <ReferralsClient
          referralCode={referralCode}
          shareUrl={shareUrl}
          settings={{
            isEnabled: settingsRes.data?.is_enabled ?? true,
            rewardAmountInr: settingsRes.data?.reward_amount_inr ?? 50,
            minPurchaseInr: settingsRes.data?.min_purchase_inr ?? 99,
          }}
          referrals={anonymizedReferrals}
          rewards={rewardsRes.data ?? []}
          migrationNeeded={migrationNeeded}
        />
      </div>
    </DashboardShell>
  );
}
