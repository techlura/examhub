import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

const regulationSchema = z.object({
  type: z.literal("regulation"),
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(3).max(160),
  institutionScope: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
});

const branchSchema = z.object({
  type: z.literal("branch"),
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(3).max(160),
  degree: z.enum(["B.E.", "B.Tech."]),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
});

const toggleBranchSchema = z.object({
  type: z.literal("toggle_branch"),
  id: z.string().uuid(),
  isActive: z.boolean(),
});

const toggleRegulationSchema = z.object({
  type: z.literal("toggle_regulation"),
  id: z.string().uuid(),
  isActive: z.boolean(),
});

const ensureSemestersSchema = z.object({
  type: z.literal("ensure_semesters"),
  regulationId: z.string().uuid(),
  branchId: z.string().uuid(),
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

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const kind = (body as { type?: string })?.type;

  if (kind === "regulation") {
    const parsed = regulationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid regulation" }, { status: 400 });
    }
    const { data, error } = await admin
      .from("examhub_regulations")
      .insert({
        code: parsed.data.code.toUpperCase(),
        name: parsed.data.name,
        institution_scope: parsed.data.institutionScope,
        description: parsed.data.description || null,
        is_active: true,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, data });
  }

  if (kind === "branch") {
    const parsed = branchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid branch" }, { status: 400 });
    }
    const { data, error } = await admin
      .from("examhub_branches")
      .insert({
        code: parsed.data.code.toUpperCase(),
        name: parsed.data.name,
        degree: parsed.data.degree,
        description: parsed.data.description || null,
        is_active: parsed.data.isActive,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, data });
  }

  if (kind === "toggle_branch") {
    const parsed = toggleBranchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    await admin
      .from("examhub_branches")
      .update({ is_active: parsed.data.isActive })
      .eq("id", parsed.data.id);
    return NextResponse.json({ success: true });
  }

  if (kind === "toggle_regulation") {
    const parsed = toggleRegulationSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    await admin
      .from("examhub_regulations")
      .update({ is_active: parsed.data.isActive })
      .eq("id", parsed.data.id);
    return NextResponse.json({ success: true });
  }

  if (kind === "ensure_semesters") {
    const parsed = ensureSemestersSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const rows = [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({
      regulation_id: parsed.data.regulationId,
      branch_id: parsed.data.branchId,
      semester_number: sem,
      title: `Semester ${sem}`,
      is_active: true,
    }));
    await admin
      .from("examhub_semesters")
      .upsert(rows, { onConflict: "regulation_id,branch_id,semester_number" });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown operation type" }, { status: 400 });
}
