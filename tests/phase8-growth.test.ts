import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildDeterministicReferralCode,
  evaluateReferralAttribution,
  evaluateReferralRewardQualification,
  maskReferredStudentLabel,
} from "../src/lib/growth/referrals";
import { evaluateCouponForOrder, type CouponRule } from "../src/lib/growth/coupons";
import { buildGrowthAndFunnelReport } from "../src/lib/analytics/growth-intelligence";
import {
  analyticsEventSchema,
  campaignUpsertSchema,
  couponUpsertSchema,
  referralSettingsSchema,
  registerSchema,
} from "../src/lib/validation/schemas";

describe("Phase 8: Referrals, Coupons, Campaigns, Funnel & Growth BI", () => {
  it("generates unique referral codes, masks student PII, and blocks self/duplicate referrals", () => {
    const code = buildDeterministicReferralCode("Karthik S", "abcdef12-3456-7890-abcd-1234567890ab");
    assert.ok(code.startsWith("TLX-"));
    assert.ok(code.length >= 9);

    const label = maskReferredStudentLabel("abcdef12-3456", 0);
    assert.equal(label, "Referred Student #1 (ABCD)");
    assert.ok(!label.includes("@"));

    // Blocks same user ID
    assert.equal(
      evaluateReferralAttribution({
        referrerId: "u1",
        referredUserId: "u1",
        referrerEmail: "a@example.com",
        referredEmail: "b@example.com",
      }).eligible,
      false
    );

    // Blocks matching email
    assert.equal(
      evaluateReferralAttribution({
        referrerId: "u1",
        referredUserId: "u2",
        referrerEmail: "Karthik@example.com",
        referredEmail: "karthik@example.com",
      }).eligible,
      false
    );

    // Blocks matching phone across multiple accounts
    assert.equal(
      evaluateReferralAttribution({
        referrerId: "u1",
        referredUserId: "u2",
        referrerEmail: "a@example.com",
        referredEmail: "b@example.com",
        referrerPhone: "+91 98765-43210",
        referredPhone: "9876543210",
      }).eligible,
      false
    );

    // Blocks duplicate email attribution
    assert.equal(
      evaluateReferralAttribution({
        referrerId: "u1",
        referredUserId: "u2",
        referrerEmail: "a@example.com",
        referredEmail: "b@example.com",
        alreadyAttributedEmail: true,
      }).eligible,
      false
    );

    // Allows genuine distinct referral
    assert.equal(
      evaluateReferralAttribution({
        referrerId: "u1",
        referredUserId: "u2",
        referrerEmail: "a@example.com",
        referredEmail: "b@example.com",
        referrerPhone: "9876543210",
        referredPhone: "9123456789",
      }).eligible,
      true
    );
  });

  it("issues referral rewards strictly on verified eligible purchases without duplicates", () => {
    // Rejects pending/unverified payments
    assert.equal(
      evaluateReferralRewardQualification({
        settingsEnabled: true,
        rewardAmountInr: 50,
        minPurchaseInr: 99,
        verifiedPaymentStatus: "pending",
        verifiedOrderAmountInr: 249,
        referralStatus: "pending",
        hasExistingRewardForReferral: false,
        hasExistingRewardForPayment: false,
      }).eligible,
      false
    );

    // Rejects duplicate issuance
    assert.equal(
      evaluateReferralRewardQualification({
        settingsEnabled: true,
        rewardAmountInr: 50,
        minPurchaseInr: 99,
        verifiedPaymentStatus: "verified",
        verifiedOrderAmountInr: 249,
        referralStatus: "pending",
        hasExistingRewardForReferral: true,
        hasExistingRewardForPayment: false,
      }).eligible,
      false
    );

    // Approves clean verified purchase
    assert.equal(
      evaluateReferralRewardQualification({
        settingsEnabled: true,
        rewardAmountInr: 50,
        minPurchaseInr: 99,
        verifiedPaymentStatus: "verified",
        verifiedOrderAmountInr: 99,
        referralStatus: "pending",
        hasExistingRewardForReferral: false,
        hasExistingRewardForPayment: false,
      }).eligible,
      true
    );
  });

  it("validates coupons server-side for expiry, plan restriction, usage limits & price caps", () => {
    const nowMs = Date.parse("2026-12-21T12:00:00Z");
    const coupon: CouponRule = {
      id: "cp-1",
      code: "AU20",
      description: "20% off",
      discount_type: "percentage",
      discount_value: 20,
      max_discount_inr: 100,
      applicable_plan_codes: ["QUARTERLY_PLAN", "ANNUAL_PLAN"],
      max_total_redemptions: 50,
      per_student_limit: 1,
      starts_at: "2026-12-01T00:00:00Z",
      expires_at: "2026-12-31T23:59:59Z",
      is_active: true,
    };

    // Valid on Annual Plan (20% of 799 = 159, capped at max_discount_inr = 100)
    const annualOk = evaluateCouponForOrder({
      coupon,
      planCode: "ANNUAL_PLAN",
      originalPriceInr: 799,
      totalActiveOrRedeemedCount: 5,
      studentActiveOrRedeemedCount: 0,
      nowMs,
    });
    assert.equal(annualOk.valid, true);
    assert.equal(annualOk.discountAmountInr, 100);
    assert.equal(annualOk.finalPriceInr, 699);

    // Inapplicable plan rejected
    assert.equal(
      evaluateCouponForOrder({
        coupon,
        planCode: "MONTHLY_PLAN",
        originalPriceInr: 99,
        totalActiveOrRedeemedCount: 0,
        studentActiveOrRedeemedCount: 0,
        nowMs,
      }).valid,
      false
    );

    // Per-student limit enforced
    assert.equal(
      evaluateCouponForOrder({
        coupon,
        planCode: "QUARTERLY_PLAN",
        originalPriceInr: 249,
        totalActiveOrRedeemedCount: 1,
        studentActiveOrRedeemedCount: 1,
        nowMs,
      }).valid,
      false
    );

    // Total limit enforced
    assert.equal(
      evaluateCouponForOrder({
        coupon,
        planCode: "QUARTERLY_PLAN",
        originalPriceInr: 249,
        totalActiveOrRedeemedCount: 50,
        studentActiveOrRedeemedCount: 0,
        nowMs,
      }).valid,
      false
    );

    // Expired coupon rejected
    assert.equal(
      evaluateCouponForOrder({
        coupon: { ...coupon, expires_at: "2026-12-15T00:00:00Z" },
        planCode: "QUARTERLY_PLAN",
        originalPriceInr: 249,
        totalActiveOrRedeemedCount: 0,
        studentActiveOrRedeemedCount: 0,
        nowMs,
      }).valid,
      false
    );

    // Fixed discount never exceeds originalPriceInr - 1
    const hugeFixed = evaluateCouponForOrder({
      coupon: {
        ...coupon,
        discount_type: "fixed_inr",
        discount_value: 500,
        max_discount_inr: null,
        applicable_plan_codes: [],
      },
      planCode: "MONTHLY_PLAN",
      originalPriceInr: 99,
      totalActiveOrRedeemedCount: 0,
      studentActiveOrRedeemedCount: 0,
      nowMs,
    });
    assert.equal(hugeFixed.valid, true);
    assert.equal(hugeFixed.discountAmountInr, 98);
    assert.equal(hugeFixed.finalPriceInr, 1);
  });

  it("computes Growth, Conversion Funnel, Checkout Abandonment & Retention BI accurately", () => {
    const nowMs = Date.parse("2026-12-21T12:00:00Z");
    const report = buildGrowthAndFunnelReport({
      nowMs,
      profiles: [
        { id: "u1", student_category: "college", created_at: "2026-12-21T08:00:00Z" },
        { id: "u2", student_category: "college", created_at: "2026-12-18T08:00:00Z" },
        { id: "u3", student_category: "school", created_at: "2026-11-01T08:00:00Z" },
      ],
      subscriptions: [
        {
          id: "s1",
          user_id: "u1",
          plan_code: "MONTHLY_PLAN",
          plan_name: "Monthly Plan",
          status: "active",
          starts_at: "2026-12-21T09:00:00Z",
          expires_at: "2027-01-20T09:00:00Z",
        },
      ],
      orders: [
        {
          id: "o1",
          user_id: "u1",
          plan_code: "MONTHLY_PLAN",
          plan_name: "Monthly Plan",
          amount_inr: 79,
          original_amount_inr: 99,
          discount_amount_inr: 20,
          coupon_id: "c1",
          coupon_code: "SAVE20",
          campaign_id: "camp1",
          status: "paid",
          created_at: "2026-12-21T08:30:00Z",
        },
        {
          id: "o2",
          user_id: "u2",
          plan_code: "QUARTERLY_PLAN",
          plan_name: "Quarterly Plan",
          amount_inr: 249,
          original_amount_inr: 249,
          discount_amount_inr: 0,
          coupon_id: null,
          coupon_code: null,
          campaign_id: null,
          status: "pending_payment",
          created_at: "2026-12-21T09:30:00Z",
        },
      ],
      payments: [
        {
          id: "p1",
          user_id: "u1",
          order_id: "o1",
          amount_inr: 79,
          status: "verified",
          created_at: "2026-12-21T08:40:00Z",
          verified_at: "2026-12-21T09:00:00Z",
        },
      ],
      referrals: [{ id: "ref1", status: "rewarded", reward_amount_inr: 50, created_at: "2026-12-21T07:55:00Z" }],
      referralRewards: [{ id: "rw1", reward_amount_inr: 50, status: "credited" }],
      coupons: [{ id: "c1", code: "SAVE20", is_active: true }],
      campaigns: [{ id: "camp1", title: "AU Special", is_active: true }],
      events: [
        { id: "e1", event_name: "landing_viewed", user_id: null, plan_code: null, created_at: "2026-12-21T07:50:00Z" },
        { id: "e2", event_name: "checkout_started", user_id: "u1", plan_code: "MONTHLY_PLAN", created_at: "2026-12-21T08:30:00Z" },
      ],
      attempts: [
        { id: "a1", user_id: "u1", status: "submitted", created_at: "2026-12-20T10:00:00Z" },
        { id: "a2", user_id: "u1", status: "submitted", created_at: "2026-12-21T10:00:00Z" },
      ],
      studySessionUsers: ["u1"],
      revisionUsers: ["u1", "u2"],
    });

    assert.equal(report.kpis.totalRegisteredStudents, 3);
    assert.equal(report.kpis.newToday, 1);
    assert.equal(report.kpis.newThisWeek, 2);
    assert.equal(report.kpis.paidStudentsCount, 1);
    assert.equal(report.kpis.freeStudentsCount, 2);
    assert.equal(report.kpis.actualVerifiedRevenueInr, 79);
    assert.equal(report.kpis.monthlyRecurringIndicatorInr, 99);
    assert.equal(report.kpis.couponUsageCount, 1);
    assert.equal(report.kpis.revenueFromCouponPurchases, 79);
    assert.equal(report.checkoutAbandonment.abandonedCount, 1);
    assert.equal(report.checkoutAbandonment.checkoutAbandonmentRatePct, 50);
    assert.equal(report.engagement.returningStudentsCount, 1);
    assert.equal(report.engagement.dau, 1);
    assert.equal(report.campaignPerformance[0]?.verifiedRevenueInr, 79);
  });

  it("validates Phase 8 Zod schemas & checks migration 0011 RLS + API authorization", () => {
    assert.equal(
      registerSchema.safeParse({
        fullName: "Priya N",
        email: "priya@example.com",
        password: "Password1",
        classOrDegree: "B.Tech IT",
        state: "Tamil Nadu",
        referralCode: "TLX-KART123",
      }).success,
      true
    );
    assert.equal(
      couponUpsertSchema.safeParse({
        code: "AU2026",
        discountType: "percentage",
        discountValue: 15,
      }).success,
      true
    );
    assert.equal(
      campaignUpsertSchema.safeParse({
        slug: "au-semester-special",
        title: "Anna University Semester Special",
      }).success,
      true
    );
    assert.equal(
      referralSettingsSchema.safeParse({
        isEnabled: true,
        rewardAmountInr: 50,
        minPurchaseInr: 99,
      }).success,
      true
    );
    assert.equal(
      analyticsEventSchema.safeParse({ eventName: "landing_viewed" }).success,
      true
    );

    const mig = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202612210011_phase8_growth_referrals_coupons_bi.sql"
      ),
      "utf8"
    );
    assert.ok(!/\bDROP\s+TABLE\b/i.test(mig));
    assert.ok(mig.includes("ENABLE ROW LEVEL SECURITY"));
    assert.ok(mig.includes("CHECK (referrer_id <> referred_user_id)"));
    assert.ok(mig.includes("idx_examhub_referrals_email_unique"));

    for (const adminApi of [
      "src/app/api/admin/coupons/route.ts",
      "src/app/api/admin/campaigns/route.ts",
      "src/app/api/admin/referrals/settings/route.ts",
      "src/app/api/admin/growth/export/route.ts",
    ]) {
      const code = fs.readFileSync(path.join(process.cwd(), adminApi), "utf8");
      assert.ok(code.includes("!session || !session.isAdmin"), `Missing admin check in ${adminApi}`);
    }

    const orderApi = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/orders/route.ts"),
      "utf8"
    );
    assert.ok(orderApi.includes("evaluateCouponForOrder"));
  });
});
