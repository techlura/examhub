import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { normalizePromptForHash } from "@/lib/csv/questions";

const reviewDecisionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    questionIds: z.array(z.string().uuid()).min(1).max(200),
  }),
  z.object({
    action: z.literal("reject"),
    questionIds: z.array(z.string().uuid()).min(1).max(200),
    rejectionReason: z.string().trim().min(3, "Provide a rejection reason").max(500),
  }),
  z.object({
    action: z.literal("delete"),
    questionIds: z.array(z.string().uuid()).min(1).max(200),
  }),
  z.object({
    action: z.literal("edit"),
    questionId: z.string().uuid(),
    prompt: z.string().trim().min(5).max(4000),
    explanation: z.string().trim().min(2).max(4000),
    answerText: z.string().trim().max(4000).optional().nullable(),
    solutionSteps: z.string().trim().max(4000).optional().nullable(),
    difficulty: z.enum(["easy", "medium", "hard"]),
    marks: z.coerce.number().positive().max(20),
    negativeMarks: z.coerce.number().min(0).max(10).default(0),
    options: z
      .array(
        z.object({
          optionLabel: z.string().trim().min(1).max(4),
          optionText: z.string().trim().min(1).max(1000),
          isCorrect: z.boolean(),
        })
      )
      .optional(),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reviewDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid review payload" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const d = parsed.data;
  const nowIso = new Date().toISOString();

  if (d.action === "approve") {
    const { error } = await admin
      .from("examhub_questions")
      .update({
        verification_status: "approved",
        rejection_reason: null,
        reviewed_by: session.userId,
        reviewed_at: nowIso,
      })
      .in("id", d.questionIds);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await admin.from("examhub_audit_logs").insert({
      actor_id: session.userId,
      action: "questions_approved",
      target_type: "question_batch",
      metadata: { count: d.questionIds.length, questionIds: d.questionIds },
    });

    return NextResponse.json({ success: true, updatedCount: d.questionIds.length });
  }

  if (d.action === "reject") {
    const { error } = await admin
      .from("examhub_questions")
      .update({
        verification_status: "rejected",
        is_published: false,
        rejection_reason: d.rejectionReason,
        reviewed_by: session.userId,
        reviewed_at: nowIso,
      })
      .in("id", d.questionIds);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await admin.from("examhub_audit_logs").insert({
      actor_id: session.userId,
      action: "questions_rejected",
      target_type: "question_batch",
      metadata: {
        count: d.questionIds.length,
        reason: d.rejectionReason,
        questionIds: d.questionIds,
      },
    });

    return NextResponse.json({ success: true, updatedCount: d.questionIds.length });
  }

  if (d.action === "delete") {
    const { error } = await admin
      .from("examhub_questions")
      .delete()
      .in("id", d.questionIds);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await admin.from("examhub_audit_logs").insert({
      actor_id: session.userId,
      action: "questions_deleted_in_review",
      target_type: "question_batch",
      metadata: { count: d.questionIds.length, questionIds: d.questionIds },
    });

    return NextResponse.json({ success: true, deletedCount: d.questionIds.length });
  }

  // Edit action
  const { data: existing } = await admin
    .from("examhub_questions")
    .select("id, question_type")
    .eq("id", d.questionId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  if (existing.question_type === "mcq_single" && d.options) {
    if (d.options.length < 4 || d.options.filter((o) => o.isCorrect).length !== 1) {
      return NextResponse.json(
        { error: "Single-choice MCQ requires at least 4 options and exactly 1 correct option." },
        { status: 400 }
      );
    }
  }

  const qHash = crypto
    .createHash("sha256")
    .update(normalizePromptForHash(d.prompt))
    .digest("hex");

  const { error: upErr } = await admin
    .from("examhub_questions")
    .update({
      prompt: d.prompt,
      explanation: d.explanation,
      answer_text: d.answerText || null,
      solution_steps: d.solutionSteps || null,
      difficulty: d.difficulty,
      marks: d.marks,
      negative_marks: d.negativeMarks,
      question_hash: qHash,
    })
    .eq("id", d.questionId);

  if (upErr) {
    return NextResponse.json({ error: upErr.message }, { status: 500 });
  }

  if (d.options && d.options.length > 0) {
    await admin.from("examhub_question_options").delete().eq("question_id", d.questionId);
    await admin.from("examhub_question_options").insert(
      d.options.map((opt, idx) => ({
        question_id: d.questionId,
        option_label: opt.optionLabel,
        option_text: opt.optionText,
        is_correct: opt.isCorrect,
        sort_order: idx + 1,
      }))
    );
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "question_edited_in_review",
    target_type: "question",
    target_id: d.questionId,
  });

  return NextResponse.json({ success: true });
}
