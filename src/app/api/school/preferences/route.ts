import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";

const schoolPrefSchema = z.object({
  board: z.enum(["CBSE", "TN_STATE_BOARD"]),
  classLevel: z.coerce.number().int().min(6).max(12),
  preferredSubjects: z.array(z.string()).optional().default([]),
});

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = schoolPrefSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid school settings" }, { status: 400 });
  }

  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
  const { error } = await db.from("examhub_school_profiles").upsert(
    {
      user_id: user.id,
      board: parsed.data.board,
      class_level: parsed.data.classLevel,
      preferred_subjects: parsed.data.preferredSubjects,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return NextResponse.json({ error: "Unable to save school preferences" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
