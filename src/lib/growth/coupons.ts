export interface CouponRule {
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
}

export interface CouponValidationResult {
  valid: boolean;
  error?: string;
  originalPriceInr: number;
  discountAmountInr: number;
  finalPriceInr: number;
}

/**
 * Pure server-side coupon eligibility & pricing calculator.
 * Never allows expired, inactive, over-limit, ineligible-plan, or >price discounts.
 */
export function evaluateCouponForOrder(params: {
  coupon: CouponRule;
  planCode: string;
  originalPriceInr: number;
  totalActiveOrRedeemedCount: number;
  studentActiveOrRedeemedCount: number;
  nowMs?: number;
}): CouponValidationResult {
  const {
    coupon,
    planCode,
    originalPriceInr,
    totalActiveOrRedeemedCount,
    studentActiveOrRedeemedCount,
    nowMs = Date.now(),
  } = params;

  const reject = (error: string): CouponValidationResult => ({
    valid: false,
    error,
    originalPriceInr,
    discountAmountInr: 0,
    finalPriceInr: originalPriceInr,
  });

  if (originalPriceInr <= 0) {
    return reject("Coupons cannot be applied to free plans.");
  }

  if (!coupon.is_active) {
    return reject("This coupon code is currently inactive.");
  }

  if (coupon.starts_at) {
    const startMs = new Date(coupon.starts_at).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) {
      return reject("This coupon campaign has not started yet.");
    }
  }

  if (coupon.expires_at) {
    const expMs = new Date(coupon.expires_at).getTime();
    if (!Number.isNaN(expMs) && nowMs >= expMs) {
      return reject("This coupon code has expired.");
    }
  }

  if (
    Array.isArray(coupon.applicable_plan_codes) &&
    coupon.applicable_plan_codes.length > 0 &&
    !coupon.applicable_plan_codes.includes(planCode)
  ) {
    return reject(`This coupon does not apply to ${planCode.replace("_", " ")}.`);
  }

  if (
    coupon.max_total_redemptions !== null &&
    totalActiveOrRedeemedCount >= coupon.max_total_redemptions
  ) {
    return reject("This coupon has reached its maximum total redemption limit.");
  }

  if (studentActiveOrRedeemedCount >= coupon.per_student_limit) {
    return reject("You have already reached the usage limit for this coupon.");
  }

  let rawDiscount = 0;
  if (coupon.discount_type === "percentage") {
    const pct = Math.max(0, Math.min(100, Number(coupon.discount_value || 0)));
    rawDiscount = Math.floor((originalPriceInr * pct) / 100);
    if (coupon.max_discount_inr !== null && coupon.max_discount_inr > 0) {
      rawDiscount = Math.min(rawDiscount, coupon.max_discount_inr);
    }
  } else {
    rawDiscount = Math.max(0, Number(coupon.discount_value || 0));
  }

  // Clamp discount so it NEVER exceeds original price and preserves minimum ₹1 UPI payable floor
  const maxAllowedDiscount = Math.max(0, originalPriceInr - 1);
  const discountAmountInr = Math.max(0, Math.min(rawDiscount, maxAllowedDiscount));
  const finalPriceInr = originalPriceInr - discountAmountInr;

  if (discountAmountInr <= 0) {
    return reject("This coupon produces zero eligible discount on the selected plan.");
  }

  return {
    valid: true,
    originalPriceInr,
    discountAmountInr,
    finalPriceInr,
  };
}

export interface CampaignRule {
  id: string;
  is_active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  applicable_plan_codes: string[];
}

export interface CampaignEligibilityResult {
  valid: boolean;
  error?: string;
}

/**
 * Pure server-side promotional campaign eligibility validator.
 * Enforces active status, start/end date windows, and plan applicability.
 */
export function evaluateCampaignEligibility(params: {
  campaign: CampaignRule;
  planCode: string;
  nowMs?: number;
}): CampaignEligibilityResult {
  const { campaign, planCode, nowMs = Date.now() } = params;

  if (!campaign.is_active) {
    return { valid: false, error: "This promotional campaign is currently inactive." };
  }

  if (campaign.starts_at) {
    const startMs = new Date(campaign.starts_at).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) {
      return { valid: false, error: "This promotional campaign has not started yet." };
    }
  }

  if (campaign.expires_at) {
    const expMs = new Date(campaign.expires_at).getTime();
    if (!Number.isNaN(expMs) && nowMs >= expMs) {
      return { valid: false, error: "This promotional campaign has expired." };
    }
  }

  if (
    Array.isArray(campaign.applicable_plan_codes) &&
    campaign.applicable_plan_codes.length > 0 &&
    !campaign.applicable_plan_codes.includes(planCode)
  ) {
    return {
      valid: false,
      error: `This promotional campaign does not apply to ${planCode.replace("_", " ")}.`,
    };
  }

  return { valid: true };
}
