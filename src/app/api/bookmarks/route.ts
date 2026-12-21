import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

const bookmarkSchema = z.object({
  questionId: z.string().uuid(),
  note: z.string().trim().max(500).optional(),
});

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

  const parsed = bookmarkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  // Prevent reading question explanations before submission by requiring a finalized attempt containing this question
  if (!session.isAdmin) {
    const { data: submittedAttempts } = await admin
      .from("examhub_exam_attempts")
      .select("id")
      .eq("user_id", session.userId)
      .in("status", ["submitted", "auto_submitted"])
      .contains("question_order", [parsed.data.questionId])
      .limit(1);

    if (!submittedAttempts || submittedAttempts.length === 0) {
      return NextResponse.json(
        { error: "You can bookmark questions only after submitting an examination containing them." },
        { status: 403 }
      );
    }
  }

  const { error } = await admin.from("examhub_question_bookmarks").upsert(
    {
      user_id: session.userId,
      question_id: parsed.data.questionId,
      note: parsed.data.note || null,
    },
    { onConflict: "user_id,question_id" }
  );

  if (error) {
    return NextResponse.json({ error: "Failed to save bookmark" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const questionId = request.nextUrl.searchParams.get("questionId") || "";
  if (!questionId) {
    return NextResponse.json({ error: "questionId query param required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  await admin
    .from("examhub_question_bookmarks")
    .delete()
    .eq("user_id", session.userId)
    .eq("question_id", questionId);

  return NextResponse.json({ success: true });
}
