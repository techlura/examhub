import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { getServerAiProviderConfig } from "@/lib/env";
import {
  AI_QUESTION_TYPES,
  AiProviderError,
  generateQuestionsWithAiProvider,
} from "@/lib/ai/question-generator";
import { normalizePromptForHash } from "@/lib/csv/questions";
import { checkRateLimit } from "@/lib/security/rate-limit";

const aiGenerateRequestSchema = z.object({
  regulationId: z.string().uuid("Select a valid regulation"),
  branchId: z.string().uuid("Select a valid branch"),
  semesterNumber: z.coerce.number().int().min(1).max(8),
  subjectId: z.string().uuid("Select a valid subject"),
  unitId: z.string().uuid("Select a valid unit"),
  topicId: z.string().uuid().optional().nullable(),
  questionType: z.enum(AI_QUESTION_TYPES),
  difficulty: z.enum(["easy", "medium", "hard"]),
  count: z.coerce.number().int().min(1).max(20).default(5),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const rl = checkRateLimit(`ai-gen:${session.userId}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const aiConfig = getServerAiProviderConfig();
  if (!aiConfig.configured) {
    return NextResponse.json(
      {
        error:
          "AI provider is not configured. Add GEMINI_API_KEY or OPENAI_API_KEY to .env.local (server-only) and restart the server.",
        requiresConfiguration: true,
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = aiGenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid generation parameters" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Database service unavailable" }, { status: 503 });
  }

  const d = parsed.data;

  // Validate Regulation -> Branch -> Subject -> Unit -> Topic relationship
  const [regRes, brRes, subjRes, unitRes, topicRes, hashRes] = await Promise.all([
    admin.from("examhub_regulations").select("id, code, name").eq("id", d.regulationId).maybeSingle(),
    admin.from("examhub_branches").select("id, code, name").eq("id", d.branchId).maybeSingle(),
    admin
      .from("examhub_subjects")
      .select("id, subject_code, name, regulation_id, branch_id, semester_number, college_domain")
      .eq("id", d.subjectId)
      .maybeSingle(),
    admin
      .from("examhub_units")
      .select("id, subject_id, unit_number, title, topics_summary, important_concepts, important_formulas")
      .eq("id", d.unitId)
      .maybeSingle(),
    d.topicId
      ? admin
          .from("examhub_topics")
          .select("id, unit_id, subject_id, title, subtopics")
          .eq("id", d.topicId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    admin.from("examhub_questions").select("question_hash").not("question_hash", "is", null),
  ]);

  if (!regRes.data || !brRes.data || !subjRes.data || !unitRes.data) {
    return NextResponse.json(
      { error: "Selected regulation, branch, subject, or unit does not exist." },
      { status: 404 }
    );
  }

  if (
    subjRes.data.regulation_id !== d.regulationId ||
    subjRes.data.branch_id !== d.branchId ||
    (subjRes.data.semester_number && subjRes.data.semester_number !== d.semesterNumber)
  ) {
    return NextResponse.json(
      { error: "Subject does not belong to the selected regulation, branch, and semester." },
      { status: 400 }
    );
  }

  if (unitRes.data.subject_id !== d.subjectId) {
    return NextResponse.json(
      { error: "Selected unit does not belong to the selected subject." },
      { status: 400 }
    );
  }

  if (d.topicId && (!topicRes.data || topicRes.data.unit_id !== d.unitId)) {
    return NextResponse.json(
      { error: "Selected topic does not belong to the selected unit." },
      { status: 400 }
    );
  }

  const existingHashes = new Set<string>(
    (hashRes.data ?? []).map((r) => String(r.question_hash || "")).filter(Boolean)
  );
  // Also compute normalized existing prompts if needed; hashRes matches sha256
  // Map prompt hash -> we compare sha256 after generation too!
  let generated: Awaited<ReturnType<typeof generateQuestionsWithAiProvider>>;
  try {
    generated = await generateQuestionsWithAiProvider(
      aiConfig,
      {
        context: {
          regulationCode: regRes.data.code,
          regulationName: regRes.data.name,
          branchCode: brRes.data.code,
          branchName: brRes.data.name,
          semesterNumber: d.semesterNumber,
          subjectCode: subjRes.data.subject_code || "",
          subjectName: subjRes.data.name,
          unitNumber: unitRes.data.unit_number,
          unitTitle: unitRes.data.title,
          topicsSummary: unitRes.data.topics_summary || "",
          importantConcepts: unitRes.data.important_concepts || "",
          importantFormulas: unitRes.data.important_formulas || "",
          topicTitle: topicRes.data?.title || null,
          topicSubtopics: topicRes.data?.subtopics || null,
        },
        questionType: d.questionType,
        difficulty: d.difficulty,
        count: d.count,
      },
      existingHashes
    );
  } catch (err) {
    if (err instanceof AiProviderError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    const msg = err instanceof Error ? err.message : "AI generation failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  let createdCount = 0;
  let duplicateSkipped = 0;
  const warnings = [...generated.warnings];
  const createdIds: string[] = [];

  for (const item of generated.questions) {
    const qHash = crypto
      .createHash("sha256")
      .update(normalizePromptForHash(item.prompt))
      .digest("hex");

    if (existingHashes.has(qHash)) {
      duplicateSkipped += 1;
      warnings.push(`Skipped duplicate prompt: "${item.prompt.slice(0, 60)}..."`);
      continue;
    }
    existingHashes.add(qHash);

    // Strictly store AI questions as pending_review + unpublished + source_type='ai_generated'
    const { data: qRow, error: qErr } = await admin
      .from("examhub_questions")
      .insert({
        subject_id: d.subjectId,
        unit_id: d.unitId,
        topic_id: d.topicId || null,
        mode: "college",
        college_domain: (subjRes.data.college_domain as "aptitude" | "programming" | "placement") || "programming",
        question_type: d.questionType,
        difficulty: d.difficulty,
        prompt: item.prompt,
        explanation: item.explanation,
        answer_text: item.answerText || null,
        solution_steps: item.solutionSteps || null,
        marks: item.marks,
        negative_marks: item.negativeMarks,
        source_type: "ai_generated",
        verification_status: "pending_review",
        question_hash: qHash,
        is_published: false,
        ai_provider: generated.provider,
        ai_model: generated.model,
        created_by: session.userId,
      })
      .select("id")
      .single();

    if (qErr || !qRow) {
      warnings.push(`Failed saving question "${item.prompt.slice(0, 50)}...": ${qErr?.message || "DB error"}`);
      continue;
    }

    if (d.questionType === "mcq_single" && item.options.length > 0) {
      await admin.from("examhub_question_options").insert(
        item.options.map((opt, idx) => ({
          question_id: qRow.id,
          option_label: opt.optionLabel,
          option_text: opt.optionText,
          is_correct: opt.isCorrect,
          sort_order: idx + 1,
        }))
      );
    }

    createdIds.push(qRow.id);
    createdCount += 1;
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "ai_questions_generated",
    target_type: "question_batch",
    metadata: {
      provider: generated.provider,
      model: generated.model,
      subjectId: d.subjectId,
      unitId: d.unitId,
      topicId: d.topicId || null,
      questionType: d.questionType,
      difficulty: d.difficulty,
      createdCount,
      duplicateSkipped,
    },
  });

  return NextResponse.json({
    success: true,
    createdCount,
    duplicateSkipped,
    createdIds,
    warnings,
    provider: generated.provider,
    model: generated.model,
  });
}
