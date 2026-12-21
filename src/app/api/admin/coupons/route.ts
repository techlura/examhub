import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { couponUpsertSchema } from "@/lib/validation/schemas";

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data: coupons, error } = await admin
    .from("examhub_coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ coupons: coupons ?? [] });
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = couponUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid coupon fields" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const d = parsed.data;
  if (d.discountType === "percentage" && d.discountValue > 95) {
    return NextResponse.json(
      { error: "Percentage discount cannot exceed 95%." },
      { status: 400 }
    );
  }

  const payload = {
    code: d.code.toUpperCase(),
    description: d.description || null,
    discount_type: d.discountType,
    discount_value: d.discountValue,
    max_discount_inr: d.maxDiscountInr ?? null,
    applicable_plan_codes: d.applicablePlanCodes,
    max_total_redemptions: d.maxTotalRedemptions ?? null,
    per_student_limit: d.perStudentLimit,
    starts_at: d.startsAt || null,
    expires_at: d.expiresAt || null,
    is_active: d.isActive,
    created_by: session.userId,
  };

  const { data, error } = await admin
    .from("examhub_coupons")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "coupon_created",
    target_type: "coupon",
    target_id: data.id,
    metadata: { code: data.code, discountType: d.discountType, discountValue: d.discountValue },
  });

  return NextResponse.json({ success: true, coupon: data });
}

export async function PATCH(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = couponUpsertSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: "Valid coupon id and fields required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const d = parsed.data;
  const { error } = await admin
    .from("examhub_coupons")
    .update({
      code: d.code.toUpperCase(),
      description: d.description || null,
      discount_type: d.discountType,
      discount_value: d.discountValue,
      max_discount_inr: d.maxDiscountInr ?? null,
      applicable_plan_codes: d.applicablePlanCodes,
      max_total_redemptions: d.maxTotalRedemptions ?? null,
      per_student_limit: d.perStudentLimit,
      starts_at: d.startsAt || null,
      expires_at: d.expiresAt || null,
      is_active: d.isActive,
    })
    .eq("id", d.id!);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "coupon_updated",
    target_type: "coupon",
    target_id: d.id,
    metadata: { code: d.code.toUpperCase(), isActive: d.isActive },
  });

  return NextResponse.json({ success: true });
}
