import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canStudentAccessExamination,
  computeRenewalExpiry,
  getRemainingDays,
  isExpiringSoon,
  resolveEffectiveEntitlements,
  type PlanEntitlement,
} from "../src/lib/subscriptions/access";
import { buildAdminRevenueReport } from "../src/lib/analytics/revenue-intelligence";
import {
  submitPaymentSchema,
  updatePlanSchema,
  verifyPaymentSchema,
} from "../src/lib/validation/schemas";

const SEED_ENTITLEMENTS: PlanEntitlement[] = [
  {
    productCode: "EXAMHUB_FREE",
    planCode: "FREE_PLAN",
    maxFreeTestsPerBranch: 4,
    canAccessBranchBank: false,
    canAccessUnitTests: false,
    canAccessSubjectTests: false,
    canAccessInternalTests: false,
    canAccessSemesterModels: false,
    canAccessNumericalTests: false,
    canAccessCodingTests: false,
    canAccessArrearPrep: false,
    canAccessGrandMocks: false,
    canAccessPyq: false,
    canAccessPlacementPack: false,
    canBookmarkQuestions: false,
    canAccessFullAnalytics: false,
  },
  {
    productCode: "EXAMHUB_PRO",
    planCode: "MONTHLY_PLAN",
    maxFreeTestsPerBranch: 4,
    canAccessBranchBank: true,
    canAccessUnitTests: true,
    canAccessSubjectTests: true,
    canAccessInternalTests: true,
    canAccessSemesterModels: true,
    canAccessNumericalTests: true,
    canAccessCodingTests: true,
    canAccessArrearPrep: false,
    canAccessGrandMocks: false,
    canAccessPyq: true,
    canAccessPlacementPack: false,
    canBookmarkQuestions: true,
    canAccessFullAnalytics: true,
  },
  {
    productCode: "EXAMHUB_PRO",
    planCode: "QUARTERLY_PLAN",
    maxFreeTestsPerBranch: 4,
    canAccessBranchBank: true,
    canAccessUnitTests: true,
    canAccessSubjectTests: true,
    canAccessInternalTests: true,
    canAccessSemesterModels: true,
    canAccessNumericalTests: true,
    canAccessCodingTests: true,
    canAccessArrearPrep: true,
    canAccessGrandMocks: true,
    canAccessPyq: true,
    canAccessPlacementPack: false,
    canBookmarkQuestions: true,
    canAccessFullAnalytics: true,
  },
  {
    productCode: "EXAMHUB_PRO",
    planCode: "ANNUAL_PLAN",
    maxFreeTestsPerBranch: 4,
    canAccessBranchBank: true,
    canAccessUnitTests: true,
    canAccessSubjectTests: true,
    canAccessInternalTests: true,
    canAccessSemesterModels: true,
    canAccessNumericalTests: true,
    canAccessCodingTests: true,
    canAccessArrearPrep: true,
    canAccessGrandMocks: true,
    canAccessPyq: true,
    canAccessPlacementPack: true,
    canBookmarkQuestions: true,
    canAccessFullAnalytics: true,
  },
  {
    productCode: "PLACEMENT_PACK",
    planCode: "PLACEMENT_PACK",
    maxFreeTestsPerBranch: 4,
    canAccessBranchBank: false,
    canAccessUnitTests: false,
    canAccessSubjectTests: false,
    canAccessInternalTests: false,
    canAccessSemesterModels: false,
    canAccessNumericalTests: false,
    canAccessCodingTests: true,
    canAccessArrearPrep: false,
    canAccessGrandMocks: false,
    canAccessPyq: false,
    canAccessPlacementPack: true,
    canBookmarkQuestions: false,
    canAccessFullAnalytics: false,
  },
];

