export type ExamAccessTier = "free" | "premium" | "placement_pack";

export type TestCategory =
  | "free_sample"
  | "topic_wise"
  | "unit_wise"
  | "subject_wise"
  | "internal_assessment"
  | "semester_model"
  | "numerical_challenge"
  | "programming_coding"
  | "arrear_prep"
  | "grand_mock"
  | "previous_year"
  | "placement_prep"
  | "school_practice"
  | "school_mock"
  | "mock";

export interface ProductAccessGrant {
  productCode: string;
  isActive: boolean;
  expiresAt: string | null;
}

export interface PlanEntitlement {
  productCode: string;
  planCode: string;
  maxFreeTestsPerBranch: number;
  canAccessBranchBank: boolean;
  canAccessUnitTests: boolean;
  canAccessSubjectTests: boolean;
  canAccessInternalTests: boolean;
  canAccessSemesterModels: boolean;
  canAccessNumericalTests: boolean;
  canAccessCodingTests: boolean;
  canAccessArrearPrep: boolean;
  canAccessGrandMocks: boolean;
  canAccessPyq: boolean;
  canAccessPlacementPack: boolean;
  canBookmarkQuestions: boolean;
  canAccessFullAnalytics: boolean;
}

export interface EffectiveEntitlements {
  hasActivePro: boolean;
  hasActivePlacement: boolean;
  hasExpiredSubscription: boolean;
  canAccessBranchBank: boolean;
  canAccessUnitTests: boolean;
  canAccessSubjectTests: boolean;
  canAccessInternalTests: boolean;
  canAccessSemesterModels: boolean;
  canAccessNumericalTests: boolean;
  canAccessCodingTests: boolean;
  canAccessArrearPrep: boolean;
  canAccessGrandMocks: boolean;
  canAccessPyq: boolean;
  canAccessPlacementPack: boolean;
  canBookmarkQuestions: boolean;
  canAccessFullAnalytics: boolean;
}

export function isGrantActive(grant: ProductAccessGrant, nowMs: number = Date.now()): boolean {
  if (!grant.isActive) return false;
  if (!grant.expiresAt) return true;
  const expiresMs = new Date(grant.expiresAt).getTime();
  if (Number.isNaN(expiresMs)) return false;
  return expiresMs > nowMs;
}

export function isGrantExpired(grant: ProductAccessGrant, nowMs: number = Date.now()): boolean {
  if (!grant.expiresAt) return false;
  const expiresMs = new Date(grant.expiresAt).getTime();
  if (Number.isNaN(expiresMs)) return false;
  return expiresMs <= nowMs;
}

