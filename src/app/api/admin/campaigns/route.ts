import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { campaignUpsertSchema } from "@/lib/validation/schemas";

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data: campaigns, error } = await admin
    .from("examhub_campaigns")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ campaigns: campaigns ?? [] });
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

  const parsed = campaignUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid campaign details" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const d = parsed.data;
  const { data, error } = await admin
    .from("examhub_campaigns")
    .insert({
      slug: d.slug,
      title: d.title,
      description: d.description || null,
      badge_text: d.badgeText || null,
      applicable_plan_codes: d.applicablePlanCodes,
      coupon_id: d.couponId || null,
      starts_at: d.startsAt || null,
      expires_at: d.expiresAt || null,
      is_active: d.isActive,
      terms_and_conditions: d.termsAndConditions || null,
      created_by: session.userId,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "campaign_created",
    target_type: "campaign",
    target_id: data.id,
    metadata: { title: data.title, slug: data.slug },
  });

  return NextResponse.json({ success: true, campaign: data });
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

  const parsed = campaignUpsertSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: "Valid campaign id and fields required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const d = parsed.data;
  const { error } = await admin
    .from("examhub_campaigns")
    .update({
      slug: d.slug,
      title: d.title,
      description: d.description || null,
      badge_text: d.badgeText || null,
      applicable_plan_codes: d.applicablePlanCodes,
      coupon_id: d.couponId || null,
      starts_at: d.startsAt || null,
      expires_at: d.expiresAt || null,
      is_active: d.isActive,
      terms_and_conditions: d.termsAndConditions || null,
    })
    .eq("id", d.id!);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "campaign_updated",
    target_type: "campaign",
    target_id: d.id,
    metadata: { title: d.title, isActive: d.isActive },
  });

  return NextResponse.json({ success: true });
}
