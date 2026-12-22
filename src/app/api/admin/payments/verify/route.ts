import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { verifyPaymentSchema } from "@/lib/validation/schemas";
import { computeRenewalExpiry } from "@/lib/subscriptions/access";
import { processPostVerificationGrowthHooks } from "@/lib/growth/reward-processor";
import { logServerEvent } from "@/lib/logging/logger";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin || !session.roleVerified) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = verifyPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification payload" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { paymentId, decision, rejectionReason, adminNotes } = parsed.data;

  // Prefer single-transaction atomic PostgreSQL RPC when migration 0010 is installed
  const rpcRes = await admin.rpc("examhub_verify_payment_atomic", {
    p_payment_id: paymentId,
    p_admin_id: session.userId,
    p_decision: decision,
    p_rejection_reason: rejectionReason ?? null,
    p_admin_notes: adminNotes ?? null,
  });

  if (rpcRes.error) {
    const rpcErrCode = (rpcRes.error as { code?: string }).code ?? "";
    const rpcErrMsg = (rpcRes.error.message || "").toLowerCase();
    const isRpcMissing =
      rpcErrCode === "42883" ||
      rpcErrCode === "PGRST202" ||
      rpcErrMsg.includes("could not find the function") ||
      rpcErrMsg.includes("does not exist");

    if (!isRpcMissing) {
      logServerEvent({
        level: "error",
        category: "payment",
        message: rpcRes.error.message || "Payment verification RPC failed",
        context: { paymentId, decision },
      });
      return NextResponse.json(
        { error: "Payment verification failed. Please retry." },
        { status: 500 }
      );
    }
  } else if (rpcRes.data) {
    const out = rpcRes.data as {
      ok?: boolean;
      httpStatus?: number;
      error?: string;
      status?: string;
      subscriptionId?: string;
      expiresAt?: string | null;
    };
    if (!out.ok) {
      logServerEvent({
        level: "warn",
        category: "payment",
        message: out.error || "Atomic payment verification rejected",
        context: { paymentId, decision },
      });
      return NextResponse.json(
        { error: out.error || "Verification failed" },
        { status: out.httpStatus || 409 }
      );
    }
    await processPostVerificationGrowthHooks({
      admin,
      paymentId,
      decision,
    });
    return NextResponse.json({
      success: true,
      status: out.status,
      subscriptionId: out.subscriptionId ?? null,
      expiresAt: out.expiresAt ?? null,
    });
  }

  // Fallback atomic optimistic locking if migration 0010 RPC is not yet created
  const { data: payment } = await admin
    .from("examhub_payments")
    .select("*, examhub_orders(*, examhub_plans(*))")
    .eq("id", paymentId)
    .maybeSingle();

  if (!payment) {
    return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
  }

  if (payment.status !== "pending") {
    return NextResponse.json(
      { error: `Payment is already ${payment.status}` },
      { status: 409 }
    );
  }

  const nowDate = new Date();
  const nowIso = nowDate.toISOString();

  if (decision === "rejected") {
    const cleanReason =
      (rejectionReason || "").trim() || "Transaction reference could not be verified.";

    // Atomic conditional update: only succeeds if still `pending`
    const { data: rejectedRow, error: rejErr } = await admin
      .from("examhub_payments")
      .update({
        status: "rejected",
        verified_by: session.userId,
        verified_at: nowIso,
        rejection_reason: cleanReason,
        admin_notes: adminNotes || null,
      })
      .eq("id", paymentId)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (rejErr || !rejectedRow) {
      return NextResponse.json(
        { error: "Payment was already processed by another request." },
        { status: 409 }
      );
    }

    await admin
      .from("examhub_orders")
      .update({ status: "rejected" })
      .eq("id", payment.order_id);

    await admin.from("examhub_notifications").insert({
      user_id: payment.user_id,
      title: "Payment Verification Rejected",
      message: `Payment (${payment.transaction_reference}) was rejected: ${cleanReason}`,
      category: "payment",
    });

    await admin.from("examhub_audit_logs").insert({
      actor_id: session.userId,
      action: "payment_rejected",
      target_type: "payment",
      target_id: paymentId,
      metadata: {
        orderId: payment.order_id,
        txRef: payment.transaction_reference,
        reason: cleanReason,
      },
    });

    await processPostVerificationGrowthHooks({
      admin,
      paymentId,
      decision: "rejected",
    });

    return NextResponse.json({ success: true, status: "rejected" });
  }

  const order = Array.isArray(payment.examhub_orders)
    ? payment.examhub_orders[0]
    : payment.examhub_orders;
  const plan = Array.isArray(order?.examhub_plans)
    ? order.examhub_plans[0]
    : order?.examhub_plans;

  if (!order || !plan) {
    return NextResponse.json({ error: "Linked order or plan missing" }, { status: 400 });
  }

  const submittedAmt =
    (payment as { submitted_amount_inr?: number | null }).submitted_amount_inr ??
    payment.amount_inr;
  if (Number(submittedAmt) !== Number(order.amount_inr)) {
    return NextResponse.json(
      { error: "Payment amount does not match the order price snapshot." },
      { status: 409 }
    );
  }

  // Prevent verifying duplicate transaction reference
  const { data: dupTx } = await admin
    .from("examhub_payments")
    .select("id")
    .ilike("transaction_reference", payment.transaction_reference)
    .eq("status", "verified")
    .neq("id", paymentId)
    .limit(1);

  if (dupTx && dupTx.length > 0) {
    return NextResponse.json(
      { error: "Duplicate transaction reference has already been verified." },
      { status: 409 }
    );
  }

  // Atomic conditional status transition (`status = 'pending'`) blocks double activation
  const { data: updatedPayment, error: payUpdateErr } = await admin
    .from("examhub_payments")
    .update({
      status: "verified",
      verified_by: session.userId,
      verified_at: nowIso,
      admin_notes: adminNotes || null,
    })
    .eq("id", paymentId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (payUpdateErr || !updatedPayment) {
    return NextResponse.json(
      { error: "Verification conflict (already processed or duplicate transaction reference)." },
      { status: 409 }
    );
  }

  await admin.from("examhub_orders").update({ status: "paid" }).eq("id", order.id);

  // Preserve remaining days if renewing/extending an existing active subscription for the same product
  const { data: activeExisting } = await admin
    .from("examhub_subscriptions")
    .select("id, expires_at")
    .eq("user_id", payment.user_id)
    .eq("product_id", plan.product_id)
    .eq("status", "active")
    .order("expires_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const durationDays =
    (order as { duration_days_snapshot?: number | null }).duration_days_snapshot ??
    plan.duration_days;
  const planName =
    (order as { plan_name_snapshot?: string | null }).plan_name_snapshot ?? plan.name;

  const expiresAt = computeRenewalExpiry(
    durationDays,
    activeExisting?.expires_at ?? null,
    nowDate
  );

  if (activeExisting) {
    await admin
      .from("examhub_subscriptions")
      .update({ status: "cancelled" })
      .eq("id", activeExisting.id)
      .eq("status", "active");
  }

  let { data: sub, error: subErr } = await admin
    .from("examhub_subscriptions")
    .insert({
      user_id: payment.user_id,
      plan_id: plan.id,
      product_id: plan.product_id,
      status: "active",
      starts_at: nowIso,
      expires_at: expiresAt,
      payment_id: payment.id,
      order_id: order.id,
      verified_by: session.userId,
      purchased_at: payment.created_at,
      activated_at: nowIso,
      renewed_from_subscription_id: activeExisting?.id ?? null,
      amount_paid_inr: payment.amount_inr,
    })
    .select("id")
    .single();

  if (subErr && subErr.message.toLowerCase().includes("column")) {
    const retry = await admin
      .from("examhub_subscriptions")
      .insert({
        user_id: payment.user_id,
        plan_id: plan.id,
        product_id: plan.product_id,
        status: "active",
        starts_at: nowIso,
        expires_at: expiresAt,
      })
      .select("id")
      .single();
    sub = retry.data;
    subErr = retry.error;
  }

  await admin.from("examhub_product_access").upsert(
    {
      user_id: payment.user_id,
      product_id: plan.product_id,
      subscription_id: sub?.id ?? null,
      granted_at: nowIso,
      expires_at: expiresAt,
      is_active: true,
    },
    { onConflict: "user_id,product_id" }
  );

  await admin.from("examhub_notifications").insert({
    user_id: payment.user_id,
    title: "Payment Approved & Subscription Activated",
    message: `Your payment (${payment.transaction_reference}) has been verified and ${planName} is now active.`,
    category: "subscription",
  });

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "payment_verified",
    target_type: "payment",
    target_id: paymentId,
    metadata: {
      orderId: order.id,
      subscriptionId: sub?.id ?? null,
      planCode: plan.code,
      amountInr: payment.amount_inr,
      txRef: payment.transaction_reference,
      renewedFrom: activeExisting?.id ?? null,
    },
  });

  await processPostVerificationGrowthHooks({
    admin,
    paymentId,
    decision: "verified",
  });

  return NextResponse.json({
    success: true,
    status: "verified",
    subscriptionId: sub?.id ?? null,
    expiresAt,
  });
}
