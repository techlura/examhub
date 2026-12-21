import { NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { escapeCsvCell } from "@/lib/csv/questions";

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const { data: results } = await admin
    .from("examhub_exam_results")
    .select(
      "id, user_id, examination_id, total_questions, correct_count, incorrect_count, unanswered_count, total_marks, obtained_marks, percentage, time_taken_seconds, evaluated_at, examhub_examinations(title, mode)"
    )
    .order("evaluated_at", { ascending: false })
    .limit(1000);

  const userIds = Array.from(new Set((results ?? []).map((r) => r.user_id)));
  const { data: profiles } =
    userIds.length > 0
      ? await admin
          .from("examhub_profiles")
          .select("id, full_name, email, student_category")
          .in("id", userIds)
      : { data: [] };

  const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const headers = [
    "Result ID",
    "Student Name",
    "Email",
    "Category",
    "Examination",
    "Mode",
    "Obtained Marks",
    "Total Marks",
    "Percentage",
    "Correct",
    "Incorrect",
    "Unanswered",
    "Time Taken (s)",
    "Evaluated At",
  ];

  const rows = (results ?? []).map((r) => {
    const p = profMap.get(r.user_id);
    const ex = Array.isArray(r.examhub_examinations)
      ? r.examhub_examinations[0]
      : r.examhub_examinations;
    return [
      r.id,
      p?.full_name || "Student",
      p?.email || "",
      p?.student_category || "",
      ex?.title || "Examination",
      ex?.mode || "",
      r.obtained_marks,
      r.total_marks,
      r.percentage,
      r.correct_count,
      r.incorrect_count,
      r.unanswered_count,
      r.time_taken_seconds,
      r.evaluated_at,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const csv = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="techlura-examhub-results.csv"',
    },
  });
}
