import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

const statusSchema = z.object({
  accountStatus: z.enum(["active", "suspended"]),
  reason: z.string().trim().max(300).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: targetUserId } = await context.params;
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  if (targetUserId === session.userId) {
    return NextResponse.json({ error: "You cannot suspend your own admin account" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status payload" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const { error } = await admin
    .from("examhub_profiles")
    .update({
      account_status: parsed.data.accountStatus,
      suspended_reason:
        parsed.data.accountStatus === "suspended"
          ? parsed.data.reason || "Suspended by administrator"
          : null,
    })
    .eq("id", targetUserId);

  if (error) {
    return NextResponse.json({ error: "Could not update student status" }, { status: 500 });
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action:
      parsed.data.accountStatus === "suspended" ? "student_suspended" : "student_reactivated",
    target_type: "profile",
    target_id: targetUserId,
    metadata: { reason: parsed.data.reason ?? null },
  });

  return NextResponse.json({ success: true });
}
