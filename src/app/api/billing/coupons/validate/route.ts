import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { couponValidateSchema, normalizeCouponCode } from "@/lib/validation/schemas";
import { evaluateCouponForOrder, type CouponRule } from "@/lib/growth/coupons";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.profile?.account_status === "suspended") {
    return NextResponse.json({ error: "Account suspended" }, { status: 403 });
  }

  const rl = checkRateLimit(`coupon-validate:${session.userId}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many coupon validation requests. Retry in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = couponValidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter a valid coupon code" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { data: plan } = await admin
    .from("examhub_plans")
    .select("id, code, name, price_inr, is_active, is_visible")
    .eq("id", parsed.data.planId)
    .eq("is_active", true)
    .maybeSingle();

  if (!plan || (plan as { is_visible?: boolean }).is_visible === false) {
    return NextResponse.json({ error: "Plan not found or inactive" }, { status: 404 });
  }

  const cleanCode = normalizeCouponCode(parsed.data.couponCode);
  const { data: coupon, error: couponErr } = await admin
    .from("examhub_coupons")
    .select("*")
    .eq("code", cleanCode)
    .maybeSingle();

  if (couponErr?.message?.includes("does not exist")) {
    return NextResponse.json(
      { error: "Coupons require Phase 8 database migration 0011." },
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

  const result = evaluateCouponForOrder({
    coupon: coupon as CouponRule,
    planCode: plan.code,
    originalPriceInr: plan.price_inr,
    totalActiveOrRedeemedCount: totalUsed ?? 0,
    studentActiveOrRedeemedCount: userUsed ?? 0,
  });

  if (!result.valid) {
    return NextResponse.json({ error: result.error || "Coupon invalid" }, { status: 400 });
  }

  return NextResponse.json({
    valid: true,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      description: coupon.description,
    },
    originalPriceInr: result.originalPriceInr,
    discountAmountInr: result.discountAmountInr,
    finalPriceInr: result.finalPriceInr,
  });
}
