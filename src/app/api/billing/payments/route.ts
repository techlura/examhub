import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { isValidPaymentProofPath, submitPaymentSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { recordFunnelEvent } from "@/lib/analytics/track-event";
import { logServerEvent } from "@/lib/logging/logger";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.profile?.account_status === "suspended") {
    return NextResponse.json({ error: "Account suspended" }, { status: 403 });
  }

  const rl = checkRateLimit(`submit-payment:${session.userId}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many payment submissions" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = submitPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payment details" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const {
    orderId,
    planId,
    amountPaidInr,
    paymentDate,
    transactionReference,
    proofStoragePath,
  } = parsed.data;

  // Strictly validate proof path belongs to current user's UUID folder without traversal or invalid extensions
  if (
    proofStoragePath &&
    (!proofStoragePath.startsWith(`${session.userId}/`) ||
      !isValidPaymentProofPath(proofStoragePath, session.userId))
  ) {
    return NextResponse.json({ error: "Invalid payment proof path" }, { status: 403 });
  }

  if (paymentDate) {
    const parsedMs = Date.parse(`${paymentDate}T00:00:00Z`);
    if (Number.isNaN(parsedMs) || parsedMs > Date.now() + 86_400_000) {
      return NextResponse.json(
        { error: "Payment date cannot be in the future." },
        { status: 400 }
      );
    }
  }

  // Prefer atomic transactional RPC (serializes order & UTR locks cleanly under concurrency)
  const rpcRes = await admin.rpc("examhub_submit_payment_atomic", {
    p_user_id: session.userId,
    p_order_id: orderId,
    p_plan_id: planId ?? null,
    p_amount_paid_inr: amountPaidInr ?? null,
    p_payment_date: paymentDate ?? null,
    p_transaction_reference: transactionReference,
    p_proof_storage_path: proofStoragePath || null,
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
      if (rpcErrCode === "23505" || rpcErrMsg.includes("duplicate")) {
        return NextResponse.json(
          { error: "A pending or verified payment already exists for this order or transaction reference." },
          { status: 409 }
        );
      }
      logServerEvent({
        level: "error",
        category: "payment",
        message: rpcRes.error.message || "Payment submission RPC failed",
        context: { orderId },
      });
      return NextResponse.json({ error: "Could not record payment submission" }, { status: 500 });
    }
  } else if (rpcRes.data) {
    const out = rpcRes.data as {
      ok?: boolean;
      httpStatus?: number;
      error?: string;
      payment?: Record<string, unknown>;
      order?: {
        id: string;
        order_reference: string;
        amount_inr: number;
        plan_code_snapshot?: string | null;
      };
    };
    if (!out.ok || !out.payment || !out.order) {
      return NextResponse.json(
        { error: out.error || "Could not record payment submission" },
        { status: out.httpStatus || 409 }
      );
    }

    await admin.from("examhub_notifications").insert({
      user_id: session.userId,
      title: "Payment Proof Submitted",
      message: `Your UPI reference ${transactionReference} (₹${out.order.amount_inr}) for order ${out.order.order_reference} is pending admin verification.`,
      category: "payment",
    });

    await recordFunnelEvent(admin, {
      eventName: "payment_submitted",
      userId: session.userId,
      planCode: out.order.plan_code_snapshot ?? null,
      metadata: { orderId: out.order.id, amountInr: out.order.amount_inr },
    });

    return NextResponse.json({
      success: true,
      payment: out.payment,
      message:
        "Payment submitted for verification. Paid access activates only after an administrator verifies your transaction.",
    });
  }

  // Fallback path when migration 0013 RPC is not yet installed
  const { data: order } = await admin
    .from("examhub_orders")
    .select("*")
    .eq("id", orderId)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.status === "paid" || order.status === "rejected" || order.status === "cancelled") {
    return NextResponse.json(
      {
        error: `This order is ${order.status} and cannot accept payment submissions. Please start a new order.`,
      },
      { status: 409 }
    );
  }

  if (order.status !== "pending_payment") {
    return NextResponse.json(
      { error: "A payment submission already exists for this order." },
      { status: 409 }
    );
  }

  if (planId && planId !== order.plan_id) {
    return NextResponse.json(
      { error: "Selected plan does not match this order." },
      { status: 400 }
    );
  }

  if (amountPaidInr !== undefined && amountPaidInr !== order.amount_inr) {
    return NextResponse.json(
      {
        error: `Amount paid (₹${amountPaidInr}) does not match the order price (₹${order.amount_inr}).`,
      },
      { status: 400 }
    );
  }

  // Prevent reusing any already pending or verified transaction reference (exact match, no SQL wildcards)
  const { data: candidateTxs } = await admin
    .from("examhub_payments")
    .select("id, status, transaction_reference")
    .in("status", ["pending", "verified"])
    .limit(500);

  const normalizedRef = transactionReference.trim().toLowerCase();
  const existingTx = (candidateTxs ?? []).find(
    (p) => (p.transaction_reference || "").trim().toLowerCase() === normalizedRef
  );

  if (existingTx) {
    const st = existingTx.status;
    return NextResponse.json(
      {
        error:
          st === "verified"
            ? "This transaction reference has already been verified."
            : "A pending verification request already exists for this transaction reference.",
      },
      { status: 409 }
    );
  }

  // Prevent duplicate pending payment for the same order
  const { data: existingOrderPay } = await admin
    .from("examhub_payments")
    .select("id")
    .eq("order_id", order.id)
    .in("status", ["pending", "verified"])
    .limit(1);

  if (existingOrderPay && existingOrderPay.length > 0) {
    return NextResponse.json(
      { error: "A payment submission already exists for this order." },
      { status: 409 }
    );
  }

  const baseInsert = {
    order_id: order.id,
    user_id: session.userId,
    amount_inr: order.amount_inr,
    payment_method: "manual_upi",
    transaction_reference: transactionReference,
    proof_storage_path: proofStoragePath || null,
    status: "pending",
  };

  let { data: payment, error: payErr } = await admin
    .from("examhub_payments")
    .insert({
      ...baseInsert,
      plan_id: order.plan_id,
      payment_date: paymentDate || new Date().toISOString().slice(0, 10),
      submitted_amount_inr: amountPaidInr ?? order.amount_inr,
    })
    .select("*")
    .single();

  if (payErr && payErr.message.toLowerCase().includes("column")) {
    const retry = await admin.from("examhub_payments").insert(baseInsert).select("*").single();
    payment = retry.data;
    payErr = retry.error;
  }

  if (payErr || !payment) {
    const payErrCode = (payErr as { code?: string } | null)?.code ?? "";
    if (payErrCode === "23505" || payErr?.message?.toLowerCase().includes("duplicate")) {
      return NextResponse.json(
        { error: "A pending or verified payment already exists for this order or transaction reference." },
        { status: 409 }
      );
    }
    logServerEvent({
      level: "error",
      category: "payment",
      message: payErr?.message || "Could not record payment submission",
      context: { orderId: order.id },
    });
    return NextResponse.json({ error: "Could not record payment submission" }, { status: 500 });
  }

  await admin
    .from("examhub_orders")
    .update({ status: "pending_verification" })
    .eq("id", order.id);

  await admin.from("examhub_notifications").insert({
    user_id: session.userId,
    title: "Payment Proof Submitted",
    message: `Your UPI reference ${transactionReference} (₹${order.amount_inr}) for order ${order.order_reference} is pending admin verification.`,
    category: "payment",
  });

  await recordFunnelEvent(admin, {
    eventName: "payment_submitted",
    userId: session.userId,
    planCode: (order as { plan_code_snapshot?: string | null }).plan_code_snapshot ?? null,
    metadata: { orderId: order.id, amountInr: order.amount_inr },
  });

  return NextResponse.json({
    success: true,
    payment,
    message:
      "Payment submitted for verification. Paid access activates only after an administrator verifies your transaction.",
  });
}
