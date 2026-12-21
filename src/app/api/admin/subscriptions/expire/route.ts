import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { expireElapsedSubscriptions } from "@/lib/subscriptions/lifecycle";

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") || "";
  const isCronAuthorized =
    Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

  if (!isCronAuthorized) {
    const session = await getCurrentSessionContext();
    if (!session || !session.isAdmin) {
      return NextResponse.json({ error: "Admin or cron authorization required" }, { status: 403 });
    }
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const result = await expireElapsedSubscriptions(admin);
  return NextResponse.json({ success: true, ...result });
}
