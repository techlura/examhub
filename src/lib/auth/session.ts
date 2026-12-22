import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabaseClient, createAdminSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, isSupabaseSecretConfigured } from "@/lib/env";
import { resolveAdminSessionGuard } from "@/lib/auth/admin-guard";
import {
  resolveEffectiveEntitlements,
  type EffectiveEntitlements,
  type PlanEntitlement,
  type ProductAccessGrant,
} from "@/lib/subscriptions/access";

export type AppRole = "student" | "admin" | "super_admin";

export interface ExamHubProfile {
  id: string;
  full_name: string;
  email: string;
  student_category: "school" | "college" | null;
  university: string | null;
  regulation_id: string | null;
  degree: "B.E." | "B.Tech." | null;
  branch_id: string | null;
  current_semester: number | null;
  institution_name: string | null;
  class_or_degree: string | null;
  state: string;
  phone: string | null;
  account_status: "active" | "suspended";
  suspended_reason: string | null;
  onboarding_completed: boolean;
  created_at: string;
}

export interface SchoolProfile {
  id: string;
  user_id: string;
  board: "CBSE" | "TN_STATE_BOARD";
  class_level: number;
  preferred_subjects: string[];
}

export interface RegulationSummary {
  id: string;
  code: string;
  name: string;
  institution_scope: string;
}

export interface BranchSummary {
  id: string;
  code: string;
  name: string;
  degree: "B.E." | "B.Tech.";
}

export interface CurrentSessionContext {
  configured: boolean;
  userId: string;
  email: string;
  profile: ExamHubProfile | null;
  schoolProfile: SchoolProfile | null;
  regulation: RegulationSummary | null;
  branch: BranchSummary | null;
  roles: AppRole[];
  roleVerified: boolean;
  isAdmin: boolean;
  productGrants: ProductAccessGrant[];
  entitlements: EffectiveEntitlements;
  dbError: string | null;
}