export function resolveEffectiveEntitlements(
  grants: ProductAccessGrant[],
  dbEntitlements: PlanEntitlement[] = [],
  nowMs: number = Date.now(),
  activePlanCodes: string[] = []
): EffectiveEntitlements {
  const activeGrants = grants.filter((g) => isGrantActive(g, nowMs));
  const activeCodes = new Set(activeGrants.map((g) => g.productCode));
  const hasExpiredSubscription = grants.some(
    (g) => g.productCode !== "EXAMHUB_FREE" && isGrantExpired(g, nowMs)
  );

  const hasActivePro = activeCodes.has("EXAMHUB_PRO");
  const activePlanSet = new Set(activePlanCodes);

  // When active plan codes are known, match exact plan rows so Monthly, Quarterly, and Annual stay isolated
  const matching =
    activePlanSet.size > 0
      ? dbEntitlements.filter(
          (e) => activeCodes.has(e.productCode) && activePlanSet.has(e.planCode)
        )
      : dbEntitlements.filter((e) => activeCodes.has(e.productCode));

  if (matching.length > 0) {
    const canAccessPlacement = matching.some((m) => m.canAccessPlacementPack);
    return {
      hasActivePro,
      hasActivePlacement: canAccessPlacement || activeCodes.has("PLACEMENT_PACK"),
      hasExpiredSubscription,
      canAccessBranchBank: matching.some((m) => m.canAccessBranchBank),
      canAccessUnitTests: matching.some((m) => m.canAccessUnitTests),
      canAccessSubjectTests: matching.some((m) => m.canAccessSubjectTests),
      canAccessInternalTests: matching.some((m) => m.canAccessInternalTests),
      canAccessSemesterModels: matching.some((m) => m.canAccessSemesterModels),
      canAccessNumericalTests: matching.some((m) => m.canAccessNumericalTests),
      canAccessCodingTests: matching.some((m) => m.canAccessCodingTests),
      canAccessArrearPrep: matching.some((m) => m.canAccessArrearPrep),
      canAccessGrandMocks: matching.some((m) => m.canAccessGrandMocks),
      canAccessPyq: matching.some((m) => m.canAccessPyq),
      canAccessPlacementPack: canAccessPlacement,
      canBookmarkQuestions: matching.some((m) => m.canBookmarkQuestions),
      canAccessFullAnalytics: matching.some((m) => m.canAccessFullAnalytics),
    };
  }

  const hasActivePlacement = activeCodes.has("PLACEMENT_PACK") || hasActivePro;

  // Deterministic fallback matching database seed if entitlements table has no rows loaded
  return {
    hasActivePro,
    hasActivePlacement,
    hasExpiredSubscription,
    canAccessBranchBank: hasActivePro,
    canAccessUnitTests: hasActivePro,
    canAccessSubjectTests: hasActivePro,
    canAccessInternalTests: hasActivePro,
    canAccessSemesterModels: hasActivePro,
    canAccessNumericalTests: hasActivePro,
    canAccessCodingTests: hasActivePro || hasActivePlacement,
    canAccessArrearPrep: hasActivePro,
    canAccessGrandMocks: hasActivePro,
    canAccessPyq: hasActivePro,
    canAccessPlacementPack: hasActivePlacement,
    canBookmarkQuestions: hasActivePro,
    canAccessFullAnalytics: hasActivePro,
  };
}

export function canAccessExamTier(
  tier: ExamAccessTier,
  grants: ProductAccessGrant[],
  nowMs: number = Date.now()
): boolean {
  if (tier === "free") return true;

  const activeCodes = new Set(
    grants.filter((g) => isGrantActive(g, nowMs)).map((g) => g.productCode)
  );

  if (tier === "premium") {
    return activeCodes.has("EXAMHUB_PRO");
  }

  if (tier === "placement_pack") {
    // Placement pack grants placement_pack tests; EXAMHUB_PRO grants both
    return activeCodes.has("PLACEMENT_PACK") || activeCodes.has("EXAMHUB_PRO");
  }

  return false;
}

/**
 * Server-side check for Anna University branch isolation & subscription entitlements.
 * - Free branch samples are restricted to the student's selected branch.
 * - Placement pack does NOT unlock semester/branch academic banks.
 */
