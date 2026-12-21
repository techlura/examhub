"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatCurrencyINR, formatDateTime } from "@/lib/utils";

export interface AdminCouponRow {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed_inr";
  discount_value: number;
  max_discount_inr: number | null;
  applicable_plan_codes: string[];
  max_total_redemptions: number | null;
  per_student_limit: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  verifiedUses: number;
  reservedUses: number;
  verifiedRevenueInr: number;
}

const PLAN_OPTIONS = [
  { code: "MONTHLY_PLAN", label: "Monthly (₹99)" },
  { code: "QUARTERLY_PLAN", label: "Quarterly (₹249)" },
  { code: "ANNUAL_PLAN", label: "Annual (₹799)" },
  { code: "PLACEMENT_PACK", label: "Placement Pack (₹199)" },
];

export function CouponsAdminClient({
  coupons,
  migrationNeeded,
}: {
  coupons: AdminCouponRow[];
  migrationNeeded: boolean;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed_inr">("percentage");
  const [discountValue, setDiscountValue] = useState("20");
  const [maxDiscountInr, setMaxDiscountInr] = useState("");
  const [selectedPlans, setSelectedPlans] = useState<string[]>([]);
  const [maxTotal, setMaxTotal] = useState("");
  const [perStudentLimit, setPerStudentLimit] = useState("1");
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  function loadForEdit(c: AdminCouponRow) {
    setEditingId(c.id);
    setCode(c.code);
    setDescription(c.description || "");
    setDiscountType(c.discount_type);
    setDiscountValue(String(c.discount_value));
    setMaxDiscountInr(c.max_discount_inr ? String(c.max_discount_inr) : "");
    setSelectedPlans(c.applicable_plan_codes ?? []);
    setMaxTotal(c.max_total_redemptions ? String(c.max_total_redemptions) : "");
    setPerStudentLimit(String(c.per_student_limit));
    setStartsAt(c.starts_at ? c.starts_at.slice(0, 10) : "");
    setExpiresAt(c.expires_at ? c.expires_at.slice(0, 10) : "");
    setIsActive(c.is_active);
  }

  function resetForm() {
    setEditingId(null);
    setCode("");
    setDescription("");
    setDiscountType("percentage");
    setDiscountValue("20");
    setMaxDiscountInr("");
    setSelectedPlans([]);
    setMaxTotal("");
    setPerStudentLimit("1");
    setStartsAt("");
    setExpiresAt("");
    setIsActive(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId ?? undefined,
          code: code.trim().toUpperCase(),
          description: description.trim() || null,
          discountType,
          discountValue: Number(discountValue),
          maxDiscountInr: maxDiscountInr ? Number(maxDiscountInr) : null,
          applicablePlanCodes: selectedPlans,
          maxTotalRedemptions: maxTotal ? Number(maxTotal) : null,
          perStudentLimit: Number(perStudentLimit) || 1,
          startsAt: startsAt ? `${startsAt}T00:00:00Z` : null,
          expiresAt: expiresAt ? `${expiresAt}T23:59:59Z` : null,
          isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not save coupon");
        return;
      }
      toast.success(editingId ? "Coupon updated." : "Coupon created.");
      resetForm();
      router.refresh();
    } catch {
      toast.error("Network error saving coupon");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(c: AdminCouponRow, nextActive: boolean) {
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: c.id,
        code: c.code,
        description: c.description,
        discountType: c.discount_type,
        discountValue: c.discount_value,
        maxDiscountInr: c.max_discount_inr,
        applicablePlanCodes: c.applicable_plan_codes,
        maxTotalRedemptions: c.max_total_redemptions,
        perStudentLimit: c.per_student_limit,
        startsAt: c.starts_at,
        expiresAt: c.expires_at,
        isActive: nextActive,
      }),
    });
    if (res.ok) {
      toast.success(`${c.code} ${nextActive ? "activated" : "deactivated"}.`);
      router.refresh();
    } else {
      toast.error("Failed to toggle coupon");
    }
  }

  return (
    <div className="space-y-6">
      {migrationNeeded && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Run migration{" "}
          <code className="font-mono font-semibold">
            202612210011_phase8_growth_referrals_coupons_bi.sql
          </code>{" "}
          in Supabase SQL Editor to manage coupons.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Tag className="h-5 w-5 text-[#2563EB]" />
            {editingId ? `Edit Coupon: ${code}` : "Create Promotional Coupon"}
          </CardTitle>
          <CardDescription>
            Discounts are enforced server-side on order creation and capped below plan price.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label>Coupon Code *</Label>
                <Input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="AU2026"
                  className="uppercase"
                />
              </div>
              <div>
                <Label>Discount Type</Label>
                <select
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(e.target.value as "percentage" | "fixed_inr")
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed_inr">Fixed INR (₹)</option>
                </select>
              </div>
              <div>
                <Label>Discount Value *</Label>
                <Input
                  type="number"
                  required
                  min={1}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <Label>Max Discount Cap (₹, optional)</Label>
                <Input
                  type="number"
                  min={1}
                  value={maxDiscountInr}
                  onChange={(e) => setMaxDiscountInr(e.target.value)}
                  placeholder="e.g. 150"
                />
              </div>
              <div>
                <Label>Max Total Uses (blank = unlimited)</Label>
                <Input
                  type="number"
                  min={1}
                  value={maxTotal}
                  onChange={(e) => setMaxTotal(e.target.value)}
                />
              </div>
              <div>
                <Label>Per-Student Limit *</Label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={perStudentLimit}
                  onChange={(e) => setPerStudentLimit(e.target.value)}
                />
              </div>
              <div>
                <Label>Description</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Semester exam prep offer"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label>Start Date (Optional)</Label>
                <Input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
              </div>
              <div>
                <Label>Expiry Date (Optional)</Label>
                <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
              </div>
              <div className="flex items-end gap-2 pb-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <span className="text-sm font-medium text-[#172033]">
                  {isActive ? "Active Immediately" : "Inactive"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Restrict to Specific Plans (leave all unchecked for all paid plans)</Label>
              <div className="flex flex-wrap gap-3">
                {PLAN_OPTIONS.map((p) => {
                  const checked = selectedPlans.includes(p.code);
                  return (
                    <label
                      key={p.code}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedPlans((prev) =>
                            e.target.checked
                              ? [...prev, p.code]
                              : prev.filter((x) => x !== p.code)
                          )
                        }
                        className="accent-[#2563EB]"
                      />
                      <span>{p.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={saving || migrationNeeded}>
                <Plus className="mr-1.5 h-4 w-4" />
                {saving ? "Saving..." : editingId ? "Update Coupon" : "Create Coupon"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel Edit
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Coupon Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Existing Coupons &amp; Verified Performance ({coupons.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {coupons.length === 0 ? (
            <p className="text-sm text-[#475569]">No coupons created yet.</p>
          ) : (
            coupons.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#2563EB]">{c.code}</span>
                    <Badge variant={c.is_active ? "success" : "secondary"}>
                      {c.is_active ? "Active" : "Inactive"}
                    </Badge>
                    <Badge variant="outline">
                      {c.discount_type === "percentage"
                        ? `${c.discount_value}% OFF`
                        : `₹${c.discount_value} OFF`}
                    </Badge>
                    <span className="text-xs font-bold text-[#16A34A]">
                      Verified Revenue: {formatCurrencyINR(c.verifiedRevenueInr)}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569]">
                    Redeemed (Verified): <strong>{c.verifiedUses}</strong> • Reserved (Pending):{" "}
                    <strong>{c.reservedUses}</strong> • Max Total:{" "}
                    {c.max_total_redemptions ?? "Unlimited"} • Per Student: {c.per_student_limit}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Plans:{" "}
                    {c.applicable_plan_codes.length > 0
                      ? c.applicable_plan_codes.join(", ")
                      : "All Paid Plans"}{" "}
                    • Expiry: {c.expires_at ? formatDateTime(c.expires_at) : "None"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={c.is_active}
                    onCheckedChange={(checked) => void toggleActive(c, checked)}
                  />
                  <Button size="sm" variant="outline" onClick={() => loadForEdit(c)}>
                    <Edit3 className="mr-1 h-3.5 w-3.5" />
                    Edit
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
