import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  expireElapsedSubscriptions,
  isMissingRpcError,
  syncStudentLifecycleNotifications,
} from "../src/lib/subscriptions/lifecycle";

function createQueryStub(response: { data: unknown; error?: unknown }) {
  const builder: Record<string, unknown> = {
    select: () => builder,
    update: () => builder,
    insert: () => builder,
    eq: () => builder,
    not: () => builder,
    lte: () => builder,
    limit: () => builder,
    then: (onFulfilled: (value: { data: unknown; error: unknown }) => unknown) =>
      Promise.resolve({ data: response.data, error: response.error ?? null }).then(onFulfilled),
  };
  return builder;
}

describe("Subscription Expiry RPC Hardening & Fail-Closed Behavior", () => {
  it("1. Uses RPC result directly and performs zero fallback queries when RPC succeeds", async () => {
    let fromCalls = 0;
    const mockAdmin = {
      rpc: async (fnName: string) => {
        assert.equal(fnName, "examhub_expire_elapsed_subscriptions");
        return {
          data: { expiredSubscriptions: 3, deactivatedProductAccess: 2 },
          error: null,
        };
      },
      from: () => {
        fromCalls += 1;
        throw new Error("Fallback .from() must not run when RPC succeeds");
      },
    } as unknown as SupabaseClient;

    const result = await expireElapsedSubscriptions(mockAdmin);
    assert.deepEqual(result, {
      expiredSubscriptions: 3,
      deactivatedProductAccess: 2,
    });
    assert.equal(fromCalls, 0);
  });

  it("2. Executes fallback expiry logic ONLY when RPC genuinely does not exist (42883, PGRST202, or missing-function message)", async () => {
    for (const missingErr of [
      { code: "42883", message: "function public.examhub_expire_elapsed_subscriptions() does not exist" },
      { code: "PGRST202", message: "Could not find the function public.examhub_expire_elapsed_subscriptions without parameters in the schema cache" },
      { code: null, message: "Could not find the function examhub_expire_elapsed_subscriptions" },
    ]) {
      assert.equal(isMissingRpcError(missingErr), true);

      let selectStep = 0;
      const updates: string[] = [];
      const inserts: string[] = [];
      const mockAdmin = {
        rpc: async () => ({ data: null, error: missingErr }),
        from: (table: string) => {
          if (table === "examhub_subscriptions") {
            return {
              select: () => {
                selectStep += 1;
                if (selectStep === 1) {
                  return createQueryStub({
                    data: [
                      {
                        id: "sub-1",
                        user_id: "user-1",
                        product_id: "prod-pro",
                        expires_at: "2026-12-01T00:00:00Z",
                        examhub_plans: { name: "Monthly Plan" },
                      },
                    ],
                  });
                }
                return createQueryStub({ data: [] });
              },
              update: () => {
                updates.push("examhub_subscriptions");
                return createQueryStub({ data: [{ id: "sub-1" }] });
              },
            };
          }
          if (table === "examhub_product_access") {
            return {
              update: () => {
                updates.push("examhub_product_access");
                return createQueryStub({ data: null });
              },
            };
          }
          if (table === "examhub_notifications") {
            return {
              select: () => createQueryStub({ data: [] }),
              insert: () => {
                inserts.push("examhub_notifications");
                return createQueryStub({ data: null });
              },
            };
          }
          throw new Error(`Unexpected table: ${table}`);
        },
      } as unknown as SupabaseClient;

      const out = await expireElapsedSubscriptions(mockAdmin, new Date("2026-12-22T00:00:00Z"));
      assert.deepEqual(out, {
        expiredSubscriptions: 1,
        deactivatedProductAccess: 1,
      });
      assert.deepEqual(updates, ["examhub_subscriptions", "examhub_product_access"]);
      assert.deepEqual(inserts, ["examhub_notifications"]);
    }
  });

  it("3. Fails closed without fallback updates on permission denied (42501)", async () => {
    const permErr = {
      code: "42501",
      message: "permission denied for function examhub_expire_elapsed_subscriptions",
    };
    assert.equal(isMissingRpcError(permErr), false);

    let fromCalls = 0;
    const mockAdmin = {
      rpc: async () => ({ data: null, error: permErr }),
      from: () => {
        fromCalls += 1;
        throw new Error("Fallback must NEVER execute on permission denied");
      },
    } as unknown as SupabaseClient;

    await assert.rejects(() => expireElapsedSubscriptions(mockAdmin), /permission denied/);
    assert.equal(fromCalls, 0);
  });

  it("4. Fails closed without fallback updates on database or network outage", async () => {
    let fromCalls = 0;
    const rejectingAdmin = {
      rpc: async () => {
        throw new TypeError("fetch failed");
      },
      from: () => {
        fromCalls += 1;
        throw new Error("Fallback must NEVER execute on network failure");
      },
    } as unknown as SupabaseClient;

    await assert.rejects(() => expireElapsedSubscriptions(rejectingAdmin), /fetch failed/);
    assert.equal(fromCalls, 0);

    const outageErr = { code: "08006", message: "connection failure" };
    assert.equal(isMissingRpcError(outageErr), false);
    const outageAdmin = {
      rpc: async () => ({ data: null, error: outageErr }),
      from: () => {
        fromCalls += 1;
        throw new Error("Fallback must NEVER execute on outage");
      },
    } as unknown as SupabaseClient;

    await assert.rejects(() => expireElapsedSubscriptions(outageAdmin), /connection failure/);
    assert.equal(fromCalls, 0);
  });

  it("5. Fails closed without fallback updates on unexpected RPC errors, relation errors (42P01), or empty responses", async () => {
    let fromCalls = 0;
    for (const unexpectedErr of [
      { code: "XX000", message: "internal database error" },
      { code: "42P01", message: 'relation "public.examhub_subscriptions" does not exist' },
      { code: "PGRST301", message: "JWT expired" },
    ]) {
      assert.equal(isMissingRpcError(unexpectedErr), false);
      const mockAdmin = {
        rpc: async () => ({ data: null, error: unexpectedErr }),
        from: () => {
          fromCalls += 1;
          throw new Error("Fallback must NEVER execute on unexpected RPC errors");
        },
      } as unknown as SupabaseClient;

      await assert.rejects(
        () => expireElapsedSubscriptions(mockAdmin),
        new RegExp(unexpectedErr.message.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      );
    }

    const emptyDataAdmin = {
      rpc: async () => ({ data: null, error: null }),
      from: () => {
        fromCalls += 1;
        throw new Error("Fallback must NEVER execute on empty RPC payload");
      },
    } as unknown as SupabaseClient;

    await assert.rejects(
      () => expireElapsedSubscriptions(emptyDataAdmin),
      /unexpected empty response/
    );
    assert.equal(fromCalls, 0);

    // syncStudentLifecycleNotifications logs and degrades gracefully without fallback writes when RPC fails closed
    await syncStudentLifecycleNotifications(emptyDataAdmin, "user-1");
    assert.equal(fromCalls, 0);
  });

  it("6. Remains strictly compatible with Migration 0012 subscription expiry RPC contract", () => {
    const mig12 = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202612210012_phase1_critical_security_fixes.sql"
      ),
      "utf8"
    );
    assert.ok(mig12.includes("CREATE OR REPLACE FUNCTION public.examhub_expire_elapsed_subscriptions()"));
    assert.ok(mig12.includes("'expiredSubscriptions', v_expired_subs"));
    assert.ok(mig12.includes("'deactivatedProductAccess', v_expired_access"));
    assert.ok(
      mig12.includes(
        "REVOKE ALL ON FUNCTION public.examhub_expire_elapsed_subscriptions() FROM PUBLIC, anon, authenticated;"
      )
    );
    assert.ok(
      mig12.includes(
        "GRANT EXECUTE ON FUNCTION public.examhub_expire_elapsed_subscriptions() TO service_role;"
      )
    );
  });
});
