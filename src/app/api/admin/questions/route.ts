import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { questionCreateSchema } from "@/lib/validation/schemas";
import { normalizePromptForHash } from "@/lib/csv/questions";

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
    return NextResponse.json({ error: "Selected subject does not exist" }, { status: 404 });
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

  if (d.sourceType === "ai_generated") {
    return NextResponse.json(
      { error: "AI-generated questions must be authored via /admin/question-generator." },
      { status: 400 }
    );
  }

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
    .maybeSingle();

  if (duplicateQ) {
    return NextResponse.json(
      { error: "A question with an identical prompt already exists in the bank." },
      { status: 409 }
    );
  }

  const { data: q, error: qErr } = await admin
    .from("examhub_questions")
    .insert({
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
      source_type: d.sourceType,
      exam_year: d.sourceType === "previous_year" ? d.examYear || null : null,
      exam_session: d.sourceType === "previous_year" ? d.examSession || null : null,
      source_reference: d.sourceType === "previous_year" ? d.sourceReference || null : null,
      source_document_id: d.sourceType === "previous_year" ? d.sourceDocumentId || null : null,
      verification_status: d.verificationStatus,
      question_hash: questionHash,
      is_published: canPublish,
      published_by: canPublish ? session.userId : null,
      published_at: canPublish ? new Date().toISOString() : null,
      created_by: session.userId,
    })
    .select("*")
    .single();

  if (qErr || !q) {
    return NextResponse.json({ error: "Failed to create question" }, { status: 500 });
  }

  if (d.questionType === "mcq_single" && d.options.length > 0) {
    const { error: optErr } = await admin.from("examhub_question_options").insert(
      d.options.map((opt, idx) => ({
        question_id: q.id,
        option_label: opt.optionLabel,
        option_text: opt.optionText,
        is_correct: opt.isCorrect,
        sort_order: idx + 1,
      }))
    );

    if (optErr) {
      await admin.from("examhub_questions").delete().eq("id", q.id);
      return NextResponse.json({ error: "Failed to save question options" }, { status: 500 });
    }
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "question_created",
    target_type: "question",
    target_id: q.id,
    metadata: {
      subjectId: d.subjectId,
      unitId: d.unitId || null,
      topicId: d.topicId || null,
      verificationStatus: d.verificationStatus,
    },
  });

  return NextResponse.json({ success: true, id: q.id });
}
