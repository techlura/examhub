export type AdminGuardDecision =
  | { allowed: true }
  | { allowed: false; redirectTo: "/dashboard" | "/admin-unavailable" };

/**
 * Pure authorization guard for admin routes:
 * - Never grants admin access when role verification failed (DB outage/error).
 * - Always sends positively verified non-admin students to /dashboard, even if a
 *   secondary query (like profile) failed.
 * - Sends unverified callers to a neutral, unprivileged /admin-unavailable screen
 *   so students never see admin UI or internal DB/migration errors.
 */
export function resolveAdminSessionGuard(params: {
  roleVerified: boolean;
  isAdmin: boolean;
}): AdminGuardDecision {
  if (!params.roleVerified) {
    return { allowed: false, redirectTo: "/admin-unavailable" };
  }
  if (!params.isAdmin) {
    return { allowed: false, redirectTo: "/dashboard" };
  }
  return { allowed: true };
}
