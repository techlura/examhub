import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

const publishSchema = z.object({
  questionIds: z.array(z.string().uuid()).min(1, "Select at least one approved question").max(300),
});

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

  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid question selection" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const uniqueIds = Array.from(new Set(parsed.data.questionIds));
  const { data: rows, error } = await admin
    .from("examhub_questions")
    .select(
      "id, prompt, verification_status, is_published, question_hash, examhub_subjects(subject_code, branch_id, verification_status)"
    )
    .in("id", uniqueIds);

  if (error || !rows) {
    return NextResponse.json({ error: "Failed to load selected questions" }, { status: 500 });
  }

  const eligibleIds: string[] = [];
  let skippedAlreadyPublished = 0;
  const errors: string[] = [];

  for (const row of rows) {
    if (row.is_published) {
      skippedAlreadyPublished += 1;
      continue;
    }

    if (row.verification_status !== "approved" && row.verification_status !== "verified") {
      errors.push(
        `Question "${row.prompt.slice(0, 45)}..." is "${row.verification_status}" and must be approved before publishing.`
      );
      continue;
    }

    const subj = Array.isArray(row.examhub_subjects)
      ? row.examhub_subjects[0]
      : row.examhub_subjects;

    if (subj?.branch_id && subj.verification_status !== "verified") {
      errors.push(
        `Question "${row.prompt.slice(0, 45)}..." belongs to unverified subject ${subj.subject_code || ""}. Verify syllabus first.`
      );
      continue;
    }

    eligibleIds.push(row.id);
  }

  const missingCount = uniqueIds.length - rows.length;
  if (missingCount > 0) {
    errors.push(`${missingCount} selected question ID(s) were not found.`);
  }

  let publishedCount = 0;
  if (eligibleIds.length > 0) {
    const nowIso = new Date().toISOString();
    const { error: pubErr } = await admin
      .from("examhub_questions")
      .update({
        is_published: true,
        published_by: session.userId,
        published_at: nowIso,
      })
      .in("id", eligibleIds);

    if (pubErr) {
      return NextResponse.json({ error: pubErr.message }, { status: 500 });
    }
    publishedCount = eligibleIds.length;
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "questions_bulk_published",
    target_type: "question_batch",
    metadata: {
      publishedCount,
      skippedAlreadyPublished,
      failedCount: errors.length,
      publishedIds: eligibleIds,
    },
  });

  return NextResponse.json({
    success: true,
    publishedCount,
    skippedAlreadyPublished,
    failedCount: errors.length,
    errors,
  });
}
