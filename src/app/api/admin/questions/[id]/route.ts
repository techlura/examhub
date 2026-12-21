import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { questionCreateSchema } from "@/lib/validation/schemas";
import { normalizePromptForHash } from "@/lib/csv/questions";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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

  const parsed = questionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid question fields" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const d = parsed.data;

  const { data: subj } = await admin
    .from("examhub_subjects")
    .select("id, mode, branch_id, verification_status")
    .eq("id", d.subjectId)
    .maybeSingle();

  if (!subj) {
    return NextResponse.json({ error: "Selected subject not found" }, { status: 404 });
  }

  if (subj.mode !== d.mode) {
    return NextResponse.json(
      { error: "Selected subject does not match the chosen mode" },
      { status: 400 }
    );
  }

  if (
    subj.branch_id &&
    subj.verification_status !== "verified" &&
    (d.verificationStatus === "verified" || d.verificationStatus === "approved")
  ) {
    return NextResponse.json(
      {
        error:
          "Cannot mark question as verified/approved while its subject syllabus is pending official verification.",
      },
      { status: 400 }
    );
  }

  const { data: existingRow } = await admin
    .from("examhub_questions")
    .select("source_type")
    .eq("id", id)
    .maybeSingle();

  if (existingRow?.source_type === "ai_generated" && d.sourceType === "previous_year") {
    return NextResponse.json(
      { error: "AI-generated questions can never be labeled as previous-year questions (PYQs)." },
      { status: 400 }
    );
  }

  const safeSourceType =
    existingRow?.source_type === "ai_generated" ? "ai_generated" : d.sourceType;
  const canPublish =
    d.isPublished &&
    (d.verificationStatus === "verified" || d.verificationStatus === "approved");

  if (d.unitId) {
    const { data: unitRow } = await admin
      .from("examhub_units")
      .select("id")
      .eq("id", d.unitId)
      .eq("subject_id", d.subjectId)
      .maybeSingle();
    if (!unitRow) {
      return NextResponse.json(
        { error: "Selected unit does not belong to the chosen subject" },
        { status: 400 }
      );
    }
  }

  if (d.topicId) {
    let topicQuery = admin
      .from("examhub_topics")
      .select("id")
      .eq("id", d.topicId)
      .eq("subject_id", d.subjectId);
    if (d.unitId) {
      topicQuery = topicQuery.eq("unit_id", d.unitId);
    }
    const { data: topicRow } = await topicQuery.maybeSingle();
    if (!topicRow) {
      return NextResponse.json(
        { error: "Selected topic does not belong to the chosen unit/subject" },
        { status: 400 }
      );
    }
  }

  const questionHash = crypto
    .createHash("sha256")
    .update(normalizePromptForHash(d.prompt))
    .digest("hex");

  const { data: duplicateQ } = await admin
    .from("examhub_questions")
    .select("id")
    .eq("question_hash", questionHash)
    .neq("id", id)
    .maybeSingle();

  if (duplicateQ) {
    return NextResponse.json(
      { error: "Another question with an identical prompt already exists." },
      { status: 409 }
    );
  }

  const { error: upErr } = await admin
    .from("examhub_questions")
    .update({
      subject_id: d.subjectId,
      chapter_id: d.chapterId || null,
      unit_id: d.unitId || null,
      topic_id: d.topicId || null,
      mode: d.mode,
      board: d.mode === "school" ? d.board || "ALL" : null,
      class_level: d.mode === "school" ? d.classLevel || null : null,
      college_domain: d.mode === "college" ? d.collegeDomain || "programming" : null,
      question_type: d.questionType,
      difficulty: d.difficulty,
      prompt: d.prompt,
      explanation: d.explanation,
      answer_text: d.questionType === "mcq_single" ? null : d.answerText || null,
      solution_steps: d.solutionSteps || null,
      marks: d.marks,
      negative_marks: d.negativeMarks,
      source_type: safeSourceType,
      exam_year: safeSourceType === "previous_year" ? d.examYear || null : null,
      exam_session: safeSourceType === "previous_year" ? d.examSession || null : null,
      source_reference: safeSourceType === "previous_year" ? d.sourceReference || null : null,
      source_document_id: safeSourceType === "previous_year" ? d.sourceDocumentId || null : null,
      verification_status: d.verificationStatus,
      question_hash: questionHash,
      is_published: canPublish,
    })
    .eq("id", id);

  if (upErr) {
    return NextResponse.json({ error: "Failed to update question" }, { status: 500 });
  }

  await admin.from("examhub_question_options").delete().eq("question_id", id);
  if (d.questionType === "mcq_single" && d.options.length > 0) {
    await admin.from("examhub_question_options").insert(
      d.options.map((opt, idx) => ({
        question_id: id,
        option_label: opt.optionLabel,
        option_text: opt.optionText,
        is_correct: opt.isCorrect,
        sort_order: idx + 1,
      }))
    );
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "question_updated",
    target_type: "question",
    target_id: id,
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const { error } = await admin.from("examhub_questions").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: "Failed to delete question" }, { status: 500 });
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "question_deleted",
    target_type: "question",
    target_id: id,
  });

  return NextResponse.json({ success: true });
}
