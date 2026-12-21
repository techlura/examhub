import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AiProviderError,
  buildSyllabusGenerationPrompt,
  extractJsonArrayFromText,
  generateQuestionsWithAiProvider,
  sanitizeSecretFromText,
  validateGeneratedBatch,
} from "../src/lib/ai/question-generator";
import { buildContentCoverageReport } from "../src/lib/admin/coverage";
import { getServerAiProviderConfig } from "../src/lib/env";
import { questionCreateSchema } from "../src/lib/validation/schemas";

describe("Phase 5: AI Generation, Review Queue, PYQs, Bulk Publish & Coverage", () => {
  it("grounds AI generation prompts in database syllabus and refuses unconfigured keys", async () => {
    const prompt = buildSyllabusGenerationPrompt({
      context: {
        regulationCode: "R2021",
        regulationName: "Regulation 2021 – Affiliated Institutions",
        branchCode: "CSE",
        branchName: "Computer Science and Engineering",
        semesterNumber: 3,
        subjectCode: "CS3301",
        subjectName: "Data Structures",
        unitNumber: 1,
        unitTitle: "Linear Data Structures – List",
        topicsSummary: "ADT, Array and Linked implementations, Doubly Linked Lists",
        importantConcepts: "Pointers, O(1) insertion",
        importantFormulas: "Time complexity",
        topicTitle: "Circular Linked List",
        topicSubtopics: "Traversal and tail insertion",
      },
      questionType: "mcq_single",
      difficulty: "medium",
      count: 3,
    });

    assert.ok(prompt.includes("CS3301 - Data Structures"));
    assert.ok(prompt.includes("Circular Linked List"));
    assert.ok(prompt.includes("Do NOT invent unverified syllabus topics"));
    assert.ok(prompt.includes("official previous-year Anna University exam question"));

    await assert.rejects(
      () =>
        generateQuestionsWithAiProvider(
          { configured: false, provider: null, apiKey: "", model: "" },
          {
            context: {
              regulationCode: "R2021",
              regulationName: "R2021",
              branchCode: "CSE",
              branchName: "CSE",
              semesterNumber: 3,
              subjectCode: "CS3301",
              subjectName: "Data Structures",
              unitNumber: 1,
              unitTitle: "Lists",
              topicsSummary: "",
              importantConcepts: "",
              importantFormulas: "",
            },
            questionType: "mcq_single",
            difficulty: "easy",
            count: 2,
          }
        ),
      /No AI provider API key is configured/i
    );
  });

  it("validates AI-generated batches across MCQ and non-MCQ types and strips duplicates", () => {
    const existingHashes = new Set<string>(["what is the worst-case time complexity of linear search?"]);
    const mcqBatch = validateGeneratedBatch(
      [
        {
          prompt: "What is the worst-case time complexity of linear search?",
          options: [
            { optionLabel: "A", optionText: "O(1)", isCorrect: false },
            { optionLabel: "B", optionText: "O(log n)", isCorrect: false },
            { optionLabel: "C", optionText: "O(n)", isCorrect: true },
            { optionLabel: "D", optionText: "O(n^2)", isCorrect: false },
          ],
          explanation: "Scans all n elements.",
        },
        {
          prompt: "Which pointer does the tail node of a singly circular linked list store?",
          options: [
            { optionLabel: "A", optionText: "NULL", isCorrect: false },
            { optionLabel: "B", optionText: "Address of head node", isCorrect: true },
            { optionLabel: "C", optionText: "Address of middle node", isCorrect: false },
            { optionLabel: "D", optionText: "Index 0", isCorrect: false },
          ],
          explanation: "Circular linked list tail points back to head.",
        },
        {
          prompt: "What is the time complexity of doubly linked list deletion with node pointer?",
          options: [
            { optionLabel: "A", optionText: "O(1)", isCorrect: true },
            { optionLabel: "B", optionText: "O(n)", isCorrect: true },
            { optionLabel: "C", optionText: "O(log n)", isCorrect: false },
            { optionLabel: "D", optionText: "O(n^2)", isCorrect: false },
          ],
          explanation: "Two correct answers must be rejected.",
        },
      ],
      "mcq_single",
      existingHashes
    );

    assert.equal(mcqBatch.valid.length, 1);
    assert.equal(mcqBatch.errors.length, 2);

    const numericalBatch = validateGeneratedBatch(
      [
        {
          prompt: "Compute the postfix evaluation result of: 6 2 / 3 + 4 *",
          options: [],
          answerText: "24",
          explanation: "(6/2 + 3) * 4 = 6 * 4 = 24",
          solutionSteps: "Step 1: 6/2=3. Step 2: 3+3=6. Step 3: 6*4=24.",
        },
        {
          prompt: "Missing model answer for numerical problem",
          options: [],
          answerText: "",
          explanation: "No answerText provided.",
        },
      ],
      "numerical"
    );

    assert.equal(numericalBatch.valid.length, 1);
    assert.equal(numericalBatch.valid[0].answerText, "24");
    assert.equal(numericalBatch.errors.length, 1);
  });

  it("validates PYQ metadata & non-MCQ answer requirements cleanly", () => {
    const validPyq = questionCreateSchema.safeParse({
      subjectId: "11111111-1111-4111-8111-111111111111",
      unitId: "22222222-2222-4222-8222-222222222222",
      mode: "college",
      questionType: "numerical",
      difficulty: "medium",
      prompt: "Calculate the effective CPI if 40% are ALU ops (1 cycle) and 60% are memory ops (2 cycles).",
      explanation: "CPI = 0.4*1 + 0.6*2 = 1.6 cycles.",
      answerText: "1.6",
      solutionSteps: "0.4(1) + 0.6(2) = 1.6",
      sourceType: "previous_year",
      examYear: 2023,
      examSession: "Apr/May 2023",
      sourceReference: "AU QP Code 40112",
      sourceDocumentId: "33333333-3333-4333-8333-333333333333",
      verificationStatus: "verified",
      options: [],
    });
    assert.equal(validPyq.success, true);

    const missingNumericalAnswer = questionCreateSchema.safeParse({
      subjectId: "11111111-1111-4111-8111-111111111111",
      mode: "college",
      questionType: "short_answer",
      difficulty: "easy",
      prompt: "Define normalization in relational DBMS.",
      explanation: "Organizing attributes to minimize redundancy.",
      answerText: "",
      options: [],
    });
    assert.equal(missingNumericalAnswer.success, false);
  });

  it("aggregates Approved, Pending Review, Rejected, PYQ, and AI-Generated counts in Coverage Report", () => {
    const report = buildContentCoverageReport({
      regulations: [{ id: "r21", code: "R2021", name: "Regulation 2021", is_active: true }],
      branches: [{ id: "cse", code: "CSE", name: "CSE", degree: "B.E.", is_active: true }],
      subjects: [
        {
          id: "s1",
          slug: "cs3301",
          name: "Data Structures",
          subject_code: "CS3301",
          mode: "college",
          regulation_id: "r21",
          branch_id: "cse",
          semester_number: 3,
          unit_count: 5,
          syllabus_source: "AU PDF",
          verification_status: "verified",
        },
        {
          id: "s2",
          slug: "cs3492",
          name: "DBMS",
          subject_code: "CS3492",
          mode: "college",
          regulation_id: "r21",
          branch_id: "cse",
          semester_number: 4,
          unit_count: 5,
          syllabus_source: null,
          verification_status: "pending_verification",
        },
      ],
      units: [{ id: "u1", subject_id: "s1", unit_number: 1, title: "Lists" }],
      topics: [{ id: "t1", unit_id: "u1", subject_id: "s1", title: "Linked Lists" }],
      questions: [
        {
          id: "q1",
          subject_id: "s1",
          unit_id: "u1",
          topic_id: "t1",
          source_type: "previous_year",
          verification_status: "verified",
          is_published: true,
        },
        {
          id: "q2",
          subject_id: "s1",
          unit_id: "u1",
          topic_id: "t1",
          source_type: "ai_generated",
          verification_status: "approved",
          is_published: false,
        },
        {
          id: "q3",
          subject_id: "s1",
          unit_id: "u1",
          topic_id: null,
          source_type: "ai_generated",
          verification_status: "pending_review",
          is_published: false,
        },
        {
          id: "q4",
          subject_id: "s1",
          unit_id: "u1",
          topic_id: null,
          source_type: "ai_generated",
          verification_status: "rejected",
          is_published: false,
        },
      ],
    });

    assert.equal(report.summary.totalQuestions, 4);
    assert.equal(report.summary.approvedQuestions, 2);
    assert.equal(report.summary.pendingQuestions, 1);
    assert.equal(report.summary.rejectedQuestions, 1);
    assert.equal(report.summary.verifiedPyqQuestions, 1);
    assert.equal(report.summary.aiGeneratedQuestions, 3);
    assert.equal(report.summary.publishedQuestions, 1);
    assert.equal(report.summary.subjectsWithZeroQuestions, 1);
    assert.equal(report.subjects[0].approvedQuestions, 2);
    assert.equal(report.subjects[0].rejectedQuestions, 1);
    assert.equal(report.subjects[0].verifiedPyqQuestions, 1);
  });

  it("verifies Phase 5 admin security guards, non-destructive migration, and server-only AI keys", () => {
    const mig0008 = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/202612210008_phase5_ai_pyq_and_review.sql"),
      "utf8"
    );
    assert.equal(/\bDROP\s+TABLE\b/i.test(mig0008), false);
    assert.equal(/\bTRUNCATE\b/i.test(mig0008), false);

    for (const adminPage of [
      "src/app/admin/question-generator/page.tsx",
      "src/app/admin/question-review/page.tsx",
      "src/app/admin/coverage/page.tsx",
    ]) {
      const content = fs.readFileSync(path.join(process.cwd(), adminPage), "utf8");
      assert.ok(content.includes("requireAdminSession"), `Missing admin check in ${adminPage}`);
    }

    const aiRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/admin/ai/generate/route.ts"),
      "utf8"
    );
    assert.ok(aiRoute.includes(`source_type: "ai_generated"`));
    assert.ok(aiRoute.includes(`verification_status: "pending_review"`));
    assert.ok(aiRoute.includes(`is_published: false`));

    const publishRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/admin/questions/publish/route.ts"),
      "utf8"
    );
    assert.ok(publishRoute.includes(`"approved"`));
    assert.ok(publishRoute.includes(`"verified"`));
    assert.ok(publishRoute.includes(`skippedAlreadyPublished`));

    const practiceGen = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/practice/generate/route.ts"),
      "utf8"
    );
    assert.ok(practiceGen.includes(`["verified", "approved"]`));

    // Verify AI provider env detection keeps keys server-only
    const prevGemini = process.env.GEMINI_API_KEY;
    const prevOpenAi = process.env.OPENAI_API_KEY;
    try {
      delete process.env.GEMINI_API_KEY;
      delete process.env.OPENAI_API_KEY;
      assert.equal(getServerAiProviderConfig().configured, false);
    } finally {
      if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
      if (prevOpenAi !== undefined) process.env.OPENAI_API_KEY = prevOpenAi;
    }
  });

  it("handles invalid API keys, rate limits, invalid JSON, empty outputs, SHA-256 duplicates, and key redaction cleanly", async () => {
    // 1. Secret redaction
    const leaked = "Error calling endpoint with AIzaSyDummySecretValue12345 in trace";
    assert.equal(
      sanitizeSecretFromText(leaked, "AIzaSyDummySecretValue12345"),
      "Error calling endpoint with [REDACTED] in trace"
    );

    // 2. Malformed & empty provider JSON parsing
    assert.throws(
      () => extractJsonArrayFromText("   "),
      (err: unknown) => err instanceof AiProviderError && err.code === "empty_response"
    );
    assert.throws(
      () => extractJsonArrayFromText("not valid json"),
      (err: unknown) => err instanceof AiProviderError && err.code === "invalid_response"
    );
    assert.throws(
      () => extractJsonArrayFromText('{"unexpected": true}'),
      (err: unknown) => err instanceof AiProviderError && err.code === "invalid_response"
    );

    // 3. SHA-256 duplicate detection against DB hash format
    const prompt = "What is the worst-case time complexity of quicksort?";
    const shaHash = crypto.createHash("sha256").update(prompt.toLowerCase()).digest("hex");
    const dupCheck = validateGeneratedBatch(
      [
        {
          prompt,
          options: [
            { optionLabel: "A", optionText: "O(n)", isCorrect: false },
            { optionLabel: "B", optionText: "O(n log n)", isCorrect: false },
            { optionLabel: "C", optionText: "O(n^2)", isCorrect: true },
            { optionLabel: "D", optionText: "O(log n)", isCorrect: false },
          ],
          explanation: "Already balanced partition fails on sorted input.",
        },
      ],
      "mcq_single",
      new Set([shaHash])
    );
    assert.equal(dupCheck.valid.length, 0);
    assert.equal(dupCheck.errors.length, 1);

    // 4. Mocked HTTP 401 (invalid key) & HTTP 429 (rate limit) without hitting network
    const origFetch = globalThis.fetch;
    const dummyConfig = {
      configured: true,
      provider: "gemini" as const,
      apiKey: "AIzaFakeSecretKeyForUnitTest999",
      model: "gemini-2.5-flash",
    };
    const dummyInput = {
      context: {
        regulationCode: "R2021",
        regulationName: "R2021",
        branchCode: "CSE",
        branchName: "CSE",
        semesterNumber: 3,
        subjectCode: "CS3301",
        subjectName: "Data Structures",
        unitNumber: 1,
        unitTitle: "Lists",
        topicsSummary: "Linked Lists",
        importantConcepts: "",
        importantFormulas: "",
      },
      questionType: "mcq_single" as const,
      difficulty: "easy" as const,
      count: 1,
    };

    try {
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ error: { message: "API_KEY_INVALID AIzaFakeSecretKeyForUnitTest999" } }), {
          status: 401,
        })) as typeof fetch;

      await assert.rejects(
        () => generateQuestionsWithAiProvider(dummyConfig, dummyInput),
        (err: unknown) =>
          err instanceof AiProviderError &&
          err.code === "invalid_key" &&
          err.statusCode === 401 &&
          !err.message.includes("AIzaFakeSecretKeyForUnitTest999")
      );

      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ error: { status: "RESOURCE_EXHAUSTED" } }), {
          status: 429,
        })) as typeof fetch;

      await assert.rejects(
        () => generateQuestionsWithAiProvider(dummyConfig, dummyInput),
        (err: unknown) =>
          err instanceof AiProviderError && err.code === "rate_limit" && err.statusCode === 429
      );
    } finally {
      globalThis.fetch = origFetch;
    }

    // 5. Gemini API key must use x-goog-api-key header, never ?key= query param
    const generatorSrc = fs.readFileSync(
      path.join(process.cwd(), "src/lib/ai/question-generator.ts"),
      "utf8"
    );
    assert.ok(generatorSrc.includes(`"x-goog-api-key": apiKey`));
    assert.equal(generatorSrc.includes("?key="), false);

    // 6. /api/admin/ai/test checks session.isAdmin
    const aiTestRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/admin/ai/test/route.ts"),
      "utf8"
    );
    assert.ok(aiTestRoute.includes("session.isAdmin"));
  });
});
