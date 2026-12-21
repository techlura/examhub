import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import { revisionUpdateSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = revisionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid revision update" },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
  if (!db) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  // Verify student actually completed an attempt with this question or bookmarked it
  if (!session.isAdmin) {
    const [attCheck, bmCheck] = await Promise.all([
      db
        .from("examhub_exam_attempts")
        .select("id")
        .eq("user_id", session.userId)
        .in("status", ["submitted", "auto_submitted"])
        .contains("question_order", [parsed.data.questionId])
        .limit(1),
      db
        .from("examhub_question_bookmarks")
        .select("id")
        .eq("user_id", session.userId)
        .eq("question_id", parsed.data.questionId)
        .limit(1),
    ]);

    if (
      (!attCheck.data || attCheck.data.length === 0) &&
      (!bmCheck.data || bmCheck.data.length === 0)
    ) {
      return NextResponse.json(
        { error: "You can track revision only for questions from your submitted attempts." },
        { status: 403 }
      );
    }
  }

  const { data: existing } = await db
    .from("examhub_revision_progress")
    .select("retry_count")
    .eq("user_id", session.userId)
    .eq("question_id", parsed.data.questionId)
    .maybeSingle();

  const nextRetryCount =
    (existing?.retry_count ?? 0) + (parsed.data.incrementRetry ? 1 : 0);

  const { error } = await db.from("examhub_revision_progress").upsert(
    {
      user_id: session.userId,
      question_id: parsed.data.questionId,
      status: parsed.data.status,
      retry_count: nextRetryCount,
      last_reviewed_at: new Date().toISOString(),
      notes: parsed.data.notes ?? null,
    },
    { onConflict: "user_id,question_id" }
  );

  if (error) {
    if (error.message.includes("does not exist")) {
      return NextResponse.json(
        {
          error:
            "Apply migration 202612210009_phase6_student_intelligence.sql in Supabase SQL Editor to persist revision progress.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Could not save revision progress" }, { status: 500 });
  }

  return NextResponse.json({ success: true, retryCount: nextRetryCount });
}
