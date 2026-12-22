import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { createOrderSchema, normalizeCouponCode } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  evaluateCampaignEligibility,
  evaluateCouponForOrder,
  type CampaignRule,
  type CouponRule,
} from "@/lib/growth/coupons";
import { recordFunnelEvent } from "@/lib/analytics/track-event";
import { logServerEvent } from "@/lib/logging/logger";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.profile?.account_status === "suspended") {
    return NextResponse.json({ error: "Account suspended" }, { status: 403 });
  }

  const rl = checkRateLimit(`create-order:${session.userId}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many order requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Select a valid plan" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { data: plan } = await admin
    .from("examhub_plans")
    .select("*, examhub_products(id, code)")
    .eq("id", parsed.data.planId)
    .eq("is_active", true)
    .maybeSingle();

  if (!plan || (plan as { is_visible?: boolean }).is_visible === false) {
    return NextResponse.json({ error: "Plan not found or currently unavailable" }, { status: 404 });
  }

  if (plan.price_inr <= 0) {
    return NextResponse.json(
      { error: "Free plan is already active for all registered students" },
      { status: 400 }
    );
  }

  const incomingCoupon = normalizeCouponCode(parsed.data.couponCode);
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  const orderReference = `TLX-${datePart}-${randPart}`;

  // Prefer atomic transactional RPC (locks coupon row FOR UPDATE & enforces limits under concurrency)
  const rpcRes = await admin.rpc("examhub_create_order_atomic", {
    p_user_id: session.userId,
    p_plan_id: plan.id,
    p_order_reference: orderReference,
    p_coupon_code: incomingCoupon || null,
    p_campaign_id: parsed.data.campaignId ?? null,
  });

  if (rpcRes.error) {
    const rpcErrCode = (rpcRes.error as { code?: string }).code ?? "";
    const rpcErrMsg = (rpcRes.error.message || "").toLowerCase();
    const isRpcMissing =
      rpcErrCode === "42883" ||
      rpcErrCode === "PGRST202" ||
      rpcErrMsg.includes("could not find the function") ||
      rpcErrMsg.includes("does not exist");

    if (!isRpcMissing) {
      logServerEvent({
        level: "error",
        category: "payment",
        message: rpcRes.error.message || "Order creation RPC failed",
        context: { planId: plan.id },
      });
      return NextResponse.json({ error: "Could not create order" }, { status: 500 });
    }
  } else if (rpcRes.data) {
    const out = rpcRes.data as {
      ok?: boolean;
      httpStatus?: number;
      error?: string;
      order?: Record<string, unknown>;
      pricingBreakdown?: {
        originalAmountInr: number;
        discountAmountInr: number;
        finalAmountInr: number;
        couponCode: string | null;
      };
    };
    if (!out.ok || !out.order || !out.pricingBreakdown) {
      return NextResponse.json(
        { error: out.error || "Could not create order" },
        { status: out.httpStatus || 400 }
      );
    }
    await recordFunnelEvent(admin, {
      eventName: "checkout_started",
      userId: session.userId,
      planCode: plan.code,
      metadata: {
        orderReference: out.order.order_reference,
        originalAmountInr: out.pricingBreakdown.originalAmountInr,
        discountAmountInr: out.pricingBreakdown.discountAmountInr,
        finalAmountInr: out.pricingBreakdown.finalAmountInr,
      },
    });
    return NextResponse.json({
      order: out.order,
      plan,
      pricingBreakdown: out.pricingBreakdown,
    });
  }

  // Fallback path when migration 0013 RPC is not yet installed
  let couponId: string | null = null;
  let couponCodeSnapshot: string | null = null;
  let campaignId: string | null = null;
  const originalAmountInr = plan.price_inr;
  let discountAmountInr = 0;
  let finalAmountInr = plan.price_inr;

  if (parsed.data.campaignId) {
    const { data: explicitCampaign, error: campErr } = await admin
      .from("examhub_campaigns")
      .select("id, is_active, starts_at, expires_at, applicable_plan_codes")
      .eq("id", parsed.data.campaignId)
      .maybeSingle();

    if (campErr?.message?.includes("does not exist")) {
      return NextResponse.json(
        { error: "Campaign system requires Phase 8 migration 0011." },
        { status: 503 }
      );
    }
    if (!explicitCampaign) {
      return NextResponse.json({ error: "Promotional campaign not found." }, { status: 404 });
    }
    const campCheck = evaluateCampaignEligibility({
      campaign: explicitCampaign as CampaignRule,
      planCode: plan.code,
    });
    if (!campCheck.valid) {
      return NextResponse.json(
        { error: campCheck.error || "Promotional campaign is not valid for this plan." },
        { status: 400 }
      );
    }
    campaignId = explicitCampaign.id;
  }

  if (incomingCoupon) {
    const { data: coupon, error: couponErr } = await admin
      .from("examhub_coupons")
      .select("*")
      .eq("code", incomingCoupon)
      .maybeSingle();

    if (couponErr?.message?.includes("does not exist")) {
      return NextResponse.json(
        { error: "Coupon system requires Phase 8 migration 0011." },
        { status: 503 }
      );
    }
    if (!coupon) {
      return NextResponse.json({ error: "Coupon code not found." }, { status: 404 });
    }

    const [{ count: totalUsed }, { count: userUsed }] = await Promise.all([
      admin
        .from("examhub_coupon_redemptions")
        .select("id", { count: "exact", head: true })
        .eq("coupon_id", coupon.id)
        .in("status", ["reserved", "redeemed"]),
      admin
        .from("examhub_coupon_redemptions")
        .select("id", { count: "exact", head: true })
        .eq("coupon_id", coupon.id)
        .eq("user_id", session.userId)
        .in("status", ["reserved", "redeemed"]),
    ]);

    const evalRes = evaluateCouponForOrder({
      coupon: coupon as CouponRule,
      planCode: plan.code,
      originalPriceInr: plan.price_inr,
      totalActiveOrRedeemedCount: totalUsed ?? 0,
      studentActiveOrRedeemedCount: userUsed ?? 0,
    });

    if (!evalRes.valid) {
      return NextResponse.json(
        { error: evalRes.error || "Coupon is not valid for this plan." },
        { status: 400 }
      );
    }

    couponId = coupon.id;
    couponCodeSnapshot = coupon.code;
    discountAmountInr = evalRes.discountAmountInr;
    finalAmountInr = evalRes.finalPriceInr;

    if (!campaignId) {
      const { data: linkedCamps } = await admin
        .from("examhub_campaigns")
        .select("id, is_active, starts_at, expires_at, applicable_plan_codes")
        .eq("coupon_id", coupon.id)
        .eq("is_active", true);
      const validLinked = (linkedCamps ?? []).find(
        (c) =>
          evaluateCampaignEligibility({
            campaign: c as CampaignRule,
            planCode: plan.code,
          }).valid
      );
      campaignId = validLinked?.id ?? null;
    }
  }

  const basePayload = {
    order_reference: orderReference,
    user_id: session.userId,
    plan_id: plan.id,
    amount_inr: finalAmountInr,
    currency: "INR",
    status: "pending_payment",
    payment_gateway: "manual_upi",
  };

  let { data: order, error } = await admin
    .from("examhub_orders")
    .insert({
      ...basePayload,
      plan_name_snapshot: plan.name,
      plan_code_snapshot: plan.code,
      duration_days_snapshot: plan.duration_days,
      price_inr_snapshot: finalAmountInr,
      original_amount_inr: originalAmountInr,
      discount_amount_inr: discountAmountInr,
      coupon_id: couponId,
      coupon_code_snapshot: couponCodeSnapshot,
      campaign_id: campaignId,
    })
    .select("*")
    .single();

  if (error && error.message.toLowerCase().includes("column")) {
    const retry = await admin.from("examhub_orders").insert(basePayload).select("*").single();
    order = retry.data;
    error = retry.error;
  }

  if (error || !order) {
    return NextResponse.json({ error: "Could not create order" }, { status: 500 });
  }

  if (couponId && discountAmountInr > 0) {
    await admin.from("examhub_coupon_redemptions").insert({
      coupon_id: couponId,
      user_id: session.userId,
      order_id: order.id,
      discount_amount_inr: discountAmountInr,
      status: "reserved",
    });
  }

  await recordFunnelEvent(admin, {
    eventName: "checkout_started",
    userId: session.userId,
    planCode: plan.code,
    metadata: {
      orderReference: order.order_reference,
      originalAmountInr,
      discountAmountInr,
      finalAmountInr,
    },
  });

  return NextResponse.json({
    order,
    plan,
    pricingBreakdown: {
      originalAmountInr,
      discountAmountInr,
      finalAmountInr,
      couponCode: couponCodeSnapshot,
    },
  });
}
