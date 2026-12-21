import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { shuffleArray } from "@/lib/exam-engine/evaluator";
import { getCurrentSessionContext } from "@/lib/auth/session";

const generatePracticeSchema = z.object({
  mode: z.enum(["school", "college"]),
  subjectId: z.string().uuid(),
  chapterId: z.string().uuid().optional().nullable(),
  unitId: z.string().uuid().optional().nullable(),
  topicId: z.string().uuid().optional().nullable(),
  testCategory: z
    .enum([
      "topic_wise",
      "unit_wise",
      "subject_wise",
      "numerical_challenge",
      "programming_coding",
      "arrear_prep",
      "practice",
    ])
    .default("topic_wise"),
  difficulty: z.enum(["all", "easy", "medium", "hard"]).default("all"),
  questionCount: z.coerce.number().int().min(1).max(100).default(10),
  durationMinutes: z.coerce.number().int().min(5).max(180).default(15),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rl = checkRateLimit(`gen-practice:${session.userId}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const parsed = generatePracticeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid practice parameters" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Server grading configuration incomplete (missing SUPABASE_SECRET_KEY)." },
      { status: 503 }
    );
  }

  const {
    mode,
    subjectId,
    chapterId,
    unitId,
    topicId,
    testCategory,
    difficulty,
    questionCount,
    durationMinutes,
  } = parsed.data;

  const { data: subj } = await admin
    .from("examhub_subjects")
    .select("id, mode, name, subject_code, branch_id, regulation_id, semester_number, college_domain")
    .eq("id", subjectId)
    .maybeSingle();

  if (!subj) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  if (subj.mode !== mode) {
    return NextResponse.json(
      { error: "Subject does not belong to the requested learning mode" },
      { status: 400 }
    );
  }

  // Server-side branch, regulation & entitlement isolation for Anna University subjects
  const isAcademicBranchSubject = Boolean(subj.branch_id);
  if (isAcademicBranchSubject && !session.isAdmin) {
    if (!session.profile?.branch_id || subj.branch_id !== session.profile.branch_id) {
      return NextResponse.json(
        { error: "This subject belongs to a different engineering branch." },
        { status: 403 }
      );
    }
    if (
      subj.regulation_id &&
      session.profile?.regulation_id &&
      subj.regulation_id !== session.profile.regulation_id
    ) {
      return NextResponse.json(
        { error: "This subject belongs to a different Anna University regulation." },
        { status: 403 }
      );
    }
    if (!session.entitlements.canAccessBranchBank) {
      return NextResponse.json(
        {
          error: session.entitlements.hasExpiredSubscription
            ? "Your subscription has expired. Renew your plan to generate custom branch/unit tests."
            : "Custom unit, subject, and arrear practice tests require Monthly (₹99), Quarterly (₹249), or Annual (₹799). On the Free Plan, try your 4 branch sample tests.",
        },
        { status: 403 }
      );
    }
    if (testCategory === "unit_wise" && !session.entitlements.canAccessUnitTests) {
      return NextResponse.json(
        { error: "Unit-wise practice tests are not enabled on your current plan." },
        { status: 403 }
      );
    }
    if (testCategory === "subject_wise" && !session.entitlements.canAccessSubjectTests) {
      return NextResponse.json(
        { error: "Subject-wise tests are not enabled on your current plan." },
        { status: 403 }
      );
    }
    if (testCategory === "arrear_prep" && !session.entitlements.canAccessArrearPrep) {
      return NextResponse.json(
        { error: "Arrear Preparation requires the Quarterly (₹249) or Annual (₹799) plan." },
        { status: 403 }
      );
    }
    if (testCategory === "numerical_challenge" && !session.entitlements.canAccessNumericalTests) {
      return NextResponse.json(
        { error: "Numerical Challenge tests are not enabled on your current plan." },
        { status: 403 }
      );
    }
    if (testCategory === "programming_coding" && !session.entitlements.canAccessCodingTests) {
      return NextResponse.json(
        { error: "Programming & Coding tests are not enabled on your current plan." },
        { status: 403 }
      );
    }
  }

  const canUncapPractice =
    session.entitlements.hasActivePro ||
    (mode === "college" && !isAcademicBranchSubject && session.entitlements.canAccessPlacementPack);
  const cappedCount = canUncapPractice ? questionCount : Math.min(questionCount, 5);

  let query = admin
    .from("examhub_questions")
    .select("id, marks")
    .eq("mode", mode)
    .eq("subject_id", subjectId)
    .eq("question_type", "mcq_single")
    .in("verification_status", ["verified", "approved"])
    .eq("is_published", true);

  if (chapterId) query = query.eq("chapter_id", chapterId);
  if (unitId) query = query.eq("unit_id", unitId);
  if (topicId) query = query.eq("topic_id", topicId);
  if (difficulty !== "all") query = query.eq("difficulty", difficulty);

  const { data: candidateQuestions } = await query;

  if (!candidateQuestions || candidateQuestions.length === 0) {
    return NextResponse.json(
      {
        error:
          "No verified published questions match this unit/topic/difficulty yet. Try 'All Units' or another verified subject.",
      },
      { status: 404 }
    );
  }

  const selected = shuffleArray(candidateQuestions).slice(0, cappedCount);
  const slug = `practice-${session.userId.slice(0, 8)}-${crypto.randomUUID().slice(0, 8)}`;

  const { data: createdExam, error: examErr } = await admin
    .from("examhub_examinations")
    .insert({
      slug,
      title: `${subj.subject_code ? `${subj.subject_code} ` : ""}${subj.name} – ${testCategory.replace("_", " ")} (${selected.length} Qs)`,
      description: `Custom ${testCategory.replace("_", " ")} session.`,
      mode,
      exam_kind: "practice",
      subject_id: subjectId,
      chapter_id: chapterId || null,
      unit_id: unitId || null,
      topic_id: topicId || null,
      regulation_id: subj.regulation_id || session.profile?.regulation_id || null,
      branch_id: subj.branch_id || session.profile?.branch_id || null,
      semester_number: subj.semester_number || session.profile?.current_semester || null,
      test_category: testCategory === "practice" ? "topic_wise" : testCategory,
      duration_minutes: durationMinutes,
      total_questions: selected.length,
      marks_per_question: 1,
      negative_marks_per_wrong: 0,
      randomize_questions: true,
      randomize_options: true,
      access_tier: "free",
      is_published: false,
      created_by: session.userId,
    })
    .select("id")
    .single();

  if (examErr || !createdExam) {
    return NextResponse.json({ error: "Could not initialize practice session" }, { status: 500 });
  }

  await admin.from("examhub_examination_questions").insert(
    selected.map((q, idx) => ({
      examination_id: createdExam.id,
      question_id: q.id,
      sort_order: idx + 1,
    }))
  );

  const qIds = selected.map((q) => q.id);
  const { data: optRows } = await admin
    .from("examhub_question_options")
    .select("id, question_id, sort_order")
    .in("question_id", qIds)
    .order("sort_order", { ascending: true });

  const optionOrders: Record<string, string[]> = {};
  for (const qId of qIds) {
    const opts = (optRows ?? []).filter((o) => o.question_id === qId).map((o) => o.id);
    optionOrders[qId] = shuffleArray(opts);
  }

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

  const { data: attempt, error: attemptErr } = await admin
    .from("examhub_exam_attempts")
    .insert({
      examination_id: createdExam.id,
      user_id: session.userId,
      status: "in_progress",
      started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      question_order: qIds,
      option_orders: optionOrders,
      original_subject_id: subj.id,
      original_branch_id: subj.branch_id || session.profile?.branch_id || null,
      original_regulation_id: subj.regulation_id || session.profile?.regulation_id || null,
      original_semester_number: subj.semester_number || session.profile?.current_semester || null,
    })
    .select("id")
    .single();

  if (attemptErr || !attempt) {
    return NextResponse.json({ error: "Failed to start practice attempt" }, { status: 500 });
  }

  return NextResponse.json({
    attemptId: attempt.id,
    examinationId: createdExam.id,
    cappedForFree: !session.entitlements.hasActivePro && questionCount > 5,
  });
}
