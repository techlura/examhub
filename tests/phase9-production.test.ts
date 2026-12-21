import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { redactSensitiveString, sanitizeLogContext } from "../src/lib/logging/logger";
import { getSupabaseSecretConfigIssue, isSupabaseSecretConfigured } from "../src/lib/env";
import sitemap from "../src/app/sitemap";
import robots from "../src/app/robots";

describe("Phase 9: Production Security, SEO, Legal, Cron & Env Readiness", () => {
  it("verifies .env.example contains zero real secrets, JWTs, or personal keys", () => {
    const envExample = fs.readFileSync(path.join(process.cwd(), ".env.example"), "utf8");
    assert.equal(/\beyJ[0-9A-Za-z_-]{10,}\./.test(envExample), false);
    assert.equal(/\bAIza[0-9A-Za-z_-]{15,}/.test(envExample), false);
    assert.equal(/\bsb_(?:publishable|secret)_[0-9A-Za-z_-]{10,}/.test(envExample), false);
    assert.ok(envExample.includes("SUPABASE_SECRET_KEY="));
    assert.ok(!envExample.includes("SUPABASE_SERVICE_ROLE_KEY="));
    assert.ok(envExample.includes("CRON_SECRET="));
    assert.ok(envExample.includes("NEXT_PUBLIC_APP_URL="));

    const gitignore = fs.readFileSync(path.join(process.cwd(), ".gitignore"), "utf8");
    assert.ok(gitignore.includes(".env*.local"));
  });

  it("validates SUPABASE_SECRET_KEY including sb_secret_ format & rejects sb_publishable_", () => {
    const prevSecret = process.env.SUPABASE_SECRET_KEY;
    try {
      process.env.SUPABASE_SECRET_KEY = "sb_publishable_fakekey1234567890";
      assert.equal(isSupabaseSecretConfigured(), false);
      assert.match(getSupabaseSecretConfigIssue() || "", /sb_secret_/);

      process.env.SUPABASE_SECRET_KEY = "your-supabase-secret-key";
      assert.equal(isSupabaseSecretConfigured(), false);

      process.env.SUPABASE_SECRET_KEY = "sb_secret_dummyTestKey1234567890123456";
      assert.equal(isSupabaseSecretConfigured(), true);
      assert.equal(getSupabaseSecretConfigIssue(), null);
    } finally {
      process.env.SUPABASE_SECRET_KEY = prevSecret;
    }
  });

  it("redacts API keys, JWT tokens, passwords, emails & phones in server logs", () => {
    const redacted = redactSensitiveString(
      "Failure with AIzaSyDummyKey1234567890abcdef and eyJhbGciOiJIUzI1NiJ9.payload.sig"
    );
    assert.ok(!redacted.includes("AIzaSy"));
    assert.ok(!redacted.includes("eyJhbGci"));
    assert.ok(redacted.includes("[REDACTED_GEMINI_KEY]"));
    assert.ok(redacted.includes("[REDACTED_JWT]"));

    const safeCtx = sanitizeLogContext({
      orderId: "ord-1",
      password: "MySecretPassword1",
      email: "student@example.com",
      phone: "9876543210",
      proofStoragePath: "uid/file.png",
    });
    assert.equal(safeCtx?.orderId, "ord-1");
    assert.equal(safeCtx?.password, "[REDACTED]");
    assert.equal(safeCtx?.email, "[REDACTED]");
    assert.equal(safeCtx?.phone, "[REDACTED]");
    assert.equal(safeCtx?.proofStoragePath, "[REDACTED]");
  });

  it("configures strict HTTP security headers in next.config.ts and noindex on private routes", () => {
    const nextConfig = fs.readFileSync(path.join(process.cwd(), "next.config.ts"), "utf8");
    assert.ok(nextConfig.includes("X-Frame-Options"));
    assert.ok(nextConfig.includes("X-Content-Type-Options"));
    assert.ok(nextConfig.includes("Referrer-Policy"));
    assert.ok(nextConfig.includes("Strict-Transport-Security"));
    assert.ok(nextConfig.includes("Permissions-Policy"));

    const middleware = fs.readFileSync(
      path.join(process.cwd(), "src/lib/supabase/middleware.ts"),
      "utf8"
    );
    assert.ok(middleware.includes("X-Robots-Tag"));
    assert.ok(middleware.includes("noindex, nofollow"));
  });

  it("generates SEO sitemap with only public pages and disallows private pages in robots.txt", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    assert.ok(urls.some((u) => u.endsWith("/")));
    assert.ok(urls.some((u) => u.endsWith("/privacy")));
    assert.ok(urls.some((u) => u.endsWith("/terms")));
    assert.ok(urls.some((u) => u.endsWith("/refund-policy")));
    assert.ok(urls.some((u) => u.endsWith("/contact")));
    assert.ok(!urls.some((u) => u.includes("/admin") || u.includes("/dashboard")));

    const rob = robots();
    const rules = Array.isArray(rob.rules) ? rob.rules[0] : rob.rules;
    const disallow = Array.isArray(rules?.disallow) ? rules.disallow : [];
    assert.ok(disallow.includes("/admin"));
    assert.ok(disallow.includes("/dashboard"));
    assert.ok(disallow.includes("/api/"));
    assert.ok(disallow.includes("/billing"));
    assert.ok(disallow.includes("/subscription"));
  });

  it("verifies legal pages, health check, and fail-closed Vercel cron configuration", () => {
    for (const rel of [
      "src/app/privacy/page.tsx",
      "src/app/terms/page.tsx",
      "src/app/refund-policy/page.tsx",
      "src/app/contact/page.tsx",
      "src/app/api/health/route.ts",
      "src/app/api/cron/subscriptions/route.ts",
      "vercel.json",
    ]) {
      assert.ok(fs.existsSync(path.join(process.cwd(), rel)), `Missing ${rel}`);
    }

    const vercelJson = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "vercel.json"), "utf8")
    ) as { crons?: Array<{ path: string; schedule: string }> };
    assert.equal(vercelJson.crons?.[0]?.path, "/api/cron/subscriptions");

    const cronRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/cron/subscriptions/route.ts"),
      "utf8"
    );
    assert.ok(cronRoute.includes("CRON_SECRET"));
    assert.ok(cronRoute.includes("!session || !session.isAdmin"));

    const healthRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/health/route.ts"),
      "utf8"
    );
    assert.ok(!healthRoute.includes("SUPABASE_SECRET_KEY"));
    assert.ok(!healthRoute.includes("SUPABASE_SERVICE_ROLE_KEY"));
    assert.ok(!healthRoute.includes("GEMINI_API_KEY"));
  });
});
