import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { examinationCreateSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";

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

  const parsed = examinationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid examination details" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const d = parsed.data;
  let syllabusVerified = true;
  let resolvedRegId = d.regulationId || null;
  let resolvedBranchId = d.branchId || null;
  let resolvedSemester = d.semesterNumber || null;

  if (d.subjectId) {
    const { data: subj } = await admin
      .from("examhub_subjects")
      .select("id, mode, regulation_id, branch_id, semester_number, verification_status")
      .eq("id", d.subjectId)
      .maybeSingle();

    if (!subj) {
      return NextResponse.json({ error: "Selected subject not found" }, { status: 404 });
    }
    if (subj.mode !== d.mode) {
      return NextResponse.json(
        { error: "Selected subject does not match the examination mode" },
        { status: 400 }
      );
    }

    if (subj.branch_id) {
      resolvedRegId = resolvedRegId || subj.regulation_id || null;
      resolvedBranchId = resolvedBranchId || subj.branch_id || null;
      resolvedSemester = resolvedSemester || subj.semester_number || null;
      syllabusVerified = subj.verification_status === "verified";
      if (!syllabusVerified && d.isPublished) {
        return NextResponse.json(
          {
            error:
              "Cannot publish an academic examination while its subject syllabus is pending official verification.",
          },
          { status: 400 }
        );
      }
    }
  }

  if (d.unitId && d.subjectId) {
    const { data: uRow } = await admin
      .from("examhub_units")
      .select("id")
      .eq("id", d.unitId)
      .eq("subject_id", d.subjectId)
      .maybeSingle();
    if (!uRow) {
      return NextResponse.json(
        { error: "Selected unit does not belong to the chosen subject" },
        { status: 400 }
      );
    }
  }

  if (d.topicId && d.subjectId) {
    let tQ = admin
      .from("examhub_topics")
      .select("id")
      .eq("id", d.topicId)
      .eq("subject_id", d.subjectId);
    if (d.unitId) tQ = tQ.eq("unit_id", d.unitId);
    const { data: tRow } = await tQ.maybeSingle();
    if (!tRow) {
      return NextResponse.json(
        { error: "Selected topic does not belong to the chosen unit/subject" },
        { status: 400 }
      );
    }
  }

  // Ensure only approved/verified published questions can enter student-facing examinations
  const { data: qChecks } = await admin
    .from("examhub_questions")
    .select("id, verification_status, is_published")
    .in("id", d.questionIds);

  const unapprovedOrUnpublished = (qChecks ?? []).filter(
    (q) =>
      !q.is_published ||
      (q.verification_status !== "verified" && q.verification_status !== "approved")
  );
  if (unapprovedOrUnpublished.length > 0 || (qChecks ?? []).length !== new Set(d.questionIds).size) {
    return NextResponse.json(
      {
        error:
          "Selected questions must exist, be approved/verified, and be published before adding to an examination.",
      },
      { status: 400 }
    );
  }

  const slug = `${slugify(d.title)}-${crypto.randomUUID().slice(0, 6)}`;

  const { data: exam, error: examErr } = await admin
    .from("examhub_examinations")
    .insert({
      slug,
      title: d.title,
      description: d.description,
      mode: d.mode,
      exam_kind: d.examKind,
      test_category: d.testCategory,
      regulation_id: d.mode === "college" ? resolvedRegId : null,
      branch_id: d.mode === "college" ? resolvedBranchId : null,
      semester_number: d.mode === "college" ? resolvedSemester : null,
      board: d.mode === "school" ? d.board || "ALL" : null,
      class_level: d.mode === "school" ? d.classLevel || null : null,
      subject_id: d.subjectId || null,
      chapter_id: d.chapterId || null,
      unit_id: d.unitId || null,
      topic_id: d.topicId || null,
      duration_minutes: d.durationMinutes,
      total_questions: Math.min(d.totalQuestions, d.questionIds.length),
      marks_per_question: d.marksPerQuestion,
      negative_marks_per_wrong: d.negativeMarksPerWrong,
      randomize_questions: d.randomizeQuestions,
      randomize_options: d.randomizeOptions,
      access_tier: d.accessTier,
      is_free_branch_sample: d.isFreeBranchSample,
      syllabus_verified: syllabusVerified,
      is_published: d.isPublished,
      created_by: session.userId,
    })
    .select("*")
    .single();

  if (examErr || !exam) {
    return NextResponse.json({ error: "Failed to create examination" }, { status: 500 });
  }

  await admin.from("examhub_examination_questions").insert(
    d.questionIds.map((qId, idx) => ({
      examination_id: exam.id,
      question_id: qId,
      sort_order: idx + 1,
    }))
  );

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "examination_created",
    target_type: "examination",
    target_id: exam.id,
    metadata: {
      testCategory: d.testCategory,
      branchId: resolvedBranchId,
      regulationId: resolvedRegId,
      accessTier: d.accessTier,
      totalQuestions: Math.min(d.totalQuestions, d.questionIds.length),
    },
  });

  return NextResponse.json({ success: true, id: exam.id });
}
