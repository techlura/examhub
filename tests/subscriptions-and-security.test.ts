import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canAccessExamTier,
  canStudentAccessExamination,
  computeSubscriptionExpiry,
  isGrantActive,
  resolveEffectiveEntitlements,
  type PlanEntitlement,
} from "../src/lib/subscriptions/access";
import { checkRateLimit, resetRateLimiterForTests } from "../src/lib/security/rate-limit";
import { getSupabaseConfigIssue, isSupabaseConfigured } from "../src/lib/env";

describe("Subscriptions, Security & RLS Policy Verification", () => {
  it("enforces free, premium, and placement_pack access and expiry", () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const past = new Date(Date.now() - 86_400_000).toISOString();

    assert.equal(canAccessExamTier("free", []), true);
    assert.equal(canAccessExamTier("premium", []), false);
    assert.equal(
      canAccessExamTier("premium", [
        { productCode: "EXAMHUB_PRO", isActive: true, expiresAt: past },
      ]),
      false
    );

    assert.equal(
      canAccessExamTier("placement_pack", [
        { productCode: "PLACEMENT_PACK", isActive: true, expiresAt: future },
      ]),
      true
    );

    assert.equal(
      isGrantActive({ productCode: "EXAMHUB_PRO", isActive: false, expiresAt: future }),
      false
    );

    const expiry = computeSubscriptionExpiry(30, new Date("2026-01-01T00:00:00.000Z"));
    assert.equal(expiry, "2026-01-31T00:00:00.000Z");
    assert.equal(computeSubscriptionExpiry(null), null);
  });

  it("rate-limits sensitive endpoints within a sliding window", () => {
    resetRateLimiterForTests();
    const t0 = 1_000_000;
    assert.equal(checkRateLimit("user:1", 2, 10_000, t0).allowed, true);
    assert.equal(checkRateLimit("user:1", 2, 10_000, t0 + 100).allowed, true);
    const blocked = checkRateLimit("user:1", 2, 10_000, t0 + 200);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
    assert.equal(checkRateLimit("user:1", 2, 10_000, t0 + 11_000).allowed, true);
  });

  it("verifies all examhub tables enable RLS and preserve existing TECHLURA tables", () => {
    const schemaSql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/202612210001_examhub_core_schema.sql"),
      "utf8"
    );
    const rlsSql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/202612210002_examhub_rls_and_storage.sql"),
      "utf8"
    );

    assert.equal(/\bDROP\s+TABLE\b/i.test(schemaSql), false);
    assert.equal(/\bTRUNCATE\b/i.test(schemaSql), false);

    const createdTables = Array.from(
      schemaSql.matchAll(/CREATE TABLE IF NOT EXISTS public\.(examhub_[a-z0-9_]+)/gi)
    ).map((m) => m[1]);

    assert.ok(createdTables.length >= 20);
    for (const tbl of createdTables) {
      assert.ok(
        rlsSql.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY;`),
        `Missing RLS on ${tbl}`
      );
    }

    assert.ok(rlsSql.includes(`CREATE POLICY "examhub_question_options_admin_only"`));
    assert.ok(rlsSql.includes(`CREATE POLICY "examhub_questions_admin_only"`));
    assert.ok(rlsSql.includes(`auth.uid() = user_id AND role = 'student'`));
    assert.ok(rlsSql.includes(`examhub_guard_profile_status`));
    assert.ok(rlsSql.includes(`'examhub-payment-proofs'`));
    assert.ok(rlsSql.includes(`FALSE`));
  });

  it("detects placeholder Supabase URLs and quoted env values cleanly", () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    try {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_12345678901234567890";
      assert.equal(isSupabaseConfigured(), false);
      assert.match(getSupabaseConfigIssue() || "", /placeholder/i);

      process.env.NEXT_PUBLIC_SUPABASE_URL = '"https://abcxyzcompany.supabase.co"';
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = '"sb_publishable_12345678901234567890"';
      assert.equal(isSupabaseConfigured(), true);
      assert.equal(getSupabaseConfigIssue(), null);
    } finally {
      process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = prevKey;
    }
  });

  it("enforces branch isolation for Free Plan and keeps Placement Pack separate from semester bank", () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const past = new Date(Date.now() - 86_400_000).toISOString();
    const cseBranch = "branch-cse";
    const itBranch = "branch-it";

    // Free CSE student can start CSE free sample, CANNOT start IT free sample or paid branch test
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "free", branchId: cseBranch, isFreeBranchSample: true },
        studentBranchId: cseBranch,
        grants: [],
      }).allowed,
      true
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "free", branchId: itBranch, isFreeBranchSample: true },
        studentBranchId: cseBranch,
        grants: [],
      }).allowed,
      false
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", branchId: cseBranch, testCategory: "subject_wise" },
        studentBranchId: cseBranch,
        grants: [],
      }).allowed,
      false
    );

    // Placement Pack unlocks placement_pack tests, MUST NOT unlock CSE semester/subject bank
    const placementGrants = [{ productCode: "PLACEMENT_PACK", isActive: true, expiresAt: future }];
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "placement_pack", branchId: null, testCategory: "placement_prep" },
        studentBranchId: cseBranch,
        grants: placementGrants,
      }).allowed,
      true
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", branchId: cseBranch, testCategory: "semester_model" },
        studentBranchId: cseBranch,
        grants: placementGrants,
      }).allowed,
      false
    );

    // Expired Pro subscription loses paid access while keeping free sample access
    const expiredPro = [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: past }];
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", branchId: cseBranch, testCategory: "unit_wise" },
        studentBranchId: cseBranch,
        grants: expiredPro,
      }).allowed,
      false
    );
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "free", branchId: cseBranch, isFreeBranchSample: true },
        studentBranchId: cseBranch,
        grants: expiredPro,
      }).allowed,
      true
    );
  });

  it("verifies Anna University migrations have RLS, split free-test seeds, 160 unique MCQs, 640 options, and 5 paid exams", () => {
    const schema0005 = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/202612210005_anna_university_schema.sql"),
      "utf8"
    );
    const splitFiles = [
      "202612210007a_cse_free_tests.sql",
      "202612210007b_it_free_tests.sql",
      "202612210007c_aids_free_tests.sql",
      "202612210007d_aiml_free_tests.sql",
      "202612210007e_paid_branch_examinations.sql",
    ];

    assert.equal(
      fs.existsSync(path.join(process.cwd(), "supabase/migrations/202612210007_anna_university_free_tests_seed.sql")),
      false
    );

    for (const tbl of [
      "examhub_regulations",
      "examhub_branches",
      "examhub_semesters",
      "examhub_units",
      "examhub_topics",
      "examhub_syllabus_documents",
      "examhub_question_bookmarks",
      "examhub_plan_entitlements",
    ]) {
      assert.ok(schema0005.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY;`));
    }

    const freeContents = splitFiles.slice(0, 4).map((name) =>
      fs.readFileSync(path.join(process.cwd(), "supabase/migrations", name), "utf8")
    );
    const paidContent = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations", splitFiles[4]),
      "utf8"
    );

    for (const content of freeContents) {
      const freeExamCount = (content.match(/'free_sample'/g) || []).length;
      const questionCount = (content.match(/INSERT INTO public\.examhub_questions /g) || []).length;
      const optionRowCount = (content.match(/q_id, '[A-D]',/g) || []).length;
      assert.equal(freeExamCount, 4);
      assert.equal(questionCount, 40);
      assert.equal(optionRowCount, 160);
    }

    const allSeedContent = [...freeContents, paidContent].join("\n");
    const qHashes = Array.from(allSeedContent.matchAll(/VALUES \(q_id,.*?'([0-9a-f]{64})'/g)).map(
      (m) => m[1]
    );
    const totalOptions = (allSeedContent.match(/q_id, '[A-D]',/g) || []).length;
    const paidExamCount = (paidContent.match(/INSERT INTO public\.examhub_examinations /g) || []).length;
    const paidQuestionLinks = (paidContent.match(/INSERT INTO public\.examhub_examination_questions /g) || []).length;

    assert.equal(qHashes.length, 160);
    assert.equal(new Set(qHashes).size, 160);
    assert.equal(totalOptions, 640);
    assert.equal(paidExamCount, 5);
    assert.equal(paidQuestionLinks, 50);
  });

  it("isolates Monthly, Quarterly, Annual, and Placement plans and blocks un-onboarded or cross-regulation access", () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const dbEnts: PlanEntitlement[] = [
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

    const proGrants = [{ productCode: "EXAMHUB_PRO", isActive: true, expiresAt: future }];
    const monthlyEff = resolveEffectiveEntitlements(proGrants, dbEnts, Date.now(), ["MONTHLY_PLAN"]);
    assert.equal(monthlyEff.canAccessBranchBank, true);
    assert.equal(monthlyEff.canAccessArrearPrep, false);
    assert.equal(monthlyEff.canAccessGrandMocks, false);
    assert.equal(monthlyEff.canAccessPlacementPack, false);

    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", branchId: "cse", testCategory: "arrear_prep" },
        studentBranchId: "cse",
        grants: proGrants,
        entitlements: monthlyEff,
      }).allowed,
      false
    );

    const quarterlyEff = resolveEffectiveEntitlements(proGrants, dbEnts, Date.now(), ["QUARTERLY_PLAN"]);
    assert.equal(quarterlyEff.canAccessArrearPrep, true);
    assert.equal(quarterlyEff.canAccessGrandMocks, true);
    assert.equal(quarterlyEff.canAccessPlacementPack, false);

    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "premium", branchId: "cse", testCategory: "arrear_prep" },
        studentBranchId: "cse",
        grants: proGrants,
        entitlements: quarterlyEff,
      }).allowed,
      true
    );

    // Un-onboarded student without branchId cannot access branch-scoped free test
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "free", branchId: "cse", isFreeBranchSample: true },
        studentBranchId: null,
        grants: [],
      }).allowed,
      false
    );

    // Regulation mismatch blocks access
    assert.equal(
      canStudentAccessExamination({
        exam: { accessTier: "free", branchId: "cse", regulationId: "reg-2025", isFreeBranchSample: true },
        studentBranchId: "cse",
        studentRegulationId: "reg-2021",
        grants: [],
      }).allowed,
      false
    );
  });

  it("verifies all /api/admin routes check isAdmin and no client file references service-role key", () => {
    const adminApiDir = path.join(process.cwd(), "src/app/api/admin");
    const routeFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name === "route.ts") routeFiles.push(full);
      }
    };
    walk(adminApiDir);
    assert.ok(routeFiles.length >= 10);
    for (const file of routeFiles) {
      const content = fs.readFileSync(file, "utf8");
      assert.ok(content.includes("session.isAdmin"), `Missing isAdmin guard in ${file}`);
    }

    const coveragePage = fs.readFileSync(
      path.join(process.cwd(), "src/app/admin/coverage/page.tsx"),
      "utf8"
    );
    assert.ok(coveragePage.includes("requireAdminSession"));

    const srcRoot = path.join(process.cwd(), "src");
    const checkClientFiles = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) checkClientFiles(full);
        else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
          const content = fs.readFileSync(full, "utf8");
          if (content.startsWith('"use client"') || content.startsWith("'use client'")) {
            assert.equal(
              content.includes("SUPABASE_SECRET_KEY") ||
                content.includes("SUPABASE_SERVICE_ROLE_KEY") ||
                content.includes("createAdminSupabaseClient") ||
                content.includes("getSupabaseSecretKey") ||
                content.includes("process.env.GEMINI_API_KEY") ||
                content.includes("process.env.OPENAI_API_KEY") ||
                content.includes("getServerAiProviderConfig"),
              false,
              `Client component ${full} must never reference server secret or AI credential helpers`
            );
          }
        }
      }
    };
    checkClientFiles(srcRoot);
  });
});
