import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { updatePlanSchema } from "@/lib/validation/schemas";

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

  const parsed = updatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid plan fields" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const d = parsed.data;
  const { data: prevPlan } = await admin
    .from("examhub_plans")
    .select("price_inr, is_active")
    .eq("id", d.planId)
    .maybeSingle();

  const updateFields: Record<string, unknown> = {
    name: d.name,
    description: d.description,
    price_inr: d.priceInr,
    duration_days: d.durationDays,
    is_active: d.isActive,
  };
  if (d.features) {
    updateFields.features = d.features;
  }
  if (d.isVisible !== undefined) {
    updateFields.is_visible = d.isVisible;
  }

  let { error } = await admin
    .from("examhub_plans")
    .update(updateFields)
    .eq("id", d.planId);

  if (error && error.message.toLowerCase().includes("column")) {
    delete updateFields.is_visible;
    const retry = await admin
      .from("examhub_plans")
      .update(updateFields)
      .eq("id", d.planId);
    error = retry.error;
  }

  if (error) {
    return NextResponse.json({ error: "Could not update plan" }, { status: 500 });
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "plan_updated",
    target_type: "plan",
    target_id: d.planId,
    metadata: {
      previousPriceInr: prevPlan?.price_inr ?? null,
      priceInr: d.priceInr,
      isActive: d.isActive,
      isVisible: d.isVisible ?? null,
    },
  });

  return NextResponse.json({ success: true });
}
