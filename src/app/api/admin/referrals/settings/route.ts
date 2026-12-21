import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { referralSettingsSchema } from "@/lib/validation/schemas";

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

  const parsed = referralSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid referral settings" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data: existing } = await admin
    .from("examhub_referral_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await admin
      .from("examhub_referral_settings")
      .update({
        is_enabled: parsed.data.isEnabled,
        reward_amount_inr: parsed.data.rewardAmountInr,
        min_purchase_inr: parsed.data.minPurchaseInr,
        updated_by: session.userId,
      })
      .eq("id", existing.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    const { error } = await admin.from("examhub_referral_settings").insert({
      is_enabled: parsed.data.isEnabled,
      reward_amount_inr: parsed.data.rewardAmountInr,
      min_purchase_inr: parsed.data.minPurchaseInr,
      updated_by: session.userId,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "referral_settings_updated",
    target_type: "referral_settings",
    target_id: existing?.id ?? null,
    metadata: parsed.data,
  });

  return NextResponse.json({ success: true });
}
