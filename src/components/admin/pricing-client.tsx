"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatDateTime } from "@/lib/utils";

interface PlanRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price_inr: number;
  duration_days: number | null;
  is_active: boolean;
  is_visible?: boolean;
  features?: string[];
}

interface EntitlementRow {
  plan_id: string;
  max_free_tests_per_branch: number;
  can_access_branch_bank: boolean;
  can_access_unit_tests: boolean;
  can_access_subject_tests: boolean;
  can_access_internal_tests: boolean;
  can_access_semester_models: boolean;
  can_access_numerical_tests: boolean;
  can_access_coding_tests: boolean;
  can_access_arrear_prep: boolean;
  can_access_grand_mocks: boolean;
  can_access_pyq: boolean;
  can_access_placement_pack: boolean;
  can_bookmark_questions: boolean;
  can_access_full_analytics: boolean;
}

interface SubscriptionRow {
  id: string;
  student_name: string;
  student_email: string;
  plan_name: string;
  status: string;
  starts_at: string;
  expires_at: string | null;
}

export function PricingAdminClient({
  plans,
  entitlements,
  subscriptions,
}: {
  plans: PlanRow[];
  entitlements: EntitlementRow[];
  subscriptions: SubscriptionRow[];
}) {
  const router = useRouter();
  const [edits, setEdits] = useState<Record<string, PlanRow>>(() =>
    Object.fromEntries(
      plans.map((p) => [
        p.id,
        {
          ...p,
          is_visible: p.is_visible ?? true,
          features: Array.isArray(p.features) ? p.features : [],
        },
      ])
    )
  );
  const [entEdits, setEntEdits] = useState<Record<string, EntitlementRow>>(() =>
    Object.fromEntries(entitlements.map((e) => [e.plan_id, { ...e }]))
  );
  const [savingId, setSavingId] = useState<string | null>(null);

  async function savePlan(planId: string) {
    const p = edits[planId];
    if (!p) return;
    setSavingId(planId);
    try {
      const res = await fetch("/api/admin/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: p.id,
          name: p.name,
          description: p.description || "",
          priceInr: p.price_inr,
          durationDays: p.duration_days,
          isActive: p.is_active,
          isVisible: p.is_visible ?? true,
          features: (p.features ?? []).map((f) => f.trim()).filter((f) => f.length >= 2),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update plan");
        return;
      }

      const ent = entEdits[planId];
      if (ent) {
        await fetch("/api/admin/entitlements", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planId,
            maxFreeTestsPerBranch: ent.max_free_tests_per_branch,
            canAccessBranchBank: ent.can_access_branch_bank,
            canAccessUnitTests: ent.can_access_unit_tests,
            canAccessSubjectTests: ent.can_access_subject_tests,
            canAccessInternalTests: ent.can_access_internal_tests,
            canAccessSemesterModels: ent.can_access_semester_models,
            canAccessNumericalTests: ent.can_access_numerical_tests,
            canAccessCodingTests: ent.can_access_coding_tests,
            canAccessArrearPrep: ent.can_access_arrear_prep,
            canAccessGrandMocks: ent.can_access_grand_mocks,
            canAccessPyq: ent.can_access_pyq,
            canAccessPlacementPack: ent.can_access_placement_pack,
            canBookmarkQuestions: ent.can_bookmark_questions,
            canAccessFullAnalytics: ent.can_access_full_analytics,
          }),
        });
      }

      toast.success(`Updated ${p.name} & entitlements`);
      router.refresh();
    } catch {
      toast.error("Network error updating plan");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-4 text-xs text-[#172033]">
        <strong>Historical Price Protection:</strong> Changing a plan price affects{" "}
        <strong>future orders only</strong>. Previously submitted orders and payment requests keep
        their exact purchase-time price and plan snapshot.
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((orig) => {
          const p = edits[orig.id] ?? orig;
          const ent = entEdits[orig.id];
          const activePlanSubs = subscriptions.filter(
            (s) => s.plan_name === orig.name && s.status === "active"
          ).length;
          return (
            <Card key={orig.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">{p.name}</CardTitle>
                  <CardDescription className="font-mono text-xs">
                    {p.code} • {activePlanSubs} active subscription(s)
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-[#475569]">
                      {p.is_visible === false ? "Hidden" : "Visible"}
                    </span>
                    <Switch
                      checked={p.is_visible !== false}
                      onCheckedChange={(checked) =>
                        setEdits((prev) => ({
                          ...prev,
                          [orig.id]: { ...p, is_visible: checked },
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-[#475569]">
                      {p.is_active ? "Enabled" : "Disabled"}
                    </span>
                    <Switch
                      checked={p.is_active}
                      onCheckedChange={(checked) =>
                        setEdits((prev) => ({
                          ...prev,
                          [orig.id]: { ...p, is_active: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Plan Name</Label>
                    <Input
                      value={p.name}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [orig.id]: { ...p, name: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Price (INR)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={p.price_inr}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [orig.id]: { ...p, price_inr: Number(e.target.value) },
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Duration (Days, blank = unlimited)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={p.duration_days ?? ""}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [orig.id]: {
                            ...p,
                            duration_days: e.target.value ? Number(e.target.value) : null,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Description</Label>
                    <Input
                      value={p.description || ""}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [orig.id]: { ...p, description: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>

                {ent && (
                  <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                    <p className="font-bold text-[#172033]">Database Entitlements</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ["can_access_branch_bank", "Branch Question Bank"],
                          ["can_access_unit_tests", "Unit-Wise Tests"],
                          ["can_access_subject_tests", "Subject Tests"],
                          ["can_access_semester_models", "Semester Models"],
                          ["can_access_arrear_prep", "Arrear Prep"],
                          ["can_access_grand_mocks", "Grand Mocks"],
                          ["can_access_placement_pack", "Placement Pack"],
                          ["can_bookmark_questions", "Bookmarks"],
                        ] as const
                      ).map(([field, label]) => (
                        <label key={field} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(ent[field])}
                            onChange={(e) =>
                              setEntEdits((prev) => ({
                                ...prev,
                                [orig.id]: { ...ent, [field]: e.target.checked },
                              }))
                            }
                            className="h-3.5 w-3.5 accent-[#2563EB]"
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <Button
                  size="sm"
                  disabled={savingId === orig.id}
                  onClick={() => void savePlan(orig.id)}
                >
                  {savingId === orig.id ? "Saving..." : "Save Plan & Entitlements"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active &amp; Recent Subscriptions ({subscriptions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {subscriptions.length === 0 ? (
            <p className="text-sm text-[#475569]">No paid subscriptions activated yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Plan</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Starts</th>
                    <th className="py-2.5">Expires</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {subscriptions.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-4">
                        <p className="font-semibold">{s.student_name}</p>
                        <p className="text-xs text-[#475569]">{s.student_email}</p>
                      </td>
                      <td className="py-2.5 pr-4">{s.plan_name}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={s.status === "active" ? "success" : "secondary"}>
                          {s.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-[#475569]">
                        {formatDateTime(s.starts_at)}
                      </td>
                      <td className="py-2.5 text-xs text-[#475569]">
                        {s.expires_at ? formatDateTime(s.expires_at) : "Never"}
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
