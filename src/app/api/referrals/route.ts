import { NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  buildDeterministicReferralCode,
  maskReferredStudentLabel,
} from "@/lib/growth/referrals";

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const [settingsRes, codeRes, referralsRes, rewardsRes] = await Promise.all([
    admin.from("examhub_referral_settings").select("*").limit(1).maybeSingle(),
    admin
      .from("examhub_referral_codes")
      .select("id, code, is_active")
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

  if (codeRes.error?.message?.includes("does not exist")) {
    return NextResponse.json({
      migrationNeeded: true,
      referralCode: null,
      settings: { isEnabled: true, rewardAmountInr: 50, minPurchaseInr: 99 },
      referrals: [],
      rewards: [],
    });
  }

  let myCode = codeRes.data?.code ?? null;
  if (!myCode) {
    const candidate = buildDeterministicReferralCode(
      session.profile?.full_name || "TLX",
      session.userId
    );
    const { data: inserted } = await admin
      .from("examhub_referral_codes")
      .upsert(
        {
          user_id: session.userId,
          code: candidate,
          is_active: true,
        },
        { onConflict: "user_id" }
      )
      .select("code")
      .maybeSingle();
    myCode = inserted?.code ?? candidate;
  }

  // Strictly anonymize referred student identities (no emails or phone numbers exposed)
  const referrals = (referralsRes.data ?? []).map((r, idx) => ({
    id: r.id,
    referredLabel: maskReferredStudentLabel(r.id, idx),
    status: r.status,
    rewardAmountInr: r.reward_amount_inr,
    qualifiedAt: r.qualified_at,
    rewardedAt: r.rewarded_at,
    createdAt: r.created_at,
  }));

  return NextResponse.json({
    migrationNeeded: false,
    referralCode: myCode,
    settings: {
      isEnabled: settingsRes.data?.is_enabled ?? true,
      rewardAmountInr: settingsRes.data?.reward_amount_inr ?? 50,
      minPurchaseInr: settingsRes.data?.min_purchase_inr ?? 99,
    },
    referrals,
    rewards: rewardsRes.data ?? [],
  });
}
