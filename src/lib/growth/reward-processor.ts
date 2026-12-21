import type { SupabaseClient } from "@supabase/supabase-js";
import { evaluateReferralRewardQualification } from "./referrals";
import { recordFunnelEvent } from "@/lib/analytics/track-event";

/**
 * Post-verification Phase 8 hooks:
 * - On rejection: releases any reserved coupon redemption so the student isn't blocked.
 * - On verification: marks reserved coupon as redeemed, logs funnel events,
 *   and issues a deduplicated referral credit only if this is a qualifying verified purchase.
 */
export async function processPostVerificationGrowthHooks(params: {
  admin: SupabaseClient;
  paymentId: string;
  decision: "verified" | "rejected";
}) {
  const { admin, paymentId, decision } = params;

  try {
    const { data: payment } = await admin
      .from("examhub_payments")
      .select(
        "id, user_id, order_id, amount_inr, status, examhub_orders(id, coupon_id, plan_code_snapshot, examhub_plans(code))"
      )
      .eq("id", paymentId)
      .maybeSingle();

    if (!payment) return;

    const order = Array.isArray(payment.examhub_orders)
      ? payment.examhub_orders[0]
      : payment.examhub_orders;
    const plan = Array.isArray(order?.examhub_plans)
      ? order.examhub_plans[0]
      : order?.examhub_plans;
    const planCode =
      (order as { plan_code_snapshot?: string | null } | undefined)?.plan_code_snapshot ??
      plan?.code ??
      null;

    if (decision === "rejected") {
      if (payment.order_id) {
        await admin
          .from("examhub_coupon_redemptions")
          .update({ status: "cancelled" })
          .eq("order_id", payment.order_id)
          .eq("status", "reserved");
      }
      return;
    }

    // Verified path: finalize reserved coupon redemption if any
    if (payment.order_id) {
      await admin
        .from("examhub_coupon_redemptions")
        .update({ status: "redeemed", payment_id: payment.id })
        .eq("order_id", payment.order_id)
        .eq("status", "reserved");
    }

    await recordFunnelEvent(admin, {
      eventName: "payment_approved",
      userId: payment.user_id,
      planCode,
      metadata: { paymentId: payment.id, amountInr: payment.amount_inr },
    });
    await recordFunnelEvent(admin, {
      eventName: "subscription_activated",
      userId: payment.user_id,
      planCode,
      metadata: { paymentId: payment.id },
    });

    // Referral Reward Check: only for referred student's first qualifying verified purchase
    const { data: referral } = await admin
      .from("examhub_referrals")
      .select("id, referrer_id, status")
      .eq("referred_user_id", payment.user_id)
      .maybeSingle();

    if (!referral) return;

    const [settingsRes, existingRefRwRes, existingPayRwRes] = await Promise.all([
      admin.from("examhub_referral_settings").select("*").limit(1).maybeSingle(),
      admin
        .from("examhub_referral_rewards")
        .select("id")
        .eq("referral_id", referral.id)
        .limit(1),
      admin
        .from("examhub_referral_rewards")
        .select("id")
        .eq("payment_id", payment.id)
        .limit(1),
    ]);

    const settingsEnabled = settingsRes.data?.is_enabled ?? true;
    const rewardAmountInr = settingsRes.data?.reward_amount_inr ?? 50;
    const minPurchaseInr = settingsRes.data?.min_purchase_inr ?? 99;

    const qual = evaluateReferralRewardQualification({
      settingsEnabled,
      rewardAmountInr,
      minPurchaseInr,
      verifiedPaymentStatus: payment.status,
      verifiedOrderAmountInr: Number(payment.amount_inr || 0),
      referralStatus: referral.status,
      hasExistingRewardForReferral: Boolean(
        existingRefRwRes.data && existingRefRwRes.data.length > 0
      ),
      hasExistingRewardForPayment: Boolean(
        existingPayRwRes.data && existingPayRwRes.data.length > 0
      ),
    });

    if (!qual.eligible) return;

    const nowIso = new Date().toISOString();
    const { error: rwErr } = await admin.from("examhub_referral_rewards").insert({
      referrer_id: referral.referrer_id,
      referral_id: referral.id,
      payment_id: payment.id,
      reward_amount_inr: rewardAmountInr,
      reward_type: "promotional_credit",
      status: "credited",
      notes: `Promotional credit issued upon admin-verified purchase (Payment ${payment.id}).`,
    });

    if (rwErr) {
      // Unique constraint protects against concurrent duplicate reward creation
      return;
    }

    await admin
      .from("examhub_referrals")
      .update({
        status: "rewarded",
        qualifying_order_id: payment.order_id,
        qualifying_payment_id: payment.id,
        reward_amount_inr: rewardAmountInr,
        qualified_at: nowIso,
        rewarded_at: nowIso,
      })
      .eq("id", referral.id);

    await admin.from("examhub_notifications").insert({
      user_id: referral.referrer_id,
      title: `Referral Reward Credited (₹${rewardAmountInr})`,
      message: `A student you referred completed a verified paid purchase! ₹${rewardAmountInr} promotional credit has been added to your referral rewards ledger.`,
      category: "system",
    });

    await admin.from("examhub_audit_logs").insert({
      actor_id: payment.user_id,
      action: "referral_reward_credited",
      target_type: "referral",
      target_id: referral.id,
      metadata: {
        referrerId: referral.referrer_id,
        paymentId: payment.id,
        rewardAmountInr,
      },
    });
  } catch {
    // Do not break verification if Phase 8 tables have not yet been migrated
  }
}
