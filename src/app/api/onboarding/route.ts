import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { onboardingCategorySchema } from "@/lib/validation/schemas";
import { isSupabaseSecretConfigured } from "@/lib/env";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = onboardingCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid onboarding selection" },
      { status: 400 }
    );
  }

  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
  const meta = user.user_metadata ?? {};

  const { data: existingProfile } = await db
    .from("examhub_profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (!existingProfile) {
    await db.from("examhub_profiles").insert({
      id: user.id,
      full_name: String(meta.full_name || user.email?.split("@")[0] || "Student"),
      email: (user.email || "").toLowerCase(),
      institution_name: meta.institution_name || null,
      class_or_degree: meta.class_or_degree || null,
      state: String(meta.state || "Tamil Nadu"),
      phone: meta.phone || null,
      account_status: "active",
    });

    await db
      .from("examhub_user_roles")
      .upsert({ user_id: user.id, role: "student" }, { onConflict: "user_id,role" });

    const { data: freeProduct } = await db
      .from("examhub_products")
      .select("id")
      .eq("code", "EXAMHUB_FREE")
      .maybeSingle();

    if (freeProduct?.id) {
      await db.from("examhub_product_access").upsert(
        {
          user_id: user.id,
          product_id: freeProduct.id,
          is_active: true,
          expires_at: null,
        },
        { onConflict: "user_id,product_id" }
      );
    }
  }

  const updatePayload: Record<string, unknown> = {
    student_category: parsed.data.studentCategory,
    onboarding_completed: true,
  };

  if (parsed.data.institutionName !== undefined) {
    updatePayload.institution_name = parsed.data.institutionName || null;
  }

  if (parsed.data.studentCategory === "college") {
    if (!parsed.data.regulationId || !parsed.data.branchId || !parsed.data.currentSemester) {
      return NextResponse.json(
        { error: "Please select Regulation, Engineering Branch, and Semester." },
        { status: 400 }
      );
    }

    const { data: branchRow } = await db
      .from("examhub_branches")
      .select("id, code, degree, is_active")
      .eq("id", parsed.data.branchId)
      .maybeSingle();

    if (!branchRow || !branchRow.is_active) {
      return NextResponse.json({ error: "Selected branch is not active." }, { status: 400 });
    }

    const degree = parsed.data.degree || branchRow.degree;
    updatePayload.university = parsed.data.university || "Anna University";
    updatePayload.regulation_id = parsed.data.regulationId;
    updatePayload.degree = degree;
    updatePayload.branch_id = parsed.data.branchId;
    updatePayload.current_semester = parsed.data.currentSemester;
    updatePayload.class_or_degree = `${degree} ${branchRow.code} - Sem ${parsed.data.currentSemester}`;
  } else if (parsed.data.classOrDegree) {
    updatePayload.class_or_degree = parsed.data.classOrDegree;
  }

  const { error: updateErr } = await db
    .from("examhub_profiles")
    .update(updatePayload)
    .eq("id", user.id);

  if (updateErr) {
    return NextResponse.json({ error: "Failed to save academic profile" }, { status: 500 });
  }

  if (parsed.data.studentCategory === "school") {
    const board = parsed.data.board || "CBSE";
    const classLevel = parsed.data.classLevel || 10;

    const { error: schoolErr } = await db.from("examhub_school_profiles").upsert(
      {
        user_id: user.id,
        board,
        class_level: classLevel,
      },
      { onConflict: "user_id" }
    );

    if (schoolErr) {
      return NextResponse.json({ error: "Failed to save school preferences" }, { status: 500 });
    }
  }

  return NextResponse.json({
    success: true,
    redirectTo: parsed.data.studentCategory === "school" ? "/school" : "/dashboard",
  });
}
