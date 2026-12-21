import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { canStudentAccessExamination, type ExamAccessTier } from "@/lib/subscriptions/access";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { shuffleArray } from "@/lib/exam-engine/evaluator";
import { finalizeAttemptOnServer } from "@/lib/exam-engine/finalize";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: examinationId } = await context.params;
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.profile?.account_status === "suspended") {
    return NextResponse.json({ error: "Account suspended" }, { status: 403 });
  }

  const rl = checkRateLimit(`exam-start:${session.userId}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Retry in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Server examination service is not configured (SUPABASE_SECRET_KEY)." },
      { status: 503 }
    );
  }

  const { data: exam, error: examErr } = await admin
    .from("examhub_examinations")
    .select("*")
    .eq("id", examinationId)
    .maybeSingle();

  if (examErr || !exam || (!exam.is_published && !session.isAdmin)) {
    return NextResponse.json({ error: "Examination not found or not published" }, { status: 404 });
  }

  const access = canStudentAccessExamination({
    exam: {
      accessTier: (exam.access_tier || "free") as ExamAccessTier,
      testCategory: exam.test_category,
      branchId: exam.branch_id,
      regulationId: exam.regulation_id,
      isFreeBranchSample: Boolean(exam.is_free_branch_sample),
    },
    studentBranchId: session.profile?.branch_id ?? null,
    studentRegulationId: session.profile?.regulation_id ?? null,
    grants: session.productGrants,
    entitlements: session.entitlements,
    isAdmin: session.isAdmin,
  });

  if (!access.allowed) {
    return NextResponse.json(
      { error: access.reason || "Upgrade required to unlock this examination" },
      { status: 403 }
    );
  }

  const { data: activeAttempt } = await admin
    .from("examhub_exam_attempts")
    .select("*")
    .eq("examination_id", examinationId)
    .eq("user_id", session.userId)
    .eq("status", "in_progress")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (activeAttempt) {
    const expired = Date.now() > new Date(activeAttempt.expires_at).getTime();
    if (!expired) {
      return NextResponse.json({ attemptId: activeAttempt.id, resumed: true });
    }
    await finalizeAttemptOnServer({
      attemptId: activeAttempt.id,
      userId: session.userId,
      autoSubmitted: true,
    });
  }

  const { data: mappedRows } = await admin
    .from("examhub_examination_questions")
    .select("question_id, sort_order")
    .eq("examination_id", examinationId)
    .order("sort_order", { ascending: true });

  if (!mappedRows || mappedRows.length === 0) {
    return NextResponse.json(
      { error: "This examination has no questions assigned yet." },
      { status: 400 }
    );
  }

  let qIds = mappedRows.map((r) => r.question_id);
  if (exam.randomize_questions) {
    qIds = shuffleArray(qIds);
  }
  qIds = qIds.slice(0, exam.total_questions);

  const { data: optRows } = await admin
    .from("examhub_question_options")
    .select("id, question_id, sort_order")
    .in("question_id", qIds)
    .order("sort_order", { ascending: true });

  const optionOrders: Record<string, string[]> = {};
  for (const qId of qIds) {
    const opts = (optRows ?? []).filter((o) => o.question_id === qId).map((o) => o.id);
    optionOrders[qId] = exam.randomize_options ? shuffleArray(opts) : opts;
  }

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + exam.duration_minutes * 60 * 1000);

  const { data: createdAttempt, error: createErr } = await admin
    .from("examhub_exam_attempts")
    .insert({
      examination_id: examinationId,
      user_id: session.userId,
      status: "in_progress",
      started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      question_order: qIds,
      option_orders: optionOrders,
      original_subject_id: exam.subject_id || null,
      original_branch_id: exam.branch_id || session.profile?.branch_id || null,
      original_regulation_id: exam.regulation_id || session.profile?.regulation_id || null,
      original_semester_number: exam.semester_number || session.profile?.current_semester || null,
    })
    .select("id")
    .single();

  if (createErr || !createdAttempt) {
    return NextResponse.json({ error: "Could not start examination attempt" }, { status: 500 });
  }

  return NextResponse.json({ attemptId: createdAttempt.id, resumed: false });
}
