"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Info,
  Minus,
  QrCode,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrencyINR, formatDateTime } from "@/lib/utils";

interface PlanItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price_inr: number;
  duration_days: number | null;
  features: string[];
}

interface OrderItem {
  id: string;
  order_reference: string;
  amount_inr: number;
  status: string;
  created_at: string;
  plan_name: string;
}

interface SubscriptionItem {
  id: string;
  status: string;
  starts_at: string;
  expires_at: string | null;
  plan_name: string;
  plan_code: string | null;
}

interface BillingClientProps {
  plans: PlanItem[];
  orders: OrderItem[];
  subscriptions: SubscriptionItem[];
  upiConfig: { upiId: string; upiName: string };
  activePlanLabel: string;
  hasActivePro: boolean;
  hasActivePlacement: boolean;
  hasExpiredSubscription: boolean;
  initialCouponCode?: string;
}

const CANONICAL_FEATURES_BY_CODE: Record<string, string[]> = {
  FREE_PLAN: [
    "Four branch-specific sample tests",
    "Instant score & explanations",
    "Basic performance summary",
  ],
  MONTHLY_PLAN: [
    "Full branch question bank (30 days)",
    "Unit-wise & subject-wise practice",
    "Internal & semester model examinations",
    "Numerical & programming tests",
    "Verified previous-year questions",
    "Bookmarks & detailed analytics",
  ],
  QUARTERLY_PLAN: [
    "All Monthly Plan benefits (90 days)",
    "Arrear preparation & mistake drills",
    "Grand mock examinations (100 Qs)",
    "Extended preparation analytics",
  ],
  ANNUAL_PLAN: [
    "All Quarterly Plan benefits (365 days)",
    "Includes Placement Preparation Pack",
    "Annual academic content updates",
    "Full year-round progress tracking",
  ],
  PLACEMENT_PACK: [
    "Quantitative aptitude & logical reasoning",
    "C, Java, Python & SQL programming practice",
    "Technical interview preparation (DBMS/OS/CN)",
    "Timed placement & coding assessments",
    "Separate product — does not unlock semester bank",
  ],
};

const COMPARISON_ROWS: Array<{
  label: string;
  free: boolean | string;
  monthly: boolean | string;
  quarterly: boolean | string;
  annual: boolean | string;
  placement: boolean | string;
}> = [
  {
    label: "4 Free Branch Sample Tests",
    free: true,
    monthly: true,
    quarterly: true,
    annual: true,
    placement: false,
  },
  {
    label: "Full Branch & Semester Question Bank",
    free: false,
    monthly: true,
    quarterly: true,
    annual: true,
    placement: false,
  },
  {
    label: "Unit, Subject & Semester Model Exams",
    free: false,
    monthly: true,
    quarterly: true,
    annual: true,
    placement: false,
  },
  {
    label: "Verified Previous-Year Questions (PYQs)",
    free: false,
    monthly: true,
    quarterly: true,
    annual: true,
    placement: false,
  },
  {
    label: "Arrear Preparation & Grand Mocks",
    free: false,
    monthly: false,
    quarterly: true,
    annual: true,
    placement: false,
  },
  {
    label: "Placement Aptitude, Coding & Interview Prep",
    free: false,
    monthly: false,
    quarterly: false,
    annual: true,
    placement: true,
  },
  {
    label: "Bookmarks & Full Weak-Topic Analytics",
    free: "Basic",
    monthly: true,
    quarterly: true,
    annual: true,
    placement: "Placement",
  },
];

function renderComparisonCell(val: boolean | string) {
  if (val === true) {
    return <Check className="mx-auto h-4 w-4 text-[#16A34A]" />;
  }
  if (val === false) {
    return <Minus className="mx-auto h-4 w-4 text-slate-300" />;
  }
  return <span className="text-xs font-semibold text-[#475569]">{val}</span>;
}

