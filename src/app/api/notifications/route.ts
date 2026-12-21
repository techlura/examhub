import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import { syncStudentLifecycleNotifications } from "@/lib/subscriptions/lifecycle";

const markSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  if (admin) {
    await syncStudentLifecycleNotifications(admin, session.userId);
  }

  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() && admin ? admin : supabase;
  if (!db) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const { data } = await db
    .from("examhub_notifications")
    .select("id, title, message, category, is_read, created_at")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(25);

  const notifications = data ?? [];
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = markSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notification payload" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
  if (!db) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  if (parsed.data.markAll) {
    await db
      .from("examhub_notifications")
      .update({ is_read: true })
      .eq("user_id", session.userId)
      .eq("is_read", false);
  } else if (parsed.data.id) {
    await db
      .from("examhub_notifications")
      .update({ is_read: true })
      .eq("id", parsed.data.id)
      .eq("user_id", session.userId);
  }

  return NextResponse.json({ success: true });
}
