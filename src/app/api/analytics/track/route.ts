import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { analyticsEventSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { recordFunnelEvent } from "@/lib/analytics/track-event";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`funnel-track:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: true });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid analytics event" }, { status: 400 });
  }

  const session = await getCurrentSessionContext();
  const db = createAdminSupabaseClient() ?? (await createServerSupabaseClient());

  await recordFunnelEvent(db, {
    eventName: parsed.data.eventName,
    userId: session?.userId ?? null,
    anonymousId: parsed.data.anonymousId ?? null,
    planCode: parsed.data.planCode ?? null,
  });

  return NextResponse.json({ ok: true });
}
