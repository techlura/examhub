import type { SupabaseClient } from "@supabase/supabase-js";
import { getRemainingDays, isExpiringSoon } from "./access";
import { logServerEvent } from "../logging/logger";

export interface ExpirySweepResult {
  expiredSubscriptions: number;
  deactivatedProductAccess: number;
}

/**
 * Returns true ONLY when Supabase/PostgREST reports that the RPC function itself is missing
 * (e.g., before migration 0010/0012 is installed). Permission errors (42501), relation errors (42P01),
 * outages, and unexpected database errors MUST return false so callers fail closed.
 */
export function isMissingRpcError(
  err: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!err) return false;
  const code = (err.code ?? "").trim().toUpperCase();
  if (code === "42883" || code === "PGRST202") {
    return true;
  }
  const msg = (err.message ?? "").toLowerCase();
  if (msg.includes("could not find the function")) {
    return true;
  }
  return msg.includes("function") && msg.includes("does not exist");
}

/**
 * Marks elapsed active subscriptions as `expired` and revokes stale product access
 * without ever deleting historical subscription or payment records.
 */
export async function expireElapsedSubscriptions(
  admin: SupabaseClient,
  nowDate: Date = new Date()
): Promise<ExpirySweepResult> {
  // Prefer server-side atomic SQL function when migration 0010/0012 is installed
  let rpcRes: { data: unknown; error: { code?: string | null; message?: string | null } | null };
  try {
    rpcRes = await admin.rpc("examhub_expire_elapsed_subscriptions");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Subscription expiry RPC network failure";
    logServerEvent({
      level: "error",
      category: "cron",
      message: msg,
    });
    throw err instanceof Error ? err : new Error(msg);
  }

  if (!rpcRes.error) {
    if (rpcRes.data && typeof rpcRes.data === "object") {
      const d = rpcRes.data as Record<string, unknown>;
      return {
        expiredSubscriptions: Number(d.expiredSubscriptions ?? 0),
        deactivatedProductAccess: Number(d.deactivatedProductAccess ?? 0),
      };
    }
    const invalidMsg = "Subscription expiry RPC returned an unexpected empty response";
    logServerEvent({
      level: "error",
      category: "cron",
      message: invalidMsg,
    });
    throw new Error(invalidMsg);
  }

  if (!isMissingRpcError(rpcRes.error)) {
    const errMsg = rpcRes.error.message || "Subscription expiry RPC failed";
    logServerEvent({
      level: "error",
      category: "cron",
      message: errMsg,
      context: { code: rpcRes.error.code ?? null },
    });
    throw new Error(errMsg);
  }

  const nowIso = nowDate.toISOString();
  const { data: elapsedSubs, error: elapsedErr } = await admin
    .from("examhub_subscriptions")
    .select("id, user_id, product_id, expires_at, examhub_plans(name)")
    .eq("status", "active")
    .not("expires_at", "is", null)
    .lte("expires_at", nowIso);

  if (elapsedErr) {
    logServerEvent({
      level: "error",
      category: "cron",
      message: elapsedErr.message || "Failed to query elapsed subscriptions",
      context: { code: (elapsedErr as { code?: string | null }).code ?? null },
    });
    throw new Error(elapsedErr.message || "Failed to query elapsed subscriptions");
  }

  let expiredSubscriptions = 0;
  let deactivatedProductAccess = 0;

  for (const row of elapsedSubs ?? []) {
    const { data: updated } = await admin
      .from("examhub_subscriptions")
      .update({ status: "expired" })
      .eq("id", row.id)
      .eq("status", "active")
      .select("id");

    if (updated && updated.length > 0) {
      expiredSubscriptions += 1;

      const { data: stillActive } = await admin
        .from("examhub_subscriptions")
        .select("id, expires_at")
        .eq("user_id", row.user_id)
        .eq("product_id", row.product_id)
        .eq("status", "active");

      const hasValidOther = (stillActive ?? []).some(
        (s) => !s.expires_at || new Date(s.expires_at).getTime() > nowDate.getTime()
      );

      if (!hasValidOther) {
        await admin
          .from("examhub_product_access")
          .update({ is_active: false })
          .eq("user_id", row.user_id)
          .eq("product_id", row.product_id)
          .eq("is_active", true);
        deactivatedProductAccess += 1;
      }

      const plan = Array.isArray(row.examhub_plans)
        ? row.examhub_plans[0]
        : row.examhub_plans;
      const planName = plan?.name || "Subscription";
      const msg = `Your ${planName} subscription has expired. Renew anytime to restore paid test access while keeping your exam history.`;

      const { data: existingNotif } = await admin
        .from("examhub_notifications")
        .select("id")
        .eq("user_id", row.user_id)
        .eq("title", "Subscription Expired")
        .eq("message", msg)
        .limit(1);

      if (!existingNotif || existingNotif.length === 0) {
        await admin.from("examhub_notifications").insert({
          user_id: row.user_id,
          title: "Subscription Expired",
          message: msg,
          category: "subscription",
        });
      }
    }
  }

  return { expiredSubscriptions, deactivatedProductAccess };
}

