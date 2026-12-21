"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gift } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function ReferralSettingsCard({
  initialEnabled,
  initialRewardInr,
  initialMinPurchaseInr,
  migrationNeeded,
}: {
  initialEnabled: boolean;
  initialRewardInr: number;
  initialMinPurchaseInr: number;
  migrationNeeded: boolean;
}) {
  const router = useRouter();
  const [isEnabled, setIsEnabled] = useState(initialEnabled);
  const [rewardInr, setRewardInr] = useState(String(initialRewardInr));
  const [minPurchaseInr, setMinPurchaseInr] = useState(String(initialMinPurchaseInr));
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/referrals/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isEnabled,
          rewardAmountInr: Number(rewardInr) || 0,
          minPurchaseInr: Number(minPurchaseInr) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not update referral settings");
      } else {
        toast.success("Referral reward settings updated for future referrals.");
        router.refresh();
      }
    } catch {
      toast.error("Network error saving referral settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Gift className="h-4 w-4 text-[#2563EB]" />
          Referral Reward Settings
        </CardTitle>
        <CardDescription>
          Controls internal promotional credits issued after admin verifies a referred
          student&apos;s first qualifying purchase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-4">
          <div className="flex items-center gap-2 pt-2">
            <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
            <span className="text-sm font-medium text-[#172033]">
              {isEnabled ? "Program Enabled" : "Program Paused"}
            </span>
          </div>
          <div>
            <Label>Reward Credit (INR)</Label>
            <Input
              type="number"
              min={0}
              max={5000}
              value={rewardInr}
              onChange={(e) => setRewardInr(e.target.value)}
            />
          </div>
          <div>
            <Label>Min Order Amount (INR)</Label>
            <Input
              type="number"
              min={0}
              max={50000}
              value={minPurchaseInr}
              onChange={(e) => setMinPurchaseInr(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={saving || migrationNeeded} className="w-full">
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
