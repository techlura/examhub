import type { SupabaseClient } from "@supabase/supabase-js";
import type { FunnelEventName } from "@/lib/analytics/growth-intelligence";

export async function recordFunnelEvent(
  db: SupabaseClient | null,
  params: {
    eventName: FunnelEventName;
    userId?: string | null;
    anonymousId?: string | null;
    planCode?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  if (!db) return;
  try {
    await db.from("examhub_analytics_events").insert({
      event_name: params.eventName,
      user_id: params.userId ?? null,
      anonymous_id: params.anonymousId ?? null,
      plan_code: params.planCode ?? null,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Non-blocking telemetry: safely ignore if migration 0011 table is not created yet
  }
}
