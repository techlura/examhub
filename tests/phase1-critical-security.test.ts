import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveAdminSessionGuard } from "../src/lib/auth/admin-guard";

describe("Phase 1 Critical Security Fixes (C1 & C2)", () => {
  it("blocks admin access when role verification fails due to database error or timeout", () => {
    assert.deepEqual(
      resolveAdminSessionGuard({ roleVerified: false, isAdmin: false }),
      { allowed: false, redirectTo: "/admin-unavailable" }
    );

    // Even if isAdmin were somehow stale/true, unverified role must fail closed
    assert.deepEqual(
      resolveAdminSessionGuard({ roleVerified: false, isAdmin: true }),
      { allowed: false, redirectTo: "/admin-unavailable" }
    );
  });

  it("blocks ordinary verified students from accessing admin pages even on secondary dbError", () => {
    assert.deepEqual(
      resolveAdminSessionGuard({ roleVerified: true, isAdmin: false }),
      { allowed: false, redirectTo: "/dashboard" }
    );
  });

  it("allows genuinely verified admins to access admin pages", () => {
    assert.deepEqual(
      resolveAdminSessionGuard({ roleVerified: true, isAdmin: true }),
      { allowed: true }
    );
  });

  it("enforces safe C2 admin session guard and prevents DB/migration leakage to students", () => {
    const sessionSrc = fs.readFileSync(
      path.join(process.cwd(), "src/lib/auth/session.ts"),
      "utf8"
    );
    assert.ok(sessionSrc.includes("resolveAdminSessionGuard"));
    assert.ok(sessionSrc.includes("roleVerified"));
    assert.equal(
      /export async function requireAdminSession[\s\S]*?if\s*\(ctx\.dbError\)\s*\{\s*return ctx;\s*\}/.test(
        sessionSrc
      ),
      false,
      "requireAdminSession must never bypass role checks when ctx.dbError is present"
    );

    const adminPageSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/admin/page.tsx"),
      "utf8"
    );
    assert.ok(adminPageSrc.includes("!session.roleVerified || !session.isAdmin"));

    const unavailableSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/admin-unavailable/page.tsx"),
      "utf8"
    );
    assert.equal(unavailableSrc.includes("DashboardShell"), false);
    assert.equal(unavailableSrc.includes("AdminDbErrorCard"), false);
    assert.equal(unavailableSrc.includes("examhub_user_roles"), false);
    assert.equal(unavailableSrc.includes("20261221"), false);
    assert.ok(unavailableSrc.includes("Service Temporarily Unavailable"));

    const studentDashSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/dashboard/page.tsx"),
      "utf8"
    );
    assert.ok(studentDashSrc.includes("session.roleVerified && session.isAdmin"));

    const postLoginSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/auth/post-login/route.ts"),
      "utf8"
    );
    assert.ok(postLoginSrc.includes("session.roleVerified && session.isAdmin"));
  });

  it("secures payment verification & expiry RPCs and restricts direct client order/payment inserts in migration 0012", () => {
    const mig = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202612210012_phase1_critical_security_fixes.sql"
      ),
      "utf8"
    );

    // Non-destructive guarantees
    assert.equal(/\bDROP\s+TABLE\b/i.test(mig), false);
    assert.equal(/\bTRUNCATE\b/i.test(mig), false);
    assert.equal(/\bDELETE\s+FROM\b/i.test(mig), false);

    // RPC privilege lock-down
    assert.ok(
      mig.includes(
        "REVOKE ALL ON FUNCTION public.examhub_expire_elapsed_subscriptions() FROM PUBLIC, anon, authenticated;"
      )
    );
    assert.ok(
      mig.includes(
        "GRANT EXECUTE ON FUNCTION public.examhub_expire_elapsed_subscriptions() TO service_role;"
      )
    );
    assert.ok(
      mig.includes(
        "REVOKE ALL ON FUNCTION public.examhub_verify_payment_atomic(UUID, UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;"
      )
    );
    assert.ok(
      mig.includes(
        "GRANT EXECUTE ON FUNCTION public.examhub_verify_payment_atomic(UUID, UUID, TEXT, TEXT, TEXT) TO service_role;"
      )
    );

    // Inside-RPC caller & admin verification (never trusts raw client p_admin_id)
    assert.ok(mig.includes("public.examhub_is_admin(v_auth_uid)"));
    assert.ok(mig.includes("public.examhub_is_admin(p_admin_id)"));
    assert.ok(mig.includes("v_effective_admin_id := v_auth_uid"));
    assert.ok(mig.includes("v_order.user_id IS DISTINCT FROM v_payment.user_id"));

    // Direct client INSERT restrictions while preserving SELECT
    assert.ok(
      mig.includes(
        "REVOKE INSERT ON TABLE public.examhub_orders, public.examhub_payments"
      ) && mig.includes("FROM PUBLIC, anon, authenticated;")
    );
    assert.ok(mig.includes('CREATE POLICY "examhub_orders_admin_insert"'));
    assert.ok(mig.includes('CREATE POLICY "examhub_payments_admin_insert"'));

    const verifyRouteSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/admin/payments/verify/route.ts"),
      "utf8"
    );
    assert.ok(verifyRouteSrc.includes("!session || !session.isAdmin || !session.roleVerified"));
    assert.ok(verifyRouteSrc.includes("isRpcMissing"));
  });
});
