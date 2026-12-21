import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock, Gift, Sparkles, Tag } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const nowMs = Date.now();
  const [campaignsRes, couponsRes] = await Promise.all([
    admin
      .from("examhub_campaigns")
      .select("*, examhub_coupons(code, discount_type, discount_value, max_discount_inr, expires_at, is_active)")
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    admin
      .from("examhub_coupons")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
  ]);

  const migrationNeeded = Boolean(campaignsRes.error?.message?.includes("does not exist"));

  const activeCampaigns = (campaignsRes.data ?? []).filter((c) => {
    if (c.starts_at && new Date(c.starts_at).getTime() > nowMs) return false;
    if (c.expires_at && new Date(c.expires_at).getTime() <= nowMs) return false;
    return true;
  });

  const activeCoupons = (couponsRes.data ?? []).filter((cp) => {
    if (cp.starts_at && new Date(cp.starts_at).getTime() > nowMs) return false;
    if (cp.expires_at && new Date(cp.expires_at).getTime() <= nowMs) return false;
    return true;
  });

  const ent = session.entitlements;

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={ent.hasActivePro || ent.hasActivePlacement}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#172033]">
              <Tag className="h-5 w-5 text-[#2563EB]" />
              Offers, Campaigns &amp; Coupon Codes
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Active TECHLURA promotional campaigns and server-verified discount coupons for
              eligible student plans.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/referrals">
              <Gift className="mr-1.5 h-4 w-4 text-[#2563EB]" />
              Refer &amp; Earn
            </Link>
          </Button>
        </div>

        {migrationNeeded && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Execute migration{" "}
            <code className="font-mono font-semibold">
              202612210011_phase8_growth_referrals_coupons_bi.sql
            </code>{" "}
            to publish promotional campaigns and coupons.
          </div>
        )}

        {/* Active Campaigns */}
        <div className="space-y-3">
          <h2 className="text-base font-bold text-[#172033]">Active Campaigns</h2>
          {activeCampaigns.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No active promotional campaigns right now"
              description="Check back during semester examination weeks or invite friends via Refer & Earn."
              action={
                <Button asChild size="sm">
                  <Link href="/billing">View Standard Pricing Plans</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {activeCampaigns.map((camp) => {
                const cp = Array.isArray(camp.examhub_coupons)
                  ? camp.examhub_coupons[0]
                  : camp.examhub_coupons;
                return (
                  <Card key={camp.id} className="border-blue-200 bg-white">
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge>{camp.badge_text || "Limited Offer"}</Badge>
                        {camp.expires_at && (
                          <span className="flex items-center gap-1 text-xs text-[#475569]">
                            <CalendarClock className="h-3.5 w-3.5" />
                            Ends {formatDateTime(camp.expires_at)}
                          </span>
                        )}
                      </div>
                      <CardTitle className="pt-1 text-lg">{camp.title}</CardTitle>
                      {camp.description && (
                        <CardDescription>{camp.description}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        {Array.isArray(camp.applicable_plan_codes) &&
                        camp.applicable_plan_codes.length > 0 ? (
                          camp.applicable_plan_codes.map((pc: string) => (
                            <Badge key={pc} variant="outline">
                              {pc.replace("_", " ")}
                            </Badge>
                          ))
                        ) : (
                          <Badge variant="outline">All Paid Plans</Badge>
                        )}
                      </div>

                      {cp?.is_active && (
                        <div className="flex items-center justify-between rounded-xl border border-dashed border-[#2563EB] bg-[#EFF6FF] px-3.5 py-2.5 text-xs">
                          <div>
                            <span className="text-[#475569]">Coupon Code: </span>
                            <span className="font-mono text-sm font-extrabold text-[#2563EB]">
                              {cp.code}
                            </span>
                            <span className="ml-2 font-semibold text-[#16A34A]">
                              ({cp.discount_type === "percentage"
                                ? `${cp.discount_value}% OFF`
                                : `₹${cp.discount_value} OFF`})
                            </span>
                          </div>
                          <Button asChild size="sm">
                            <Link href={`/billing?coupon=${encodeURIComponent(cp.code)}`}>
                              Apply Now
                            </Link>
                          </Button>
                        </div>
                      )}

                      {camp.terms_and_conditions && (
                        <p className="text-[11px] leading-relaxed text-[#475569]">
                          <strong>Terms:</strong> {camp.terms_and_conditions}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Public Coupons */}
        {activeCoupons.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Available Coupon Codes</CardTitle>
              <CardDescription>
                Discount validity and usage limits are enforced server-side at UPI checkout
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeCoupons.map((cp) => (
                <div
                  key={cp.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-extrabold text-[#2563EB]">
                        {cp.code}
                      </span>
                      <Badge variant="success">
                        {cp.discount_type === "percentage"
                          ? `${cp.discount_value}% OFF`
                          : `₹${cp.discount_value} OFF`}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#475569]">
                      {cp.description || "Eligible discount on subscription checkout."}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {cp.expires_at
                        ? `Valid until ${formatDateTime(cp.expires_at)}`
                        : "No fixed expiry"}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link href={`/billing?coupon=${encodeURIComponent(cp.code)}`}>
                      Use at Checkout
                    </Link>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
