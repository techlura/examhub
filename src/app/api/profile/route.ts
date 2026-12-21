import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import { profileUpdateSchema } from "@/lib/validation/schemas";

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

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile details" },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
  if (!db) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const updateFields: Record<string, unknown> = {
    full_name: parsed.data.fullName,
    student_category: parsed.data.studentCategory,
    institution_name: parsed.data.institutionName || null,
    class_or_degree: parsed.data.classOrDegree,
    state: parsed.data.state,
    phone: parsed.data.phone || null,
    onboarding_completed: true,
  };

  if (parsed.data.studentCategory === "college") {
    if (!parsed.data.regulationId || !parsed.data.branchId || !parsed.data.currentSemester) {
      return NextResponse.json(
        { error: "Please select Regulation, Engineering Branch, and Semester." },
        { status: 400 }
      );
    }

    const { data: br } = await db
      .from("examhub_branches")
      .select("code, degree, is_active")
      .eq("id", parsed.data.branchId)
      .maybeSingle();

    if (!br || !br.is_active) {
      return NextResponse.json({ error: "Selected engineering branch is not active." }, { status: 400 });
    }

    updateFields.university = parsed.data.university || "Anna University";
    updateFields.regulation_id = parsed.data.regulationId;
    updateFields.degree = parsed.data.degree || br.degree;
    updateFields.branch_id = parsed.data.branchId;
    updateFields.current_semester = parsed.data.currentSemester;
    updateFields.class_or_degree = `${parsed.data.degree || br.degree} ${br.code} - Sem ${parsed.data.currentSemester}`;
  }

  // Note: Historical examhub_exam_attempts keep original_subject_id / original_branch_id / original_regulation_id untouched
  const { error } = await db
    .from("examhub_profiles")
    .update(updateFields)
    .eq("id", session.userId);

  if (error) {
    return NextResponse.json({ error: "Unable to update profile" }, { status: 500 });
  }

  if (parsed.data.studentCategory === "school") {
    await db.from("examhub_school_profiles").upsert(
      {
        user_id: session.userId,
        board: parsed.data.board || "CBSE",
        class_level: parsed.data.classLevel || 10,
      },
      { onConflict: "user_id" }
    );
  }

  return NextResponse.json({ success: true });
}