export function BillingClient({
  plans,
  orders,
  subscriptions,
  upiConfig,
  activePlanLabel,
  hasActivePro,
  hasActivePlacement,
  hasExpiredSubscription,
  initialCouponCode = "",
}: BillingClientProps) {
  const router = useRouter();
  const [creatingPlanId, setCreatingPlanId] = useState<string | null>(null);
  const [couponCodeInput, setCouponCodeInput] = useState(initialCouponCode);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    planId: string;
    originalPriceInr: number;
    discountAmountInr: number;
    finalPriceInr: number;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [selectedCouponPlanId, setSelectedCouponPlanId] = useState<string>(
    plans.find((p) => p.price_inr > 0)?.id || ""
  );

  const [activeOrder, setActiveOrder] = useState<{
    id: string;
    order_reference: string;
    plan_id: string;
    amount_inr: number;
    original_amount_inr: number;
    discount_amount_inr: number;
    coupon_code: string | null;
    duration_days: number | null;
    planName: string;
    planCode: string;
  } | null>(null);
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [txRef, setTxRef] = useState("");
  const [proofPath, setProofPath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);

  async function handleValidateCoupon(e: React.FormEvent) {
    e.preventDefault();
    const code = couponCodeInput.trim().toUpperCase();
    if (!code || !selectedCouponPlanId) return;
    setValidatingCoupon(true);
    setCouponError(null);
    try {
      const res = await fetch("/api/billing/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: selectedCouponPlanId, couponCode: code }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponError(json.error || "Invalid coupon code");
      } else {
        setAppliedCoupon({
          code: json.coupon.code,
          planId: selectedCouponPlanId,
          originalPriceInr: json.originalPriceInr,
          discountAmountInr: json.discountAmountInr,
          finalPriceInr: json.finalPriceInr,
        });
        toast.success(`Coupon ${json.coupon.code} applied: save ₹${json.discountAmountInr}`);
      }
    } catch {
      setCouponError("Could not validate coupon right now.");
    } finally {
      setValidatingCoupon(false);
    }
  }

  async function handleChoosePlan(plan: PlanItem) {
    if (plan.price_inr <= 0) {
      toast.info("Free Plan is already active on your account.");
      return;
    }
    setCreatingPlanId(plan.id);
    setPendingNotice(null);
    const couponToUse =
      appliedCoupon && appliedCoupon.planId === plan.id
        ? appliedCoupon.code
        : couponCodeInput.trim()
          ? couponCodeInput.trim().toUpperCase()
          : undefined;
    try {
      const res = await fetch("/api/billing/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id, couponCode: couponToUse }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not create order");
        return;
      }
      const orig = data.pricingBreakdown?.originalAmountInr ?? plan.price_inr;
      const disc = data.pricingBreakdown?.discountAmountInr ?? 0;
      setActiveOrder({
        id: data.order.id,
        order_reference: data.order.order_reference,
        plan_id: plan.id,
        amount_inr: data.order.amount_inr,
        original_amount_inr: orig,
        discount_amount_inr: disc,
        coupon_code: data.pricingBreakdown?.couponCode ?? null,
        duration_days: plan.duration_days,
        planName: plan.name,
        planCode: plan.code,
      });
      setAmountPaid(String(data.order.amount_inr));
      setPaymentDate(new Date().toISOString().slice(0, 10));
      setTxRef("");
      setProofPath(null);
      toast.success(`Order ${data.order.order_reference} created. Complete UPI payment below.`);
    } catch {
      toast.error("Network error creating order");
    } finally {
      setCreatingPlanId(null);
    }
  }

  async function handleProofUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/billing/upload-proof", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Upload failed");
        return;
      }
      setProofPath(data.storagePath);
      toast.success("Payment screenshot uploaded securely.");
    } catch {
      toast.error("Error uploading payment proof");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrder) return;
    if (!proofPath) {
      toast.error("Please upload your UPI payment screenshot before submitting.");
      return;
    }
    const numericAmt = Number(amountPaid);
    if (!Number.isFinite(numericAmt) || numericAmt !== activeOrder.amount_inr) {
      toast.error(`Amount paid must match ${formatCurrencyINR(activeOrder.amount_inr)}.`);
      return;
    }

    setSubmittingPayment(true);
    try {
      const res = await fetch("/api/billing/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: activeOrder.id,
          planId: activeOrder.plan_id,
          amountPaidInr: numericAmt,
          paymentDate,
          transactionReference: txRef,
          proofStoragePath: proofPath,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not submit payment verification");
        return;
      }
      toast.success(data.message);
      setPendingNotice(
        `Order ${activeOrder.order_reference} (UTR ${txRef}) submitted and is pending administrator verification. Paid access activates only after approval.`
      );
      setActiveOrder(null);
      setTxRef("");
      setProofPath(null);
      router.refresh();
    } catch {
      toast.error("Network error submitting payment");
    } finally {
      setSubmittingPayment(false);
    }
  }

  const upiUri = activeOrder
    ? `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(
        upiConfig.upiName
      )}&am=${activeOrder.amount_inr}&tn=${encodeURIComponent(
        activeOrder.order_reference
      )}&cu=INR`
    : "";

  return (
    <div className="space-y-6">
      {/* Current Subscription Status & Renewal Strip */}
      <Card className="border-[#E2E8F0] bg-[#FFFFFF]">
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#2563EB]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Current Subscription
              </span>
              <Badge variant={hasActivePro || hasActivePlacement ? "success" : "secondary"}>
                {activePlanLabel}
              </Badge>
              {hasExpiredSubscription && !hasActivePro && !hasActivePlacement && (
                <Badge variant="warning">Expired — Renewal Available</Badge>
              )}
            </div>
            <p className="text-xs text-[#475569]">
              Renewing an active plan extends from your existing expiry date so zero paid days are
              lost. Placement Pack (₹199) is separate from semester question banks unless using the
              Annual Plan (₹799).
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/subscription">Manage My Subscription</Link>
          </Button>
        </CardContent>
      </Card>

      {/* Server-Side Coupon & Offer Code Bar */}
      <Card className="border-[#E2E8F0] bg-[#FFFFFF]">
        <CardContent className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-[#172033]">Have a Promotional Coupon Code?</p>
              <p className="text-xs text-[#475569]">
                Validate eligibility on the server before creating your UPI order.{" "}
                <Link href="/offers" className="font-semibold text-[#2563EB] hover:underline">
                  Browse active offers →
                </Link>
              </p>
            </div>
          </div>

          <form onSubmit={handleValidateCoupon} className="grid gap-3 sm:grid-cols-12">
            <select
              aria-label="Select plan for coupon preview"
              value={selectedCouponPlanId}
              onChange={(e) => {
                setSelectedCouponPlanId(e.target.value);
                setAppliedCoupon(null);
              }}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] sm:col-span-4"
            >
              {plans
                .filter((p) => p.price_inr > 0)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatCurrencyINR(p.price_inr)})
                  </option>
                ))}
            </select>
            <Input
              value={couponCodeInput}
              onChange={(e) => {
                setCouponCodeInput(e.target.value.toUpperCase());
                setAppliedCoupon(null);
                setCouponError(null);
              }}
              placeholder="Enter coupon code (e.g. AU2026)"
              className="uppercase sm:col-span-5"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={validatingCoupon || !couponCodeInput.trim()}
              className="sm:col-span-3"
            >
              {validatingCoupon ? "Validating..." : "Apply Coupon"}
            </Button>
          </form>

          {couponError && <p className="text-xs font-medium text-red-600">{couponError}</p>}

          {appliedCoupon && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-green-200 bg-green-50/70 px-4 py-2.5 text-xs">
              <div className="space-x-3">
                <span className="font-bold text-[#16A34A]">
                  Coupon {appliedCoupon.code} Applied!
                </span>
                <span className="text-[#475569] line-through">
                  Original: {formatCurrencyINR(appliedCoupon.originalPriceInr)}
                </span>
                <span className="font-semibold text-[#16A34A]">
                  Discount: -{formatCurrencyINR(appliedCoupon.discountAmountInr)}
                </span>
                <span className="font-extrabold text-[#172033]">
                  Final Payable: {formatCurrencyINR(appliedCoupon.finalPriceInr)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponCodeInput("");
                }}
                className="font-semibold text-[#475569] hover:text-red-600"
              >
                Remove
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Verification Confirmation Alert */}
      {pendingNotice && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
          <div className="space-y-1">
            <p className="font-bold">Payment Verification Pending</p>
            <p className="text-xs leading-relaxed">{pendingNotice}</p>
          </div>
        </div>
      )}

      {/* Active UPI Payment Checkout Card */}
      {activeOrder && (
        <Card className="border-2 border-[#2563EB] shadow-md">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge className="mb-2 gap-1">
                  <QrCode className="h-3.5 w-3.5" /> Complete Manual UPI Payment
                </Badge>
                <CardTitle>
                  Order {activeOrder.order_reference} — {activeOrder.planName}
                </CardTitle>
                <CardDescription>
                  {activeOrder.discount_amount_inr > 0 ? (
                    <>
                      Original {formatCurrencyINR(activeOrder.original_amount_inr)} − Discount{" "}
                      {formatCurrencyINR(activeOrder.discount_amount_inr)} (
                      {activeOrder.coupon_code}) ={" "}
                      <strong>Final Payable: {formatCurrencyINR(activeOrder.amount_inr)}</strong>
                    </>
                  ) : (
                    <>
                      Amount: {formatCurrencyINR(activeOrder.amount_inr)} • Duration:{" "}
                      {activeOrder.duration_days ? `${activeOrder.duration_days} days` : "Unlimited"}
                    </>
                  )}
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveOrder(null)}>
                Cancel
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-12">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 md:col-span-5">
              <QRCodeSVG value={upiUri} size={180} />
              <p className="mt-3 text-base font-extrabold text-[#172033]">
                {formatCurrencyINR(activeOrder.amount_inr)}
              </p>
              <p className="text-xs font-medium text-[#475569]">{upiConfig.upiName}</p>
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-mono text-xs">
                <span>{upiConfig.upiId}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(upiConfig.upiId);
                    toast.success("UPI ID copied");
                  }}
                  className="text-[#2563EB]"
                  aria-label="Copy UPI ID"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 rounded-lg border border-blue-200 bg-[#EFF6FF] p-2.5 text-center text-[11px] text-[#172033]">
                Scan using GPay, PhonePe, Paytm, or BHIM. Enter Order Ref{" "}
                <strong className="font-mono">{activeOrder.order_reference}</strong> in UPI notes.
              </div>
            </div>

            <form onSubmit={handleSubmitPayment} className="space-y-3.5 md:col-span-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Selected Plan (Locked)</Label>
                  <Input value={activeOrder.planName} readOnly className="bg-slate-50 font-semibold" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="amount-paid">Amount Paid (INR) *</Label>
                  <Input
                    id="amount-paid"
                    type="number"
                    required
                    min={1}
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="tx-ref">UPI Transaction / UTR Reference *</Label>
                  <Input
                    id="tx-ref"
                    required
                    minLength={6}
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    placeholder="e.g., 435612349876"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pay-date">Payment Date *</Label>
                  <Input
                    id="pay-date"
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="tx-proof">
                  Payment Screenshot / Receipt * (PNG, JPG, WEBP, or PDF &le; 5MB)
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="tx-proof"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={handleProofUpload}
                    disabled={uploading}
                  />
                  {uploading && <span className="text-xs text-[#475569]">Uploading...</span>}
                </div>
                {proofPath ? (
                  <p className="text-xs font-medium text-[#16A34A]">
                    <Upload className="mr-1 inline h-3.5 w-3.5" /> Screenshot attached securely.
                  </p>
                ) : (
                  <p className="text-[11px] text-[#475569]">
                    Screenshot is stored privately for admin verification only.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
                Manual UPI Verification: Submitting a screenshot does not immediately unlock
                features. An administrator verifies the UTR reference before activating access.
              </div>

              <Button
                type="submit"
                disabled={submittingPayment || uploading || !proofPath}
                className="w-full"
              >
                {submittingPayment ? "Submitting..." : "Submit Payment for Admin Verification"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Plans Showcase */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {plans.map((plan) => {
          const isPopular = plan.code === "QUARTERLY_PLAN" || plan.code === "ANNUAL_PLAN";
          const displayFeatures =
            CANONICAL_FEATURES_BY_CODE[plan.code] &&
            CANONICAL_FEATURES_BY_CODE[plan.code].length > 0
              ? CANONICAL_FEATURES_BY_CODE[plan.code]
              : plan.features;
          const isCurrentActive = subscriptions.some(
            (s) =>
              s.status === "active" &&
              s.plan_code === plan.code &&
              (!s.expires_at || new Date(s.expires_at).getTime() > Date.now())
          );

          return (
            <Card
              key={plan.id}
              className={`flex flex-col justify-between ${
                isPopular ? "border-2 border-[#2563EB] shadow-sm" : "border-[#E2E8F0]"
              }`}
            >
              <div>
                <CardHeader className="space-y-2 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{plan.name}</CardTitle>
                    {isCurrentActive ? (
                      <Badge variant="success">Active</Badge>
                    ) : plan.code === "ANNUAL_PLAN" ? (
                      <Badge>Best Value</Badge>
                    ) : plan.code === "QUARTERLY_PLAN" ? (
                      <Badge variant="outline">Popular</Badge>
                    ) : null}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold text-[#172033]">
                      {formatCurrencyINR(plan.price_inr)}
                    </span>
                    <span className="text-xs text-[#475569]">
                      {plan.duration_days ? `/ ${plan.duration_days} days` : "/ free"}
                    </span>
                  </div>
                  <CardDescription className="text-xs">{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {displayFeatures.map((f) => (
                    <div key={f} className="flex items-start gap-2 text-xs text-[#475569]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                      <span>{f}</span>
                    </div>
                  ))}
                  {plan.code === "PLACEMENT_PACK" && (
                    <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>Does not unlock semester branch question banks.</span>
                    </div>
                  )}
                </CardContent>
              </div>
              <div className="p-6 pt-0">
                <Button
                  className="w-full"
                  size="sm"
                  variant={plan.price_inr === 0 ? "outline" : "default"}
                  disabled={creatingPlanId === plan.id}
                  onClick={() => void handleChoosePlan(plan)}
                >
                  {plan.price_inr === 0
                    ? "Included Free"
                    : creatingPlanId === plan.id
                      ? "Creating Order..."
                      : isCurrentActive
                        ? "Extend / Renew Plan"
                        : "Purchase via UPI"}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Clear Placement Pack Isolation Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-[#EFF6FF] p-4 text-xs text-[#172033]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <p>
          <strong>Important Plan Rule:</strong> The{" "}
          <strong>Placement Preparation Pack (₹199 / 90 days)</strong> is a dedicated placement
          readiness product and does <strong>not</strong> unlock Anna University semester question
          banks. Choose Monthly (₹99), Quarterly (₹249), or Annual (₹799 — includes both branch
          question banks and Placement Pack) for semester preparation.
        </p>
      </div>

      {/* Plan Comparison Matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Side-by-Side Plan Comparison</CardTitle>
          <CardDescription>
            Compare access levels across Free, Monthly, Quarterly, Annual, and Placement Pack
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#475569]">
                  <th className="py-2.5 pr-4">Capability</th>
                  <th className="px-3 py-2.5 text-center">Free (₹0)</th>
                  <th className="px-3 py-2.5 text-center">Monthly (₹99)</th>
                  <th className="px-3 py-2.5 text-center">Quarterly (₹249)</th>
                  <th className="px-3 py-2.5 text-center">Annual (₹799)</th>
                  <th className="px-3 py-2.5 text-center">Placement (₹199)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label}>
                    <td className="py-2.5 pr-4 font-medium text-[#172033]">{row.label}</td>
                    <td className="px-3 py-2.5 text-center">{renderComparisonCell(row.free)}</td>
                    <td className="px-3 py-2.5 text-center">{renderComparisonCell(row.monthly)}</td>
                    <td className="px-3 py-2.5 text-center">{renderComparisonCell(row.quarterly)}</td>
                    <td className="px-3 py-2.5 text-center">{renderComparisonCell(row.annual)}</td>
                    <td className="px-3 py-2.5 text-center">{renderComparisonCell(row.placement)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Order History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent Orders &amp; Verification Status</CardTitle>
          <Button asChild size="sm" variant="outline">
            <Link href="/subscription">Full Payment History</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-sm text-[#475569]">No paid orders created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                    <th className="py-2.5 pr-4">Order Ref</th>
                    <th className="py-2.5 pr-4">Plan</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                        {o.order_reference}
                      </td>
                      <td className="py-2.5 pr-4">{o.plan_name}</td>
                      <td className="py-2.5 pr-4">{formatCurrencyINR(o.amount_inr)}</td>
                      <td className="py-2.5 pr-4">
                        <Badge
                          variant={
                            o.status === "paid"
                              ? "success"
                              : o.status === "rejected"
                                ? "destructive"
                                : "warning"
                          }
                          className="capitalize"
                        >
                          {o.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-xs text-[#475569]">
                        {formatDateTime(o.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
