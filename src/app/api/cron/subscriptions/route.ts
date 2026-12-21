import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  expireElapsedSubscriptions,
  syncAllExpiringSoonReminders,
} from "@/lib/subscriptions/lifecycle";
import { logServerEvent } from "@/lib/logging/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") || "";
  const isCronAuthorized =
    Boolean(cronSecret) && cronSecret!.length >= 16 && authHeader === `Bearer ${cronSecret}`;

  if (!isCronAuthorized) {
    const session = await getCurrentSessionContext();
    if (!session || !session.isAdmin) {
      logServerEvent({
        level: "warn",
        category: "cron",
        message: "Unauthorized subscription cron attempt blocked",
      });
      return NextResponse.json({ error: "Cron or admin authorization required" }, { status: 401 });
    }
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  try {
    const expiryResult = await expireElapsedSubscriptions(admin);
    const reminderResult = await syncAllExpiringSoonReminders(admin);

    logServerEvent({
      level: "info",
      category: "cron",
      message: "Daily subscription lifecycle maintenance completed",
      context: {
        expiredSubscriptions: expiryResult.expiredSubscriptions,
        deactivatedProductAccess: expiryResult.deactivatedProductAccess,
        remindersSent: reminderResult.remindersSent,
      },
    });

    return NextResponse.json({
      success: true,
      ...expiryResult,
      ...reminderResult,
    });
  } catch (err) {
    logServerEvent({
      level: "error",
      category: "cron",
      message: err instanceof Error ? err.message : "Subscription cron job failed",
    });
    return NextResponse.json({ error: "Maintenance job failed" }, { status: 500 });
  }
}