describe("Phase 7: Monetization, Subscriptions, Expiry, Renewal & Payment Security", () => {
  it("preserves remaining paid days on same-product renewal instead of resetting expiry", () => {
    const now = new Date("2026-12-01T00:00:00.000Z");
    const existingActiveExpiry = "2026-12-15T00:00:00.000Z";
    const renewed = computeRenewalExpiry(30, existingActiveExpiry, now);
    assert.equal(renewed, "2027-01-14T00:00:00.000Z");

    const alreadyExpired = "2026-11-20T00:00:00.000Z";
    const restarted = computeRenewalExpiry(30, alreadyExpired, now);
    assert.equal(restarted, "2026-12-31T00:00:00.000Z");

    assert.equal(getRemainingDays(existingActiveExpiry, now.getTime()), 14);
    assert.equal(isExpiringSoon("2026-12-04T00:00:00.000Z", 5, now.getTime()), true);
    assert.equal(isExpiringSoon(existingActiveExpiry, 5, now.getTime()), false);
    assert.equal(getRemainingDays(alreadyExpired, now.getTime()), 0);
  });

  it("enforces entitlements across Free, Monthly, Quarterly, Annual, Placement Pack & Expiry", () => {
    const nowMs = Date.parse("2026-12-21T12:00:00.000Z");
    const future = "2027-02-01T00:00:00.000Z";
    const past = "2026-12-01T00:00:00.000Z";
    const cseBranch = "branch-cse";

    // Placement Pack does NOT unlock semester unit/subject/arrear banks
    const placementEff = resolveEffectiveEntitlements(
      [{ productCode: "PLACEMENT_PACK", isActive: true, expiresAt: future }],
      SEED_ENTITLEMENTS,
      nowMs,
      ["PLACEMENT_PACK"]
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "placement_pack" },
        grants: [{ productCode: "PLACEMENT_PACK", isActive: true, expiresAt: future }],
        entitlements: placementEff,
        nowMs,
      }).allowed,
      true
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", testCategory: "unit_wise", branchId: cseBranch },
        studentBranchId: cseBranch,
        grants: [{ productCode: "PLACEMENT_PACK", isActive: true, expiresAt: future }],
        entitlements: placementEff,
        nowMs,
      }).allowed,
      false
    );

    // Monthly unlocks unit_wise & semester_model & pyq, NOT arrear_prep or placement_pack
    const monthlyEff = resolveEffectiveEntitlements(
      [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: future }],
      SEED_ENTITLEMENTS,
      nowMs,
      ["MONTHLY_PLAN"]
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", testCategory: "semester_model", branchId: cseBranch },
        studentBranchId: cseBranch,
        grants: [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: future }],
        entitlements: monthlyEff,
        nowMs,
      }).allowed,
      true
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", testCategory: "arrear_prep", branchId: cseBranch },
        studentBranchId: cseBranch,
        grants: [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: future }],
        entitlements: monthlyEff,
        nowMs,
      }).allowed,
      false
    );

    // Annual unlocks BOTH semester tests & Placement Pack
    const annualEff = resolveEffectiveEntitlements(
      [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: future }],
      SEED_ENTITLEMENTS,
      nowMs,
      ["ANNUAL_PLAN"]
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "placement_pack" },
        grants: [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: future }],
        entitlements: annualEff,
        nowMs,
      }).allowed,
      true
    );

    // Expired subscription loses access automatically on server checks
    const expiredEff = resolveEffectiveEntitlements(
      [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: past }],
      SEED_ENTITLEMENTS,
      nowMs,
      []
    );
    assert.equal(expiredEff.hasExpiredSubscription, true);
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", testCategory: "unit_wise", branchId: cseBranch },
        studentBranchId: cseBranch,
        grants: [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: past }],
        entitlements: expiredEff,
        nowMs,
      }).allowed,
      false
    );
  });

  it("computes Admin Revenue solely from verified payments and excludes pending/rejected", () => {
    const nowMs = Date.parse("2026-12-21T12:00:00.000Z");
    const report = buildAdminRevenueReport({
      nowMs,
      payments: [
        {
          id: "p1",
          user_id: "u1",
          plan_code: "MONTHLY_PLAN",
          plan_name: "Monthly Plan",
          amount_inr: 99,
          status: "verified",
          created_at: "2026-12-01T10:00:00Z",
          verified_at: "2026-12-01T11:00:00Z",
        },
        {
          id: "p2",
          user_id: "u2",
          plan_code: "QUARTERLY_PLAN",
          plan_name: "Quarterly Plan",
          amount_inr: 249,
          status: "verified",
          created_at: "2026-12-02T10:00:00Z",
          verified_at: "2026-12-02T11:00:00Z",
        },
        {
          id: "p3",
          user_id: "u1",
          plan_code: "PLACEMENT_PACK",
          plan_name: "Placement Pack",
          amount_inr: 199,
          status: "verified",
          created_at: "2026-12-05T10:00:00Z",
          verified_at: "2026-12-05T11:00:00Z",
        },
        {
          id: "p4",
          user_id: "u3",
          plan_code: "ANNUAL_PLAN",
          plan_name: "Annual Plan",
          amount_inr: 799,
          status: "pending",
          created_at: "2026-12-10T10:00:00Z",
          verified_at: null,
        },
        {
          id: "p5",
          user_id: "u4",
          plan_code: "ANNUAL_PLAN",
          plan_name: "Annual Plan",
          amount_inr: 799,
          status: "rejected",
          created_at: "2026-12-11T10:00:00Z",
          verified_at: "2026-12-11T12:00:00Z",
        },
      ],
      subscriptions: [
        {
          id: "s1",
          user_id: "u1",
          plan_code: "MONTHLY_PLAN",
          plan_name: "Monthly Plan",
          status: "active",
          expires_at: "2027-01-01T00:00:00Z",
        },
        {
          id: "s2",
          user_id: "u5",
          plan_code: "MONTHLY_PLAN",
          plan_name: "Monthly Plan",
          status: "active",
          expires_at: "2026-12-10T00:00:00Z", // elapsed even before DB sweep!
        },
      ],
    });

    assert.equal(report.totalVerifiedRevenue, 99 + 249 + 199);
    assert.equal(report.monthlyPlanRevenue, 99);
    assert.equal(report.quarterlyPlanRevenue, 249);
    assert.equal(report.placementPackRevenue, 199);
    assert.equal(report.annualPlanRevenue, 0);
    assert.equal(report.totalPaidStudents, 2); // u1 and u2 only
    assert.equal(report.pendingPayments, 1);
    assert.equal(report.rejectedPayments, 1);
    assert.equal(report.activeSubscriptions, 1);
    assert.equal(report.expiredSubscriptions, 1);
  });

  it("enforces strict Zod validation on payment submission, rejection reasons, and plans", () => {
    assert.equal(
      submitPaymentSchema.safeParse({
        orderId: "11111111-1111-4111-8111-111111111111",
        planId: "22222222-2222-4222-8222-222222222222",
        amountPaidInr: 249,
        paymentDate: "2026-12-21",
        transactionReference: "435612349876",
        proofStoragePath: "user-id/proof.png",
      }).success,
      true
    );

    assert.equal(
      submitPaymentSchema.safeParse({
        orderId: "11111111-1111-4111-8111-111111111111",
        amountPaidInr: 0,
        transactionReference: "435612349876",
      }).success,
      false
    );

    // Rejecting a payment MUST require a non-trivial rejection reason
    assert.equal(
      verifyPaymentSchema.safeParse({
        paymentId: "11111111-1111-4111-8111-111111111111",
        decision: "rejected",
        rejectionReason: "",
      }).success,
      false
    );

    assert.equal(
      verifyPaymentSchema.safeParse({
        paymentId: "11111111-1111-4111-8111-111111111111",
        decision: "rejected",
        rejectionReason: "UTR not found in TECHLURA bank statement",
      }).success,
      true
    );

    assert.equal(
      updatePlanSchema.safeParse({
        planId: "11111111-1111-4111-8111-111111111111",
        name: "Quarterly Plan",
        description: "90-day preparation pack",
        priceInr: 249,
        durationDays: 90,
        isActive: true,
        isVisible: true,
      }).success,
      true
    );
  });

  it("verifies atomic verification RPC, non-destructive migration 0010 & strict API security", () => {
    const mig = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202612210010_phase7_monetization_and_subscriptions.sql"
      ),
      "utf8"
    );

    assert.ok(!/\bDROP\s+TABLE\b/i.test(mig));
    assert.ok(mig.includes("examhub_verify_payment_atomic"));
    assert.ok(mig.includes("FOR UPDATE"));
    assert.ok(mig.includes("examhub_expire_elapsed_subscriptions"));
    assert.ok(mig.includes("idx_examhub_subscriptions_unique_payment"));

    const verifyRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/admin/payments/verify/route.ts"),
      "utf8"
    );
    assert.ok(verifyRoute.includes("!session || !session.isAdmin"));
    assert.ok(verifyRoute.includes("examhub_verify_payment_atomic"));
    assert.ok(verifyRoute.includes('.eq("status", "pending")'));

    const exportRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/admin/payments/export/route.ts"),
      "utf8"
    );
    assert.ok(exportRoute.includes("!session || !session.isAdmin"));
    assert.ok(exportRoute.includes("escapeCsvCell"));

    const expireRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/admin/subscriptions/expire/route.ts"),
      "utf8"
    );
    assert.ok(expireRoute.includes("isCronAuthorized"));
    assert.ok(expireRoute.includes("!session || !session.isAdmin"));

    const payRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/payments/route.ts"),
      "utf8"
    );
    assert.ok(payRoute.includes("proofStoragePath.startsWith(`${session.userId}/`)"));
    assert.ok(payRoute.includes("amountPaidInr !== order.amount_inr"));
  });
});
