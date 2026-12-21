import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { status: "degraded", service: "techlura-examhub", timestamp },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { status: "degraded", service: "techlura-examhub", timestamp },
        { status: 503 }
      );
    }

    const { error } = await supabase
      .from("examhub_plans")
      .select("id", { count: "exact", head: true })
      .limit(1);

    if (error) {
      return NextResponse.json(
        { status: "degraded", service: "techlura-examhub", timestamp },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { status: "ok", service: "techlura-examhub", timestamp },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { status: "degraded", service: "techlura-examhub", timestamp },
      { status: 503 }
    );
  }
}
