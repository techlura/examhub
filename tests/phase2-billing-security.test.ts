import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  couponValidateSchema,
  createOrderSchema,
  isValidPaymentProofPath,
  normalizeCouponCode,
} from "../src/lib/validation/schemas";
import { checkRateLimit, resetRateLimiterForTests } from "../src/lib/security/rate-limit";
import { evaluateCampaignEligibility, type CampaignRule } from "../src/lib/growth/coupons";

const SAMPLE_UUID = "11111111-1111-4111-8111-111111111111";
const OTHER_UUID = "22222222-2222-4222-8222-222222222222";

describe("Phase 2 Billing Security Hardening", () => {
  it("1. Rejects SQL LIKE wildcards in coupon schemas, normalizes codes safely, and verifies route rate limiting", () => {
    assert.equal(normalizeCouponCode("  au_save20  "), "AU_SAVE20");

    // Rejects % wildcards and leading underscores / spaces
    for (const badCode of ["%", "%%", "AU%", "%20OFF", "____", "_SAVE", "SAVE 20", "AU\\20"]) {
      assert.equal(
        couponValidateSchema.safeParse({ planId: SAMPLE_UUID, couponCode: badCode }).success,
        false,
        `couponValidateSchema must reject wildcard/unsafe code: ${badCode}`
      );
      assert.equal(
        createOrderSchema.safeParse({ planId: SAMPLE_UUID, couponCode: badCode }).success,
        false,
        `createOrderSchema must reject wildcard/unsafe code: ${badCode}`
      );
    }

    // Allows legitimate alphanumeric/-/_ coupon codes and empty optional order coupon
    for (const goodCode of ["AU20", "SAVE_50", "FESTIVE-2026"]) {
      assert.equal(
        couponValidateSchema.safeParse({ planId: SAMPLE_UUID, couponCode: goodCode }).success,
        true
      );
      assert.equal(
        createOrderSchema.safeParse({ planId: SAMPLE_UUID, couponCode: goodCode }).success,
        true
      );
    }
    assert.equal(createOrderSchema.safeParse({ planId: SAMPLE_UUID, couponCode: "" }).success, true);
    assert.equal(createOrderSchema.safeParse({ planId: SAMPLE_UUID, couponCode: null }).success, true);

    // Rate limiter test matching coupon-validate window
    resetRateLimiterForTests();
    for (let i = 0; i < 15; i++) {
      assert.equal(checkRateLimit(`coupon-validate:${SAMPLE_UUID}`, 15, 60_000, 1000 + i).allowed, true);
    }
    assert.equal(checkRateLimit(`coupon-validate:${SAMPLE_UUID}`, 15, 60_000, 1020).allowed, false);

    // Verify coupon & order API routes never use .ilike() and use rate limit / atomic RPC
    const validateSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/coupons/validate/route.ts"),
      "utf8"
    );
    assert.equal(validateSrc.includes(".ilike("), false);
    assert.ok(validateSrc.includes("checkRateLimit"));
    assert.ok(validateSrc.includes("normalizeCouponCode"));
    assert.ok(validateSrc.includes('.eq("code", cleanCode)'));

    const ordersSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/orders/route.ts"),
      "utf8"
    );
    assert.equal(ordersSrc.includes(".ilike("), false);
    assert.ok(ordersSrc.includes("examhub_create_order_atomic"));
  });

  it("2. Validates payment proof storage paths strictly against user UUID and allowed extensions", () => {
    // Valid PNG, JPEG (jpg/jpeg), WEBP, PDF paths
    for (const valid of [
      `${SAMPLE_UUID}/1766000000000-a1b2c3d4.png`,
      `${SAMPLE_UUID}/1766000000000-a1b2c3d4.jpg`,
      `${SAMPLE_UUID}/1766000000000-a1b2c3d4.jpeg`,
      `${SAMPLE_UUID}/1766000000000-a1b2c3d4.webp`,
      `${SAMPLE_UUID}/1766000000000-a1b2c3d4.pdf`,
      `${SAMPLE_UUID}/proof_01.PNG`,
    ]) {
      assert.equal(isValidPaymentProofPath(valid, SAMPLE_UUID), true, `Should allow ${valid}`);
    }

    // Reject path traversal, encoded traversal, unexpected folders, wrong UUID, invalid extensions
    for (const invalid of [
      `${SAMPLE_UUID}/../${OTHER_UUID}/proof.png`,
      `${SAMPLE_UUID}/%2e%2e/${OTHER_UUID}/proof.png`,
      `${SAMPLE_UUID}/..%2f${OTHER_UUID}/proof.png`,
      `${SAMPLE_UUID}/%2E%2E/proof.png`,
      `${SAMPLE_UUID}\\proof.png`,
      `${SAMPLE_UUID}/nested/proof.png`,
      `${OTHER_UUID}/1766000000000-a1b2c3d4.png`,
      `other-folder/proof.png`,
      `${SAMPLE_UUID}/proof.svg`,
      `${SAMPLE_UUID}/proof.html`,
      `${SAMPLE_UUID}/proof.png.exe`,
      `${SAMPLE_UUID}/..png`,
      `${SAMPLE_UUID}/proof.png?token=abc`,
      ` ${SAMPLE_UUID}/proof.png`,
      "",
    ]) {
      assert.equal(
        isValidPaymentProofPath(invalid, SAMPLE_UUID),
        false,
        `Should reject unsafe proof path: ${invalid}`
      );
    }

    const paymentsSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/payments/route.ts"),
      "utf8"
    );
    assert.ok(paymentsSrc.includes("isValidPaymentProofPath"));
  });

  it("3 & 4. Blocks rejected/cancelled/paid order payments and guards pending concurrency without deleting data", () => {
    const paymentsSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/payments/route.ts"),
      "utf8"
    );
    assert.equal(paymentsSrc.includes(".ilike("), false);
    assert.ok(paymentsSrc.includes("examhub_submit_payment_atomic"));
    assert.ok(
      paymentsSrc.includes('order.status === "paid" || order.status === "rejected" || order.status === "cancelled"')
    );
    assert.ok(paymentsSrc.includes('"23505"'));

    const mig13 = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202612210013_phase2_billing_security_hardening.sql"
      ),
      "utf8"
    );
    const mig13NoComments = mig13.replace(/--.*$/gm, "");
    // Non-destructive guarantees
    assert.ok(mig13NoComments.includes("BEGIN;"));
    assert.ok(mig13NoComments.includes("COMMIT;"));
    assert.equal(/\bDROP\s+TABLE\b/i.test(mig13NoComments), false);
    assert.equal(/\bDELETE\s+FROM\b/i.test(mig13NoComments), false);
    assert.equal(/\bTRUNCATE\b/i.test(mig13NoComments), false);

    // Inspects existing pending rows safely before creating partial unique indexes (preserving rejected history)
    assert.ok(mig13NoComments.includes("HAVING count(*) > 1"));
    assert.ok(mig13NoComments.includes("idx_examhub_payments_one_pending_per_order"));
    assert.ok(mig13NoComments.includes("idx_examhub_payments_pending_tx_ref"));
    assert.ok(mig13NoComments.includes("WHERE status = 'pending'"));

    // Atomic RPCs + locking + exact coupon matching + strict service_role permissions
    assert.ok(mig13NoComments.includes("examhub_create_order_atomic"));
    assert.ok(mig13NoComments.includes("WHERE upper(code) = v_clean_coupon"));
    assert.equal(/\bILIKE\b/i.test(mig13NoComments), false);
    assert.ok(mig13.includes("examhub_submit_payment_atomic"));
    assert.ok(mig13.includes("pg_advisory_xact_lock"));
    assert.ok(mig13.includes("FOR UPDATE"));
    assert.ok(
      mig13.includes(
        "REVOKE ALL ON FUNCTION public.examhub_create_order_atomic(UUID, UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;"
      )
    );
    assert.ok(
      mig13.includes(
        "REVOKE ALL ON FUNCTION public.examhub_submit_payment_atomic(UUID, UUID, UUID, INTEGER, DATE, TEXT, TEXT) FROM PUBLIC, anon, authenticated;"
      )
    );
  });

  it("5. Verifies exact RPC contracts, fallback guards, UUID bounds, and 0012/0013 state compatibility", () => {
    const ordersSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/orders/route.ts"),
      "utf8"
    );
    const paymentsSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/payments/route.ts"),
      "utf8"
    );
    const mig12 = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202612210012_phase1_critical_security_fixes.sql"
      ),
      "utf8"
    );
    const mig13 = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202612210013_phase2_billing_security_hardening.sql"
      ),
      "utf8"
    );

    // Order RPC parameter & error-guard alignment
    for (const param of [
      "p_user_id",
      "p_plan_id",
      "p_order_reference",
      "p_coupon_code",
      "p_campaign_id",
    ]) {
      assert.ok(ordersSrc.includes(param), `orders/route.ts missing RPC param ${param}`);
      assert.ok(mig13.includes(param), `migration 0013 missing RPC param ${param}`);
    }
    assert.ok(ordersSrc.includes("p_user_id: session.userId"));
    assert.ok(ordersSrc.includes("42883") && ordersSrc.includes("PGRST202"));

    // Payment RPC parameter & pre-RPC validation ordering
    for (const param of [
      "p_user_id",
      "p_order_id",
      "p_plan_id",
      "p_amount_paid_inr",
      "p_payment_date",
      "p_transaction_reference",
      "p_proof_storage_path",
    ]) {
      assert.ok(paymentsSrc.includes(param), `payments/route.ts missing RPC param ${param}`);
      assert.ok(mig13.includes(param), `migration 0013 missing RPC param ${param}`);
    }
    assert.ok(paymentsSrc.includes("p_user_id: session.userId"));
    assert.ok(paymentsSrc.includes("42883") && paymentsSrc.includes("PGRST202"));
    assert.ok(
      paymentsSrc.indexOf("isValidPaymentProofPath") <
        paymentsSrc.indexOf("examhub_submit_payment_atomic"),
      "payments/route.ts must validate proofStoragePath before invoking RPC"
    );

    // Non-UUID userIds and invalid proof paths always rejected
    const mixedCaseUuid = "abcdef12-3456-4789-abcd-1234567890ab";
    assert.equal(isValidPaymentProofPath("user-id/proof.png", "user-id"), false);
    assert.equal(isValidPaymentProofPath(`${mixedCaseUuid}/proof.png`, ""), false);
    assert.equal(
      isValidPaymentProofPath(`${mixedCaseUuid.toUpperCase()}/proof.png`, mixedCaseUuid),
      false
    );

    // Cross-user rate limit isolation
    resetRateLimiterForTests();
    for (let i = 0; i < 15; i++) {
      assert.equal(checkRateLimit(`coupon-validate:${SAMPLE_UUID}`, 15, 60_000, 5000 + i).allowed, true);
    }
    assert.equal(checkRateLimit(`coupon-validate:${SAMPLE_UUID}`, 15, 60_000, 5020).allowed, false);
    assert.equal(checkRateLimit(`coupon-validate:${OTHER_UUID}`, 15, 60_000, 5020).allowed, true);

    // Compatibility with Migration 0012 verification RPC: pending_verification is not blocked by paid/cancelled guard
    assert.ok(mig13.includes("SET status = 'pending_verification'"));
    assert.ok(mig12.includes("IF v_order.status IN ('paid', 'cancelled') THEN"));
    assert.ok(mig13.includes("WHERE status = 'pending'"));
  });

  it("6. Enforces campaign active status, date window, and applicable plans across helper, API fallback, and migration 0013", () => {
    const nowMs = Date.parse("2026-12-22T12:00:00Z");
    const baseCampaign: CampaignRule = {
      id: SAMPLE_UUID,
      is_active: true,
      starts_at: "2026-12-20T00:00:00Z",
      expires_at: "2026-12-31T23:59:59Z",
      applicable_plan_codes: ["MONTHLY_PLAN", "QUARTERLY_PLAN"],
    };

    // Active within window and matching plan
    assert.equal(
      evaluateCampaignEligibility({
        campaign: baseCampaign,
        planCode: "MONTHLY_PLAN",
        nowMs,
      }).valid,
      true
    );

    // Active campaign with empty applicable_plan_codes applies to all paid plans
    assert.equal(
      evaluateCampaignEligibility({
        campaign: { ...baseCampaign, applicable_plan_codes: [] },
        planCode: "ANNUAL_PLAN",
        nowMs,
      }).valid,
      true
    );

    // Inactive campaign rejected
    assert.equal(
      evaluateCampaignEligibility({
        campaign: { ...baseCampaign, is_active: false },
        planCode: "MONTHLY_PLAN",
        nowMs,
      }).valid,
      false
    );

    // Expired campaign rejected (exact boundary and past)
    assert.equal(
      evaluateCampaignEligibility({
        campaign: { ...baseCampaign, expires_at: "2026-12-22T12:00:00Z" },
        planCode: "MONTHLY_PLAN",
        nowMs,
      }).valid,
      false
    );
    assert.equal(
      evaluateCampaignEligibility({
        campaign: { ...baseCampaign, expires_at: "2026-12-21T00:00:00Z" },
        planCode: "MONTHLY_PLAN",
        nowMs,
      }).valid,
      false
    );

    // Not-yet-active campaign rejected
    assert.equal(
      evaluateCampaignEligibility({
        campaign: { ...baseCampaign, starts_at: "2026-12-25T00:00:00Z" },
        planCode: "MONTHLY_PLAN",
        nowMs,
      }).valid,
      false
    );

    // Plan-ineligible campaign rejected
    assert.equal(
      evaluateCampaignEligibility({
        campaign: baseCampaign,
        planCode: "ANNUAL_PLAN",
        nowMs,
      }).valid,
      false
    );

    // Verify Migration 0013 RPC & orders fallback enforce identical campaign checks
    const mig13 = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202612210013_phase2_billing_security_hardening.sql"
      ),
      "utf8"
    );
    assert.ok(mig13.includes("v_campaign public.examhub_campaigns%ROWTYPE"));
    assert.ok(mig13.includes("IF NOT v_campaign.is_active THEN"));
    assert.ok(mig13.includes("v_campaign.starts_at IS NOT NULL AND v_now < v_campaign.starts_at"));
    assert.ok(mig13.includes("v_campaign.expires_at IS NOT NULL AND v_now >= v_campaign.expires_at"));
    assert.ok(mig13.includes("v_campaign.applicable_plan_codes"));
    assert.ok(mig13.includes("AND (starts_at IS NULL OR starts_at <= v_now)"));
    assert.ok(mig13.includes("AND (expires_at IS NULL OR expires_at > v_now)"));

    const ordersSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/billing/orders/route.ts"),
      "utf8"
    );
    assert.ok(ordersSrc.includes("evaluateCampaignEligibility"));
  });
});
