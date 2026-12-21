import { NextRequest, NextResponse } from "next/server";
import { contactMessageSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`contact:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many messages submitted. Please wait before trying again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured yet. Please configure NEXT_PUBLIC_SUPABASE_URL and keys in .env.local.",
      },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database client unavailable" }, { status: 503 });
  }

  const { error } = await supabase.from("examhub_contact_messages").insert({
    full_name: parsed.data.fullName,
    email: parsed.data.email,
    student_type: parsed.data.studentType ?? null,
    message: parsed.data.message,
  });

  if (error) {
    return NextResponse.json(
      { error: "Unable to record your message right now. Please try again shortly." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, message: "Thank you. TECHLURA support has received your message." });
}
