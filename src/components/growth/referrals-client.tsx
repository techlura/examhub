"use client";

import { useState } from "react";
import { Check, Copy, Gift, Share2, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrencyINR, formatDateTime } from "@/lib/utils";

interface ReferralRow {
  id: string;
  referredLabel: string;
  status: string;
  rewardAmountInr: number;
  qualifiedAt: string | null;
  rewardedAt: string | null;
  createdAt: string;
}

interface RewardRow {
  id: string;
  reward_amount_inr: number;
  reward_type: string;
  status: string;
  notes: string | null;
  created_at: string;
}

interface ReferralsClientProps {
  referralCode: string | null;
  shareUrl: string;
  settings: {
    isEnabled: boolean;
    rewardAmountInr: number;
    minPurchaseInr: number;
  };
  referrals: ReferralRow[];
  rewards: RewardRow[];
  migrationNeeded: boolean;
}

export function ReferralsClient({
  referralCode,
  shareUrl,
  settings,
  referrals,
  rewards,
  migrationNeeded,
}: ReferralsClientProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const totalReferrals = referrals.length;
  const successfulReferrals = referrals.filter(
    (r) => r.status === "rewarded" || r.status === "qualified"
  ).length;
  const pendingReferrals = referrals.filter((r) => r.status === "pending").length;
  const totalRewardCredits = rewards
    .filter((rw) => rw.status !== "revoked")
    .reduce((sum, rw) => sum + Number(rw.reward_amount_inr || 0), 0);

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  function handleNativeShare() {
    const shareText = `Prepare smarter for Anna University & placement exams on TECHLURA ExamHub! Register with my referral code ${referralCode}: ${shareUrl}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      void navigator.share({
        title: "Join TECHLURA ExamHub",
        text: shareText,
        url: shareUrl,
      });
    } else {
      void copyText(shareText, "Referral message");
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Prepare for Anna University B.E./B.Tech. & Placement Tests on TECHLURA ExamHub! Sign up with my referral link: ${shareUrl} (Code: ${referralCode})`
  )}`;

  return (
    <div className="space-y-6">
      {migrationNeeded && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Referral tables require executing migration{" "}
          <code className="font-mono font-semibold">
            202612210011_phase8_growth_referrals_coupons_bi.sql
          </code>{" "}
          in Supabase SQL Editor.
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-[#475569]">Total Referrals</p>
            <p className="mt-1 text-2xl font-extrabold text-[#172033]">{totalReferrals}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-[#475569]">Successful Purchases</p>
            <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">{successfulReferrals}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-[#475569]">Pending Qualification</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">{pendingReferrals}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-[#475569]">Promotional Credits Earned</p>
            <p className="mt-1 text-2xl font-extrabold text-[#2563EB]">
              {formatCurrencyINR(totalRewardCredits)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Share Card */}
      <Card className="border-2 border-[#2563EB]/30 bg-white">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Gift className="h-5 w-5 text-[#2563EB]" />
                Your Unique Referral Code &amp; Invite Link
              </CardTitle>
              <CardDescription>
                Earn{" "}
                <strong>{formatCurrencyINR(settings.rewardAmountInr)} promotional credit</strong>{" "}
                when a newly registered student completes their first admin-verified paid order
                (minimum {formatCurrencyINR(settings.minPurchaseInr)}).
              </CardDescription>
            </div>
            <Badge variant={settings.isEnabled ? "success" : "secondary"}>
              {settings.isEnabled ? "Program Active" : "Paused"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {referralCode ? (
            <>
              <div className="grid gap-3 md:grid-cols-12">
                <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 md:col-span-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-[#475569]">
                      Referral Code
                    </p>
                    <p className="font-mono text-lg font-extrabold text-[#2563EB]">
                      {referralCode}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void copyText(referralCode, "Referral code")}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 md:col-span-8">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase text-[#475569]">
                      Shareable Referral Link
                    </p>
                    <p className="truncate font-mono text-xs font-semibold text-[#172033]">
                      {shareUrl}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void copyText(shareUrl, "Referral link")}
                  >
                    {copiedLink ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}
                    {copiedLink ? "Copied" : "Copy Link"}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button asChild size="sm" variant="outline">
                  <a href={whatsappUrl} target="_blank" rel="noreferrer">
                    Share on WhatsApp
                  </a>
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleNativeShare}>
                  <Share2 className="mr-1.5 h-3.5 w-3.5" />
                  More Share Options
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#475569]">
              Your referral code will be initialized automatically once Phase 8 migration is run.
            </p>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-[#EFF6FF] p-3 text-xs text-[#172033]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <p>
              <strong>Anti-Abuse &amp; Verification Rules:</strong> Rewards are credited strictly
              as internal promotional credits after an administrator verifies the referred student&apos;s
              first paid subscription. Self-referrals, shared email/phone accounts, pending payments,
              and rejected requests do not earn rewards.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Referral History & Rewards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-[#2563EB]" />
              Referral History ({referrals.length})
            </CardTitle>
            <CardDescription>
              Student identities are anonymized to protect learner privacy.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {referrals.length === 0 ? (
              <p className="text-sm text-[#475569]">
                No referrals attributed yet. Share your link with classmates to get started.
              </p>
            ) : (
              <div className="space-y-2">
                {referrals.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#172033]">{r.referredLabel}</p>
                      <p className="text-[#475569]">Joined {formatDateTime(r.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {r.rewardAmountInr > 0 && (
                        <span className="font-bold text-[#16A34A]">
                          +{formatCurrencyINR(r.rewardAmountInr)}
                        </span>
                      )}
                      <Badge
                        variant={
                          r.status === "rewarded"
                            ? "success"
                            : r.status === "rejected"
                              ? "destructive"
                              : "warning"
                        }
                        className="capitalize"
                      >
                        {r.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Promotional Reward Credits ({rewards.length})</CardTitle>
            <CardDescription>
              Verified internal promotional credit ledger
            </CardDescription>
          </CardHeader>
          <CardContent>
            {rewards.length === 0 ? (
              <p className="text-sm text-[#475569]">
                No rewards issued yet. Credits appear here once a referred student&apos;s payment is
                approved.
              </p>
            ) : (
              <div className="space-y-2">
                {rewards.map((rw) => (
                  <div
                    key={rw.id}
                    className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50/50 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#172033]">
                        {formatCurrencyINR(rw.reward_amount_inr)} Promotional Credit
                      </p>
                      <p className="text-[#475569]">
                        Credited {formatDateTime(rw.created_at)}
                      </p>
                    </div>
                    <Badge variant="success" className="capitalize">
                      {rw.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