/**
 * Scheduled maintenance job for Vercel Cron: sends deduplicated 5-day expiry reminders
 * to all active subscribers approaching expiration.
 */
export async function syncAllExpiringSoonReminders(
  admin: SupabaseClient,
  nowDate: Date = new Date()
): Promise<{ remindersSent: number }> {
  const nowMs = nowDate.getTime();
  const fiveDaysIso = new Date(nowMs + 5 * 86_400_000).toISOString();

  const { data: candidates } = await admin
    .from("examhub_subscriptions")
    .select("id, user_id, expires_at, examhub_plans(name)")
    .eq("status", "active")
    .not("expires_at", "is", null)
    .gt("expires_at", nowDate.toISOString())
    .lte("expires_at", fiveDaysIso);

  let remindersSent = 0;
  for (const sub of candidates ?? []) {
    if (!sub.expires_at) continue;
    const daysLeft = getRemainingDays(sub.expires_at, nowMs);
    if (daysLeft === null || daysLeft <= 0) continue;

    const plan = Array.isArray(sub.examhub_plans)
      ? sub.examhub_plans[0]
      : sub.examhub_plans;
    const planName = plan?.name || "Subscription";
    const eventKey = `sub_expiring_${sub.id}_${sub.expires_at.slice(0, 10)}`;
    const title = "Subscription Expiring Soon — Renewal Reminder";
    const msg = `Your ${planName} expires in ${daysLeft} day${
      daysLeft === 1 ? "" : "s"
    } (${sub.expires_at.slice(0, 10)}). Renew early to extend seamlessly without losing remaining days.`;

    const { data: existing } = await admin
      .from("examhub_notifications")
      .select("id")
      .eq("user_id", sub.user_id)
      .eq("title", title)
      .ilike("message", `%${planName}%${sub.expires_at.slice(0, 10)}%`)
      .limit(1);

    if (existing && existing.length > 0) continue;

    const { error } = await admin.from("examhub_notifications").insert({
      user_id: sub.user_id,
      title,
      message: msg,
      category: "subscription",
      event_key: eventKey,
    });

    if (error && error.message.toLowerCase().includes("column")) {
      const retry = await admin.from("examhub_notifications").insert({
        user_id: sub.user_id,
        title,
        message: msg,
        category: "subscription",
      });
      if (!retry.error) remindersSent += 1;
    } else if (!error) {
      remindersSent += 1;
    }
  }

  return { remindersSent };
}

/**
 * Generates deduplicated in-app expiry & renewal reminder notifications for a student
 * when an active subscription is within 5 days of expiring.
 */
export async function syncStudentLifecycleNotifications(
  admin: SupabaseClient,
  userId: string,
  nowDate: Date = new Date()
): Promise<void> {
  const nowMs = nowDate.getTime();
  try {
    await expireElapsedSubscriptions(admin, nowDate);
  } catch (err) {
    logServerEvent({
      level: "warn",
      category: "cron",
      message: err instanceof Error ? err.message : "Lifecycle expiry check skipped",
    });
    return;
  }

  const { data: activeSubs } = await admin
    .from("examhub_subscriptions")
    .select("id, expires_at, examhub_plans(name)")
    .eq("user_id", userId)
    .eq("status", "active");

  for (const sub of activeSubs ?? []) {
    if (!sub.expires_at) continue;
    if (!isExpiringSoon(sub.expires_at, 5, nowMs)) continue;

    const daysLeft = getRemainingDays(sub.expires_at, nowMs);
    const plan = Array.isArray(sub.examhub_plans)
      ? sub.examhub_plans[0]
      : sub.examhub_plans;
    const planName = plan?.name || "Subscription";

    const title = "Subscription Expiring Soon — Renewal Reminder";
    const msg = `Your ${planName} expires in ${daysLeft ?? 0} day${
      daysLeft === 1 ? "" : "s"
    } (${sub.expires_at.slice(0, 10)}). Renew early to extend seamlessly without losing remaining days.`;

    const { data: existing } = await admin
      .from("examhub_notifications")
      .select("id")
      .eq("user_id", userId)
      .eq("title", title)
      .ilike("message", `%${planName}%${sub.expires_at.slice(0, 10)}%`)
      .limit(1);

    if (!existing || existing.length === 0) {
      await admin.from("examhub_notifications").insert({
        user_id: userId,
        title,
        message: msg,
        category: "subscription",
      });
    }
  }
}
