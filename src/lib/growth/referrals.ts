export function buildDeterministicReferralCode(fullName: string, userId: string): string {
  const letters = (fullName || "TLX")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 4)
    .padEnd(3, "X");
  const suffix = (userId || "000000").replace(/-/g, "").toUpperCase().slice(0, 5);
  return `TLX-${letters}${suffix}`;
}

export function normalizePhoneDigits(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return digits.slice(-10);
}

export function maskReferredStudentLabel(referralId: string, indexNumber?: number): string {
  const code = (referralId || "").replace(/-/g, "").toUpperCase().slice(0, 4) || "USER";
  return indexNumber !== undefined ? `Referred Student #${indexNumber + 1} (${code})` : `Student (${code})`;
}

export interface ReferralEligibilityCheck {
  eligible: boolean;
  reason?: string;
}

/**
 * Prevents self-referrals, inactive campaigns, below-minimum purchases,
 * duplicate accounts sharing email/phone, and duplicate reward issuance.
 */
export function evaluateReferralAttribution(params: {
  referrerId: string;
  referredUserId: string;
  referrerEmail: string;
  referredEmail: string;
  referrerPhone?: string | null;
  referredPhone?: string | null;
  alreadyAttributedEmail?: boolean;
}): ReferralEligibilityCheck {
  const {
    referrerId,
    referredUserId,
    referrerEmail,
    referredEmail,
    referrerPhone,
    referredPhone,
    alreadyAttributedEmail = false,
  } = params;

  if (referrerId === referredUserId) {
    return { eligible: false, reason: "Self-referrals are not permitted." };
  }

  if (referrerEmail.trim().toLowerCase() === referredEmail.trim().toLowerCase()) {
    return { eligible: false, reason: "Referrer and referred email cannot match." };
  }

  const refPhoneNorm = normalizePhoneDigits(referrerPhone);
  const newPhoneNorm = normalizePhoneDigits(referredPhone);
  if (refPhoneNorm && newPhoneNorm && refPhoneNorm === newPhoneNorm) {
    return {
      eligible: false,
      reason: "Referral blocked because phone number matches the referrer account.",
    };
  }

  if (alreadyAttributedEmail) {
    return { eligible: false, reason: "This email has already used a referral attribution." };
  }

  return { eligible: true };
}

export function evaluateReferralRewardQualification(params: {
  settingsEnabled: boolean;
  rewardAmountInr: number;
  minPurchaseInr: number;
  verifiedPaymentStatus: string;
  verifiedOrderAmountInr: number;
  referralStatus: string;
  hasExistingRewardForReferral: boolean;
  hasExistingRewardForPayment: boolean;
}): ReferralEligibilityCheck {
  const {
    settingsEnabled,
    rewardAmountInr,
    minPurchaseInr,
    verifiedPaymentStatus,
    verifiedOrderAmountInr,
    referralStatus,
    hasExistingRewardForReferral,
    hasExistingRewardForPayment,
  } = params;

  if (!settingsEnabled || rewardAmountInr <= 0) {
    return { eligible: false, reason: "Referral rewards are currently disabled." };
  }
  if (verifiedPaymentStatus !== "verified") {
    return { eligible: false, reason: "Only admin-verified payments qualify for referral rewards." };
  }
  if (verifiedOrderAmountInr < minPurchaseInr) {
    return {
      eligible: false,
      reason: `Minimum qualifying purchase is ₹${minPurchaseInr}.`,
    };
  }
  if (referralStatus !== "pending" && referralStatus !== "qualified") {
    return { eligible: false, reason: `Referral is already ${referralStatus}.` };
  }
  if (hasExistingRewardForReferral || hasExistingRewardForPayment) {
    return { eligible: false, reason: "Duplicate referral reward blocked." };
  }

  return { eligible: true };
}
