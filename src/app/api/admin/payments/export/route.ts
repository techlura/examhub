import { NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { escapeCsvCell } from "@/lib/csv/questions";

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { data: payments } = await admin
    .from("examhub_payments")
    .select(
      "id, user_id, order_id, amount_inr, payment_method, transaction_reference, status, verified_at, rejection_reason, admin_notes, created_at, examhub_orders(order_reference, examhub_plans(code, name))"
    )
    .order("created_at", { ascending: false })
    .limit(2000);

  const userIds = Array.from(new Set((payments ?? []).map((p) => p.user_id)));
  const { data: profiles } =
    userIds.length > 0
      ? await admin.from("examhub_profiles").select("id, full_name, email").in("id", userIds)
      : { data: [] };
  const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const headers = [
    "Payment ID",
    "Order Reference",
    "Student Name",
    "Student Email",
    "Plan Code",
    "Plan Name",
    "Amount INR",
    "Counted As Revenue",
    "Status",
    "UTR / Transaction Ref",
    "Submitted At",
    "Verified At",
    "Rejection Reason",
  ];

  const rows = (payments ?? []).map((p) => {
    const prof = profMap.get(p.user_id);
    const order = Array.isArray(p.examhub_orders)
      ? p.examhub_orders[0]
      : p.examhub_orders;
    const plan = Array.isArray(order?.examhub_plans)
      ? order.examhub_plans[0]
      : order?.examhub_plans;

    return [
      p.id,
      order?.order_reference || "",
      prof?.full_name || "Student",
      prof?.email || "",
      plan?.code || "",
      plan?.name || "",
      p.amount_inr,
      p.status === "verified" ? p.amount_inr : 0,
      p.status,
      p.transaction_reference,
      p.created_at,
      p.verified_at || "",
      p.rejection_reason || "",
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="techlura-examhub-payments-revenue.csv"`,
    },
  });
}