export function canStudentAccessExamination(params: {
  exam: {
    accessTier: ExamAccessTier;
    testCategory?: string | null;
    branchId?: string | null;
    regulationId?: string | null;
    isFreeBranchSample?: boolean;
  };
  studentBranchId?: string | null;
  studentRegulationId?: string | null;
  grants: ProductAccessGrant[];
  entitlements?: EffectiveEntitlements;
  isAdmin?: boolean;
  nowMs?: number;
}): { allowed: boolean; reason?: string } {
  const {
    exam,
    studentBranchId,
    studentRegulationId,
    grants,
    isAdmin = false,
    nowMs = Date.now(),
  } = params;
  if (isAdmin) return { allowed: true };

  const eff = params.entitlements ?? resolveEffectiveEntitlements(grants, [], nowMs);

  // Enforce branch & regulation isolation whenever the test is branch-scoped
  if (exam.branchId && (!studentBranchId || exam.branchId !== studentBranchId)) {
    return {
      allowed: false,
      reason: studentBranchId
        ? "This examination belongs to a different engineering branch."
        : "Complete your Anna University branch onboarding to access branch-specific tests.",
    };
  }

  if (exam.regulationId && studentRegulationId && exam.regulationId !== studentRegulationId) {
    return {
      allowed: false,
      reason: "This examination belongs to a different Anna University regulation.",
    };
  }

  if (exam.accessTier === "free") {
    return { allowed: true };
  }

  if (exam.accessTier === "placement_pack") {
    const allowedPlacement = params.entitlements
      ? eff.canAccessPlacementPack
      : eff.canAccessPlacementPack || canAccessExamTier("placement_pack", grants, nowMs);
    if (allowedPlacement) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: "Requires the Placement Preparation Pack (₹199) or Annual Plan (₹799).",
    };
  }

  // Premium / Branch bank tests: Placement Pack alone MUST NOT unlock semester branch tests
  if (!eff.canAccessBranchBank && !canAccessExamTier("premium", grants, nowMs)) {
    return {
      allowed: false,
      reason: eff.hasExpiredSubscription
        ? "Your subscription has expired. Please renew your plan to unlock this test."
        : "Upgrade to Monthly (₹99), Quarterly (₹249), or Annual (₹799) to unlock this test.",
    };
  }

  if (exam.testCategory === "arrear_prep" && !eff.canAccessArrearPrep) {
    return {
      allowed: false,
      reason: "Arrear Preparation requires the Quarterly (₹249) or Annual (₹799) plan.",
    };
  }

  if (exam.testCategory === "grand_mock" && !eff.canAccessGrandMocks) {
    return {
      allowed: false,
      reason: "Grand Mock Examinations require the Quarterly (₹249) or Annual (₹799) plan.",
    };
  }

  if (exam.testCategory === "unit_wise" && !eff.canAccessUnitTests) {
    return {
      allowed: false,
      reason: "Unit-Wise Tests require Monthly (₹99), Quarterly (₹249), or Annual (₹799).",
    };
  }

  if (exam.testCategory === "subject_wise" && !eff.canAccessSubjectTests) {
    return {
      allowed: false,
      reason: "Subject-Wise Tests require Monthly (₹99), Quarterly (₹249), or Annual (₹799).",
    };
  }

  if (exam.testCategory === "internal_assessment" && !eff.canAccessInternalTests) {
    return {
      allowed: false,
      reason: "Internal Assessment tests require an active paid plan.",
    };
  }

  if (exam.testCategory === "semester_model" && !eff.canAccessSemesterModels) {
    return {
      allowed: false,
      reason: "Semester Model examinations require an active paid plan.",
    };
  }

  if (exam.testCategory === "numerical_challenge" && !eff.canAccessNumericalTests) {
    return {
      allowed: false,
      reason: "Numerical Challenges require an active paid plan.",
    };
  }

  if (exam.testCategory === "previous_year" && !eff.canAccessPyq) {
    return {
      allowed: false,
      reason: "Previous-Year Question papers require an active paid plan.",
    };
  }

  return { allowed: true };
}

export function computeSubscriptionExpiry(
  durationDays: number | null,
  fromDate: Date = new Date()
): string | null {
  if (!durationDays || durationDays <= 0) return null;
  const expires = new Date(fromDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
  return expires.toISOString();
}

/**
 * Consistent renewal policy: if the student already has an unexpired subscription
 * on the same product, extend from its existing expiry so no remaining days are lost.
 */
export function computeRenewalExpiry(
  durationDays: number | null,
  existingExpiresAt: string | null | undefined,
  nowDate: Date = new Date()
): string | null {
  if (!durationDays || durationDays <= 0) return null;
  let baseDate = nowDate;
  if (existingExpiresAt) {
    const existingMs = new Date(existingExpiresAt).getTime();
    if (!Number.isNaN(existingMs) && existingMs > nowDate.getTime()) {
      baseDate = new Date(existingMs);
    }
  }
  return computeSubscriptionExpiry(durationDays, baseDate);
}

export function getRemainingDays(
  expiresAt: string | null | undefined,
  nowMs: number = Date.now()
): number | null {
  if (!expiresAt) return null;
  const expMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expMs)) return null;
  if (expMs <= nowMs) return 0;
  return Math.ceil((expMs - nowMs) / (24 * 60 * 60 * 1000));
}

export function isExpiringSoon(
  expiresAt: string | null | undefined,
  withinDays: number = 5,
  nowMs: number = Date.now()
): boolean {
  const days = getRemainingDays(expiresAt, nowMs);
  return days !== null && days > 0 && days <= withinDays;
}