async function withTimeout<T>(promise: PromiseLike<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export const getCurrentSessionContext = cache(async (): Promise<CurrentSessionContext | null> => {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  let user = null;
  try {
    const authRes = await withTimeout(supabase.auth.getUser(), 8000, "Supabase auth check");
    user = authRes.data.user;
  } catch (err) {
    console.error("getCurrentSessionContext auth error:", err);
    return null;
  }

  if (!user) return null;

  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;

  try {
    const [profileRes, rolesRes, schoolRes, accessRes, entRes, activeSubsRes] = await withTimeout(
      Promise.all([
        db.from("examhub_profiles").select("*").eq("id", user.id).maybeSingle(),
        db.from("examhub_user_roles").select("role").eq("user_id", user.id),
        db.from("examhub_school_profiles").select("*").eq("user_id", user.id).maybeSingle(),
        db
          .from("examhub_product_access")
          .select("is_active, expires_at, examhub_products(code)")
          .eq("user_id", user.id),
        db
          .from("examhub_plan_entitlements")
          .select("*, examhub_plans(code), examhub_products(code)"),
        db
          .from("examhub_subscriptions")
          .select("status, expires_at, examhub_plans(code)")
          .eq("user_id", user.id)
          .eq("status", "active"),
      ]),
      8000,
      "Supabase profile & role query"
    );

    const dbError = rolesRes.error?.message || profileRes.error?.message || null;
    const profile = (profileRes.data as ExamHubProfile | null) ?? null;

    let regulation: RegulationSummary | null = null;
    let branch: BranchSummary | null = null;

    if (profile?.regulation_id || profile?.branch_id) {
      const [regRes, brRes] = await Promise.all([
        profile.regulation_id
          ? db
              .from("examhub_regulations")
              .select("id, code, name, institution_scope")
              .eq("id", profile.regulation_id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        profile.branch_id
          ? db
              .from("examhub_branches")
              .select("id, code, name, degree")
              .eq("id", profile.branch_id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      regulation = (regRes.data as RegulationSummary | null) ?? null;
      branch = (brRes.data as BranchSummary | null) ?? null;
    }

    const roleVerified = !rolesRes.error;
    const roles = ((rolesRes.data ?? []) as Array<{ role: AppRole }>).map((r) => r.role);
    if (roleVerified && roles.length === 0) {
      roles.push("student");
    }
    const isAdmin = roleVerified && (roles.includes("admin") || roles.includes("super_admin"));

    const grants: ProductAccessGrant[] = (
      (accessRes.data ?? []) as Array<{
        is_active: boolean;
        expires_at: string | null;
        examhub_products: { code: string } | Array<{ code: string }> | null;
      }>
    )
      .map((row) => {
        const prod = Array.isArray(row.examhub_products)
          ? row.examhub_products[0]
          : row.examhub_products;
        return {
          productCode: prod?.code ?? "",
          isActive: row.is_active,
          expiresAt: row.expires_at,
        };
      })
      .filter((g) => Boolean(g.productCode));

    const dbEntitlements: PlanEntitlement[] = (
      (entRes.data ?? []) as Array<Record<string, unknown>>
    ).map((row) => {
      const prod = Array.isArray(row.examhub_products)
        ? (row.examhub_products[0] as { code?: string })
        : (row.examhub_products as { code?: string } | null);
      const pl = Array.isArray(row.examhub_plans)
        ? (row.examhub_plans[0] as { code?: string })
        : (row.examhub_plans as { code?: string } | null);
      return {
        productCode: prod?.code ?? "",
        planCode: pl?.code ?? "",
        maxFreeTestsPerBranch: Number(row.max_free_tests_per_branch ?? 4),
        canAccessBranchBank: Boolean(row.can_access_branch_bank),
        canAccessUnitTests: Boolean(row.can_access_unit_tests),
        canAccessSubjectTests: Boolean(row.can_access_subject_tests),
        canAccessInternalTests: Boolean(row.can_access_internal_tests),
        canAccessSemesterModels: Boolean(row.can_access_semester_models),
        canAccessNumericalTests: Boolean(row.can_access_numerical_tests),
        canAccessCodingTests: Boolean(row.can_access_coding_tests),
        canAccessArrearPrep: Boolean(row.can_access_arrear_prep),
        canAccessGrandMocks: Boolean(row.can_access_grand_mocks),
        canAccessPyq: Boolean(row.can_access_pyq),
        canAccessPlacementPack: Boolean(row.can_access_placement_pack),
        canBookmarkQuestions: Boolean(row.can_bookmark_questions),
        canAccessFullAnalytics: Boolean(row.can_access_full_analytics),
      };
    });

    const nowMs = Date.now();
    const activePlanCodes = (
      (activeSubsRes.data ?? []) as Array<{
        status: string;
        expires_at: string | null;
        examhub_plans: { code: string } | Array<{ code: string }> | null;
      }>
    )
      .filter((s) => {
        if (!s.expires_at) return true;
        const ms = new Date(s.expires_at).getTime();
        return !Number.isNaN(ms) && ms > nowMs;
      })
      .map((s) => {
        const pl = Array.isArray(s.examhub_plans) ? s.examhub_plans[0] : s.examhub_plans;
        return pl?.code ?? "";
      })
      .filter(Boolean);

    const entitlements = resolveEffectiveEntitlements(grants, dbEntitlements, nowMs, activePlanCodes);

    return {
      configured: true,
      userId: user.id,
      email: user.email || "",
      profile,
      schoolProfile: (schoolRes.data as SchoolProfile | null) ?? null,
      regulation,
      branch,
      roles,
      roleVerified,
      isAdmin,
      productGrants: grants,
      entitlements,
      dbError,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database verification failed";
    return {
      configured: true,
      userId: user.id,
      email: user.email || "",
      profile: null,
      schoolProfile: null,
      regulation: null,
      branch: null,
      roles: [],
      roleVerified: false,
      isAdmin: false,
      productGrants: [],
      entitlements: resolveEffectiveEntitlements([]),
      dbError: message,
    };
  }
});

export async function requireAuthenticatedSession(): Promise<CurrentSessionContext> {
  if (!isSupabaseConfigured()) {
    redirect("/setup");
  }
  const ctx = await getCurrentSessionContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.profile?.account_status === "suspended") {
    redirect("/suspended");
  }
  return ctx;
}

export async function requireAdminSession(): Promise<CurrentSessionContext> {
  const ctx = await requireAuthenticatedSession();
  const decision = resolveAdminSessionGuard({
    roleVerified: ctx.roleVerified,
    isAdmin: ctx.isAdmin,
  });
  if (!decision.allowed) {
    redirect(decision.redirectTo);
  }
  return ctx;
}
