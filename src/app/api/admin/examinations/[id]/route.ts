import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { TEST_CATEGORY_VALUES } from "@/lib/validation/schemas";

const updateExamSchema = z.object({
  isPublished: z.boolean().optional(),
  durationMinutes: z.coerce.number().int().min(1).max(300).optional(),
  marksPerQuestion: z.coerce.number().positive().max(20).optional(),
  negativeMarksPerWrong: z.coerce.number().min(0).max(10).optional(),
  totalQuestions: z.coerce.number().int().min(1).max(300).optional(),
  accessTier: z.enum(["free", "premium", "placement_pack"]).optional(),
  testCategory: z.enum(TEST_CATEGORY_VALUES).optional(),
});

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

  const parsed = updateExamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const d = parsed.data;
  if (d.isPublished === true) {
    const { data: exam } = await admin
      .from("examhub_examinations")
      .select("subject_id, branch_id")
      .eq("id", id)
      .maybeSingle();

    if (exam?.subject_id && exam?.branch_id) {
      const { data: subj } = await admin
        .from("examhub_subjects")
        .select("verification_status")
        .eq("id", exam.subject_id)
        .maybeSingle();
      if (subj && subj.verification_status !== "verified") {
        return NextResponse.json(
          {
            error:
              "Cannot publish this examination while its subject syllabus is pending official verification.",
          },
          { status: 400 }
        );
      }
    }
  }

  const updates: Record<string, unknown> = {};
  if (d.isPublished !== undefined) updates.is_published = d.isPublished;
  if (d.durationMinutes !== undefined) updates.duration_minutes = d.durationMinutes;
  if (d.marksPerQuestion !== undefined) updates.marks_per_question = d.marksPerQuestion;
  if (d.negativeMarksPerWrong !== undefined)
    updates.negative_marks_per_wrong = d.negativeMarksPerWrong;
  if (d.totalQuestions !== undefined) updates.total_questions = d.totalQuestions;
  if (d.accessTier !== undefined) updates.access_tier = d.accessTier;
  if (d.testCategory !== undefined) updates.test_category = d.testCategory;

  const { error } = await admin.from("examhub_examinations").update(updates).eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Failed to update examination" }, { status: 500 });
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action:
      d.isPublished !== undefined
        ? d.isPublished
          ? "examination_published"
          : "examination_unpublished"
        : "examination_updated",
    target_type: "examination",
    target_id: id,
    metadata: updates,
  });

  return NextResponse.json({ success: true });
}
