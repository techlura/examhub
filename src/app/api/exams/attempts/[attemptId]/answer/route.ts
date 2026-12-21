import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { saveAnswerSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isAttemptExpired } from "@/lib/exam-engine/evaluator";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const { attemptId } = await context.params;
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rl = checkRateLimit(`save-answer:${session.userId}`, 180, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many answer updates" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = saveAnswerSchema.safeParse({
    ...(typeof body === "object" && body !== null ? body : {}),
    attemptId,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid answer payload" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Server unavailable" }, { status: 503 });
  }

  const { data: attempt } = await admin
    .from("examhub_exam_attempts")
    .select("id, user_id, status, expires_at, question_order")
    .eq("id", attemptId)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  if (attempt.status !== "in_progress") {
    return NextResponse.json({ error: "Examination already submitted" }, { status: 409 });
  }

  // Enforce server-side timer with a 5s network grace window
  if (isAttemptExpired(attempt.expires_at, Date.now(), 5000)) {
    return NextResponse.json(
      { error: "Examination time has expired", expired: true },
      { status: 409 }
    );
  }

  const allowedQuestions: string[] = Array.isArray(attempt.question_order)
    ? attempt.question_order
    : [];
  if (!allowedQuestions.includes(parsed.data.questionId)) {
    return NextResponse.json({ error: "Question does not belong to this attempt" }, { status: 400 });
  }

  if (parsed.data.selectedOptionId) {
    const { data: optCheck } = await admin
      .from("examhub_question_options")
      .select("id")
      .eq("id", parsed.data.selectedOptionId)
      .eq("question_id", parsed.data.questionId)
      .maybeSingle();

    if (!optCheck) {
      return NextResponse.json({ error: "Invalid option for this question" }, { status: 400 });
    }
  }

  const { error: upsertErr } = await admin.from("examhub_exam_answers").upsert(
    {
      attempt_id: attemptId,
      user_id: session.userId,
      question_id: parsed.data.questionId,
      selected_option_id: parsed.data.selectedOptionId,
      marked_for_review: parsed.data.markedForReview,
      answered_at: parsed.data.selectedOptionId ? new Date().toISOString() : null,
    },
    { onConflict: "attempt_id,question_id" }
  );

  if (upsertErr) {
    return NextResponse.json({ error: "Failed to persist answer" }, { status: 500 });
  }

  return NextResponse.json({ saved: true, savedAt: new Date().toISOString() });
}
