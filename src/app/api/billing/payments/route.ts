import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { submitPaymentSchema } from "@/lib/validation/schemas";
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

  // Verify proof path belongs to current user if provided
  if (proofStoragePath && !proofStoragePath.startsWith(`${session.userId}/`)) {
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

  const { data: order } = await admin
    .from("examhub_orders")
    .select("*")
    .eq("id", orderId)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.status === "paid") {
    return NextResponse.json({ error: "Order is already paid and verified" }, { status: 400 });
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

  // Prevent reusing any already pending or verified transaction reference
  const { data: existingTx } = await admin
    .from("examhub_payments")
    .select("id, status")
    .ilike("transaction_reference", transactionReference)
    .in("status", ["pending", "verified"])
    .limit(1);

  if (existingTx && existingTx.length > 0) {
    const st = existingTx[0].status;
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
