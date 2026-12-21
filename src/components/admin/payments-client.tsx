"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrencyINR, formatDateTime } from "@/lib/utils";

export interface PaymentAdminRow {
  id: string;
  user_id: string;
  order_reference: string;
  student_name: string;
  student_email: string;
  plan_name: string;
  plan_code: string;
  order_amount_inr: number;
  amount_inr: number;
  submitted_amount_inr: number;
  payment_date: string;
  transaction_reference: string;
  proof_signed_url: string | null;
  status: "pending" | "verified" | "rejected";
  rejection_reason: string | null;
  admin_notes: string | null;
  verified_at: string | null;
  verified_by_name: string | null;
  created_at: string;
  has_duplicate_tx: boolean;
  amount_mismatch: boolean;
}

export function PaymentsAdminClient({
  payments,
  planNames,
}: {
  payments: PaymentAdminRow[];
  planNames: string[];
}) {
  const router = useRouter();
  const [statusTab, setStatusTab] = useState<"all" | "pending" | "verified" | "rejected">("all");
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [minAmount, setMinAmount] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [historyUserId, setHistoryUserId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minAmt = minAmount ? Number(minAmount) : 0;
    return payments.filter((p) => {
      if (statusTab !== "all" && p.status !== statusTab) return false;
      if (planFilter !== "all" && p.plan_name !== planFilter) return false;
      if (minAmt > 0 && p.amount_inr < minAmt) return false;
      const subDate = p.created_at.slice(0, 10);
      if (fromDate && subDate < fromDate) return false;
      if (toDate && subDate > toDate) return false;
      if (
        q &&
        !p.student_name.toLowerCase().includes(q) &&
        !p.student_email.toLowerCase().includes(q) &&
        !p.order_reference.toLowerCase().includes(q) &&
        !p.transaction_reference.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [payments, statusTab, search, planFilter, minAmount, fromDate, toDate]);

  async function handleVerify(payment: PaymentAdminRow, decision: "verified" | "rejected") {
    const reason = (reasons[payment.id] || "").trim();
    if (decision === "rejected" && reason.length < 5) {
      toast.error("Please enter a clear rejection reason (minimum 5 characters).");
      return;
    }
    if (decision === "verified" && (payment.amount_mismatch || payment.has_duplicate_tx)) {
      toast.error(
        "Resolve amount mismatch or duplicate transaction reference before approving."
      );
      return;
    }

    setBusyId(payment.id);
    try {
      const res = await fetch("/api/admin/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: payment.id,
          decision,
          rejectionReason: decision === "rejected" ? reason : undefined,
          adminNotes: (notes[payment.id] || "").trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Verification update failed");
        return;
      }
      toast.success(
        decision === "verified"
          ? "Payment verified & subscription activated!"
          : "Payment rejected with audit log."
      );
      router.refresh();
    } catch {
      toast.error("Network error verifying payment");
    } finally {
      setBusyId(null);
    }
  }

  const counts = {
    all: payments.length,
    pending: payments.filter((p) => p.status === "pending").length,
    verified: payments.filter((p) => p.status === "verified").length,
    rejected: payments.filter((p) => p.status === "rejected").length,
  };

  return (
    <div className="space-y-4">
      {/* Screenshot Preview Modal */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold text-[#172033]">
                Payment Proof Preview (Private Signed URL)
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Open Full File <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Button size="icon" variant="ghost" onClick={() => setPreviewUrl(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex max-h-[75vh] items-center justify-center overflow-auto rounded-xl bg-slate-50 p-2">
              {previewUrl.includes(".pdf") ? (
                <iframe src={previewUrl} className="h-[65vh] w-full rounded-lg" title="Payment PDF" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Submitted UPI proof"
                  className="max-h-[70vh] rounded-lg object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", `All (${counts.all})`],
                  ["pending", `Pending (${counts.pending})`],
                  ["verified", `Approved (${counts.verified})`],
                  ["rejected", `Rejected (${counts.rejected})`],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  size="sm"
                  variant={statusTab === key ? "default" : "outline"}
                  onClick={() => setStatusTab(key)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <Button asChild size="sm" variant="outline">
              <a href="/api/admin/payments/export">
                <Download className="mr-1.5 h-4 w-4" />
                Export Payments &amp; Revenue CSV
              </a>
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, email, order ref, or UTR..."
                className="pl-9"
              />
            </div>
            <select
              aria-label="Filter by plan"
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
            >
              <option value="all">All Plans</option>
              {planNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <Input
              type="number"
              min={0}
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              placeholder="Min Amount (₹)"
            />
            <div className="flex gap-2">
              <Input
                type="date"
                aria-label="From date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
              <Input
                type="date"
                aria-label="To date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payments List */}
      <Card>
        <CardHeader>
          <CardTitle>UPI Payment Submissions ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {filtered.length === 0 ? (
            <p className="text-sm text-[#475569]">No payment submissions match the selected filters.</p>
          ) : (
            filtered.map((p) => {
              const studentPrevHistory = payments.filter(
                (other) => other.user_id === p.user_id && other.id !== p.id
              );
              const showHist = historyUserId === p.id;

              return (
                <div
                  key={p.id}
                  className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#2563EB]">
                          {p.order_reference}
                        </span>
                        <Badge
                          variant={
                            p.status === "verified"
                              ? "success"
                              : p.status === "rejected"
                                ? "destructive"
                                : "warning"
                          }
                          className="capitalize"
                        >
                          {p.status}
                        </Badge>
                        <span className="text-sm font-extrabold text-[#172033]">
                          {formatCurrencyINR(p.submitted_amount_inr)}
                        </span>
                        {p.amount_mismatch && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Mismatch vs Order ({formatCurrencyINR(p.order_amount_inr)})
                          </Badge>
                        )}
                        {p.has_duplicate_tx && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Duplicate TX Ref
                          </Badge>
                        )}
                      </div>

                      <p className="text-sm font-bold text-[#172033]">
                        {p.student_name} ({p.student_email}) — {p.plan_name}
                      </p>

                      <p className="text-xs text-[#475569]">
                        UTR / TX Ref:{" "}
                        <span className="font-mono font-semibold text-[#172033]">
                          {p.transaction_reference}
                        </span>{" "}
                        • Paid Date: {p.payment_date} • Submitted: {formatDateTime(p.created_at)}
                      </p>

                      {p.verified_at && (
                        <p className="text-xs text-[#16A34A]">
                          Processed {formatDateTime(p.verified_at)}
                          {p.verified_by_name ? ` by ${p.verified_by_name}` : ""}
                        </p>
                      )}

                      {p.rejection_reason && (
                        <p className="text-xs font-medium text-red-700">
                          Rejection Reason: {p.rejection_reason}
                        </p>
                      )}
                      {p.admin_notes && (
                        <p className="text-xs text-[#475569]">
                          Internal Notes: {p.admin_notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {p.proof_signed_url ? (
                          <button
                            type="button"
                            onClick={() => setPreviewUrl(p.proof_signed_url)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Preview Screenshot Proof
                          </button>
                        ) : (
                          <span className="text-xs text-[#64748B]">No screenshot uploaded</span>
                        )}

                        {studentPrevHistory.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setHistoryUserId(showHist ? null : p.id)}
                            className="text-xs font-semibold text-[#475569] underline hover:text-[#2563EB]"
                          >
                            {showHist
                              ? "Hide Student Payment History"
                              : `View ${studentPrevHistory.length} Previous Submission(s)`}
                          </button>
                        )}
                      </div>
                    </div>

                    {p.status === "pending" && (
                      <div className="flex w-full flex-col gap-2 lg:w-96">
                        <Input
                          className="text-xs"
                          placeholder="Internal verification notes (optional)"
                          value={notes[p.id] || ""}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                        />
                        <Input
                          className="text-xs"
                          placeholder="Mandatory rejection reason (if rejecting)"
                          value={reasons[p.id] || ""}
                          onChange={(e) =>
                            setReasons((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="success"
                            className="flex-1"
                            disabled={busyId === p.id}
                            onClick={() => void handleVerify(p, "verified")}
                          >
                            <CheckCircle2 className="mr-1 h-4 w-4" /> Verify &amp; Activate
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="flex-1"
                            disabled={busyId === p.id}
                            onClick={() => void handleVerify(p, "rejected")}
                          >
                            <XCircle className="mr-1 h-4 w-4" /> Reject
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {showHist && studentPrevHistory.length > 0 && (
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                      <p className="mb-1.5 font-bold text-[#172033]">
                        Previous Submissions by {p.student_name}
                      </p>
                      <div className="space-y-1">
                        {studentPrevHistory.map((h) => (
                          <div key={h.id} className="flex flex-wrap justify-between gap-2 text-[#475569]">
                            <span>
                              {h.order_reference} • {h.plan_name} •{" "}
                              {formatCurrencyINR(h.amount_inr)} • UTR {h.transaction_reference}
                            </span>
                            <Badge variant="outline" className="capitalize">
                              {h.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
