"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrencyINR, formatDateTime } from "@/lib/utils";

export interface AdminCampaignRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  badge_text: string | null;
  applicable_plan_codes: string[];
  coupon_id: string | null;
  coupon_code: string | null;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  terms_and_conditions: string | null;
  verifiedOrders: number;
  verifiedRevenueInr: number;
}

const PLAN_OPTIONS = [
  { code: "MONTHLY_PLAN", label: "Monthly (₹99)" },
  { code: "QUARTERLY_PLAN", label: "Quarterly (₹249)" },
  { code: "ANNUAL_PLAN", label: "Annual (₹799)" },
  { code: "PLACEMENT_PACK", label: "Placement Pack (₹199)" },
];

export function CampaignsAdminClient({
  campaigns,
  coupons,
  migrationNeeded,
}: {
  campaigns: AdminCampaignRow[];
  coupons: Array<{ id: string; code: string }>;
  migrationNeeded: boolean;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [badgeText, setBadgeText] = useState("Exam Special");
  const [couponId, setCouponId] = useState("");
  const [selectedPlans, setSelectedPlans] = useState<string[]>([]);
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [terms, setTerms] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  function loadForEdit(c: AdminCampaignRow) {
    setEditingId(c.id);
    setTitle(c.title);
    setSlug(c.slug);
    setDescription(c.description || "");
    setBadgeText(c.badge_text || "Offer");
    setCouponId(c.coupon_id || "");
    setSelectedPlans(c.applicable_plan_codes ?? []);
    setStartsAt(c.starts_at ? c.starts_at.slice(0, 10) : "");
    setExpiresAt(c.expires_at ? c.expires_at.slice(0, 10) : "");
    setTerms(c.terms_and_conditions || "");
    setIsActive(c.is_active);
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setDescription("");
    setBadgeText("Exam Special");
    setCouponId("");
    setSelectedPlans([]);
    setStartsAt("");
    setExpiresAt("");
    setTerms("");
    setIsActive(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanSlug =
        slug.trim() ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      const res = await fetch("/api/admin/campaigns", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId ?? undefined,
          slug: cleanSlug,
          title: title.trim(),
          description: description.trim() || null,
          badgeText: badgeText.trim() || null,
          applicablePlanCodes: selectedPlans,
          couponId: couponId || null,
          startsAt: startsAt ? `${startsAt}T00:00:00Z` : null,
          expiresAt: expiresAt ? `${expiresAt}T23:59:59Z` : null,
          isActive,
          termsAndConditions: terms.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to save campaign");
        return;
      }
      toast.success(editingId ? "Campaign updated." : "Campaign created.");
      resetForm();
      router.refresh();
    } catch {
      toast.error("Network error saving campaign");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(c: AdminCampaignRow, nextActive: boolean) {
    const res = await fetch("/api/admin/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: c.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        badgeText: c.badge_text,
        applicablePlanCodes: c.applicable_plan_codes,
        couponId: c.coupon_id,
        startsAt: c.starts_at,
        expiresAt: c.expires_at,
        isActive: nextActive,
        termsAndConditions: c.terms_and_conditions,
      }),
    });
    if (res.ok) {
      toast.success(`Campaign ${nextActive ? "enabled" : "disabled"}.`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {migrationNeeded && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Execute migration{" "}
          <code className="font-mono font-semibold">
            202612210011_phase8_growth_referrals_coupons_bi.sql
          </code>{" "}
          in Supabase SQL Editor to create promotional campaigns.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Megaphone className="h-5 w-5 text-[#2563EB]" />
            {editingId ? `Edit Campaign: ${title}` : "Create Promotional Campaign"}
          </CardTitle>
          <CardDescription>
            Campaigns appear on the student /offers page. No unsolicited emails/SMS are sent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label>Campaign Title *</Label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Anna University Exam Preparation Offer"
                />
              </div>
              <div>
                <Label>Slug (auto if blank)</Label>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  placeholder="anna-university-exam-offer"
                />
              </div>
              <div>
                <Label>Badge Label</Label>
                <Input
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="Semester Special"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <Label>Attach Coupon (Optional)</Label>
                <select
                  value={couponId}
                  onChange={(e) => setCouponId(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="">No coupon attached</option>
                  {coupons.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Start Date</Label>
                <Input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
              </div>
              <div>
                <Label>End Date</Label>
                <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
              </div>
              <div className="flex items-end gap-2 pb-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <span className="text-sm font-medium">{isActive ? "Active" : "Paused"}</span>
              </div>
            </div>

            <div>
              <Label>Campaign Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Save on unit-wise, arrear, and semester model examinations."
              />
            </div>

            <div>
              <Label>Terms &amp; Conditions</Label>
              <Textarea
                rows={2}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                placeholder="Valid once per student on eligible UPI checkout orders."
              />
            </div>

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

            <div className="flex gap-2">
              <Button type="submit" disabled={saving || migrationNeeded}>
                <Plus className="mr-1.5 h-4 w-4" />
                {saving ? "Saving..." : editingId ? "Update Campaign" : "Create Campaign"}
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Campaign Performance ({campaigns.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {campaigns.length === 0 ? (
            <p className="text-sm text-[#475569]">No campaigns created yet.</p>
          ) : (
            campaigns.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#172033]">{c.title}</span>
                    <Badge variant={c.is_active ? "success" : "secondary"}>
                      {c.is_active ? "Active" : "Paused"}
                    </Badge>
                    {c.coupon_code && <Badge variant="outline">Coupon: {c.coupon_code}</Badge>}
                    <span className="text-xs font-bold text-[#16A34A]">
                      {c.verifiedOrders} Verified Orders •{" "}
                      {formatCurrencyINR(c.verifiedRevenueInr)}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569]">{c.description}</p>
                  <p className="text-[11px] text-[#64748B]">
                    Window: {c.starts_at ? formatDateTime(c.starts_at) : "Immediate"} →{" "}
                    {c.expires_at ? formatDateTime(c.expires_at) : "No end date"}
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
