import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { PaymentsAdminClient, type PaymentAdminRow } from "@/components/admin/payments-client";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const session = await requireAdminSession();
  if (session.dbError) {
    return (
      <DashboardShell
        userName={session.profile?.full_name || "Admin"}
        userEmail={session.email}
        studentCategory={session.profile?.student_category ?? null}
        isAdmin={true}
        hasPremium={true}
        section="admin"
      >
        <AdminDbErrorCard error={session.dbError} />
      </DashboardShell>
    );
  }
  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const { data: rawPayments } = await admin
    .from("examhub_payments")
    .select(
      "*, examhub_orders(order_reference, amount_inr, plan_name_snapshot, plan_code_snapshot, examhub_plans(name, code))"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const userIds = Array.from(
    new Set(
      (rawPayments ?? [])
        .flatMap((p) => [p.user_id, p.verified_by])
        .filter((id): id is string => Boolean(id))
    )
  );
  const { data: profiles } =
    userIds.length > 0
      ? await admin.from("examhub_profiles").select("id, full_name, email").in("id", userIds)
      : { data: [] };

  const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  // Detect duplicate TX refs across pending/verified submissions
  const txCounts = new Map<string, number>();
  for (const p of rawPayments ?? []) {
    if (p.status === "rejected") continue;
    const key = (p.transaction_reference || "").trim().toLowerCase();
    txCounts.set(key, (txCounts.get(key) ?? 0) + 1);
  }

  const payments: PaymentAdminRow[] = await Promise.all(
    (rawPayments ?? []).map(async (p) => {
      const prof = profMap.get(p.user_id);
      const verifier = p.verified_by ? profMap.get(p.verified_by) : null;
      const order = Array.isArray(p.examhub_orders) ? p.examhub_orders[0] : p.examhub_orders;
      const plan = Array.isArray(order?.examhub_plans)
        ? order.examhub_plans[0]
        : order?.examhub_plans;

      let signedUrl: string | null = null;
      if (p.proof_storage_path) {
        const { data: signed } = await admin.storage
          .from("examhub-payment-proofs")
          .createSignedUrl(p.proof_storage_path, 3600);
        signedUrl = signed?.signedUrl ?? null;
      }

      const txLower = (p.transaction_reference || "").trim().toLowerCase();
      const submittedAmount =
        (p as { submitted_amount_inr?: number | null }).submitted_amount_inr ?? p.amount_inr;
      const orderAmount = order?.amount_inr ?? p.amount_inr;

      return {
        id: p.id,
        user_id: p.user_id,
        order_reference: order?.order_reference || "—",
        student_name: prof?.full_name || "Student",
        student_email: prof?.email || "",
        plan_name:
          (order as { plan_name_snapshot?: string | null } | undefined)?.plan_name_snapshot ??
          plan?.name ??
          "Plan",
        plan_code:
          (order as { plan_code_snapshot?: string | null } | undefined)?.plan_code_snapshot ??
          plan?.code ??
          "",
        order_amount_inr: orderAmount,
        amount_inr: p.amount_inr,
        submitted_amount_inr: submittedAmount,
        payment_date: (p as { payment_date?: string | null }).payment_date ?? p.created_at.slice(0, 10),
        transaction_reference: p.transaction_reference,
        proof_signed_url: signedUrl,
        status: p.status as "pending" | "verified" | "rejected",
        rejection_reason: p.rejection_reason,
        admin_notes: p.admin_notes,
        verified_at: p.verified_at,
        verified_by_name: verifier?.full_name || null,
        created_at: p.created_at,
        has_duplicate_tx: (txCounts.get(txLower) ?? 0) > 1,
        amount_mismatch: Number(submittedAmount) !== Number(orderAmount),
      };
    })
  );

  const planNames = Array.from(new Set(payments.map((p) => p.plan_name))).sort();

  return (
    <DashboardShell
      userName={session.profile?.full_name || "Admin"}
      userEmail={session.email}
      studentCategory={session.profile?.student_category ?? null}
      isAdmin={true}
      hasPremium={true}
      section="admin"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#172033]">
            Payment Verification &amp; Audit Queue
          </h1>
          <p className="text-sm text-[#475569]">
            Verify UPI transaction references, inspect private screenshot proofs, and approve or
            reject pending submissions atomically.
          </p>
        </div>
        <PaymentsAdminClient payments={payments} planNames={planNames} />
      </div>
    </DashboardShell>
  );
}
