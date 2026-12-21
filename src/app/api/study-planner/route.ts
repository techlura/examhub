import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import {
  studyPlanCreateSchema,
  studyPlanUpdateSchema,
  studySessionCreateSchema,
  studySessionUpdateSchema,
} from "@/lib/validation/schemas";

async function getDb() {
  const supabase = await createServerSupabaseClient();
  return isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
}

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const [plansRes, sessionsRes] = await Promise.all([
    db
      .from("examhub_study_plans")
      .select("*")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false }),
    db
      .from("examhub_study_sessions")
      .select("*")
      .eq("user_id", session.userId)
      .order("planned_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  return NextResponse.json({
    plans: plansRes.data ?? [],
    sessions: sessionsRes.data ?? [],
  });
}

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

  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const entity = (body as { entity?: string })?.entity || "plan";

  if (entity === "session") {
    const parsed = studySessionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid study session" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const { data, error } = await db
      .from("examhub_study_sessions")
      .insert({
        user_id: session.userId,
        plan_id: d.planId || null,
        subject_id: d.subjectId || null,
        unit_id: d.unitId || null,
        topic_id: d.topicId || null,
        title: d.title,
        planned_date: d.plannedDate || new Date().toISOString().slice(0, 10),
        duration_minutes: d.durationMinutes,
        status: "planned",
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes("does not exist")
            ? "Apply migration 202612210009_phase6_student_intelligence.sql to save study sessions."
            : error.message,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ success: true, data });
  }

  const parsed = studyPlanCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid study plan" },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const { data, error } = await db
    .from("examhub_study_plans")
    .insert({
      user_id: session.userId,
      title: d.title,
      plan_type: d.planType,
      subject_id: d.subjectId || null,
      unit_id: d.unitId || null,
      topic_id: d.topicId || null,
      target_date: d.targetDate || null,
      target_minutes: d.targetMinutes,
      target_questions: d.targetQuestions,
      notes: d.notes || null,
      status: "planned",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: error.message.includes("does not exist")
          ? "Apply migration 202612210009_phase6_student_intelligence.sql to save study plans."
          : error.message,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, data });
}

export async function PATCH(request: NextRequest) {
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

  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const entity = (body as { entity?: string })?.entity || "plan";

  if (entity === "session") {
    const parsed = studySessionUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid session update" }, { status: 400 });
    }
    const { error } = await db
      .from("examhub_study_sessions")
      .update({
        status: parsed.data.status,
        completed_at: parsed.data.status === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", parsed.data.id)
      .eq("user_id", session.userId);

    if (error) return NextResponse.json({ error: "Could not update session" }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  const parsed = studyPlanUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan update" }, { status: 400 });
  }
  const d = parsed.data;
  const updates: Record<string, unknown> = {};
  if (d.title !== undefined) updates.title = d.title;
  if (d.status !== undefined) updates.status = d.status;
  if (d.targetMinutes !== undefined) updates.target_minutes = d.targetMinutes;
  if (d.targetQuestions !== undefined) updates.target_questions = d.targetQuestions;
  if (d.completedMinutes !== undefined) updates.completed_minutes = d.completedMinutes;
  if (d.completedQuestions !== undefined) updates.completed_questions = d.completedQuestions;
  if (d.targetDate !== undefined) updates.target_date = d.targetDate || null;
  if (d.notes !== undefined) updates.notes = d.notes || null;

  const { error } = await db
    .from("examhub_study_plans")
    .update(updates)
    .eq("id", d.id)
    .eq("user_id", session.userId);

  if (error) return NextResponse.json({ error: "Could not update study plan" }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id") || "";
  const entity = request.nextUrl.searchParams.get("entity") || "plan";
  if (!id) {
    return NextResponse.json({ error: "id parameter required" }, { status: 400 });
  }

  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const table = entity === "session" ? "examhub_study_sessions" : "examhub_study_plans";
  const { error } = await db.from(table).delete().eq("id", id).eq("user_id", session.userId);

  if (error) return NextResponse.json({ error: "Could not delete item" }, { status: 500 });
  return NextResponse.json({ success: true });
}
