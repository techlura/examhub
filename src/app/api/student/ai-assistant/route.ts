import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { getServerAiProviderConfig } from "@/lib/env";
import {
  AiProviderError,
  generateGroundedStudyAssistantJson,
} from "@/lib/ai/question-generator";
import { aiAssistantRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { logServerEvent } from "@/lib/logging/logger";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  if (session.profile?.account_status === "suspended") {
    return NextResponse.json({ error: "Account suspended" }, { status: 403 });
  }

  // Respect free vs paid rate quotas cleanly while preventing abuse
  const hourlyLimit =
    session.entitlements.hasActivePro || session.entitlements.hasActivePlacement || session.isAdmin
      ? 30
      : 6;
  const rl = checkRateLimit(`ai-assistant:${session.userId}`, hourlyLimit, 3_600_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: session.entitlements.hasActivePro
          ? `Assistant quota reached. Try again in ${rl.retryAfterSeconds}s.`
          : `Free plan AI assistant limit reached (6 requests/hour). Upgrade your plan or retry in ${rl.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  const aiConfig = getServerAiProviderConfig();
  if (!aiConfig.configured) {
    return NextResponse.json(
      {
        error:
          "AI Learning Assistant requires a server-side GEMINI_API_KEY or OPENAI_API_KEY configuration.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = aiAssistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid assistant request" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const d = parsed.data;
  const contextLines: string[] = [];

  if (d.mode === "explain_question" || d.mode === "explain_mistake") {
    if (!d.questionId) {
      return NextResponse.json({ error: "questionId is required" }, { status: 400 });
    }

    // CRITICAL SECURITY GUARD: Never explain a question before the student has submitted an attempt containing it
    if (!session.isAdmin) {
      const { data: finalized } = await admin
        .from("examhub_exam_attempts")
        .select("id")
        .eq("user_id", session.userId)
        .in("status", ["submitted", "auto_submitted"])
        .contains("question_order", [d.questionId])
        .limit(1);

      if (!finalized || finalized.length === 0) {
        return NextResponse.json(
          {
            error:
              "AI explanations are unlocked only after submitting an examination containing this question.",
          },
          { status: 403 }
        );
      }
    }

    const [{ data: q }, { data: opts }] = await Promise.all([
      admin
        .from("examhub_questions")
        .select("id, prompt, explanation, answer_text, solution_steps, verification_status, is_published, examhub_subjects(name, subject_code)")
        .eq("id", d.questionId)
        .maybeSingle(),
      admin
        .from("examhub_question_options")
        .select("id, option_label, option_text, is_correct")
        .eq("question_id", d.questionId)
        .order("sort_order", { ascending: true }),
    ]);

    if (!q || (!session.isAdmin && q.verification_status !== "verified" && q.verification_status !== "approved")) {
      return NextResponse.json({ error: "Approved question context not found" }, { status: 404 });
    }

    const subj = Array.isArray(q.examhub_subjects) ? q.examhub_subjects[0] : q.examhub_subjects;
    const correctOpt = (opts ?? []).find((o) => o.is_correct);
    const chosenOpt = d.selectedOptionId
      ? (opts ?? []).find((o) => o.id === d.selectedOptionId)
      : null;

    contextLines.push(
      `Subject: ${subj?.subject_code ? `${subj.subject_code} ` : ""}${subj?.name || "Engineering"}`,
      `Question: ${q.prompt}`,
      `Official Correct Answer: ${
        correctOpt ? `${correctOpt.option_label}. ${correctOpt.option_text}` : q.answer_text || "See explanation"
      }`,
      `Verified Explanation: ${q.explanation}`,
      q.solution_steps ? `Solution Steps: ${q.solution_steps}` : "",
      d.mode === "explain_mistake" && chosenOpt
        ? `Student Selected Incorrect Option: ${chosenOpt.option_label}. ${chosenOpt.option_text}. Explain clearly why this choice is wrong and why the correct option is right.`
        : "Explain the underlying concept clearly step-by-step for an Anna University student."
    );
  } else if (d.mode === "study_concept") {
    if (d.subjectId) {
      const { data: subj } = await admin
        .from("examhub_subjects")
        .select("name, subject_code, branch_id, verification_status")
        .eq("id", d.subjectId)
        .maybeSingle();

      if (!subj) {
        return NextResponse.json({ error: "Subject not found" }, { status: 404 });
      }
      if (
        subj.branch_id &&
        !session.isAdmin &&
        session.profile?.branch_id !== subj.branch_id
      ) {
        return NextResponse.json(
          { error: "Subject belongs to a different engineering branch" },
          { status: 403 }
        );
      }
      contextLines.push(
        `Verified Syllabus Subject: ${subj.subject_code ? `${subj.subject_code} ` : ""}${subj.name}`,
        `Focus Topic: ${d.topicTitle || subj.name}`,
        `Provide a crisp, clear conceptual study summary aligned strictly to this subject.`
      );
    } else {
      contextLines.push(
        `Topic: ${d.topicTitle || "Engineering Fundamentals"}`,
        `Provide a simple, clear study explanation with practical intuition.`
      );
    }
  } else {
    // suggest_revision based on actual finalized performance
    const { data: recentResults } = await admin
      .from("examhub_exam_results")
      .select("percentage, correct_count, incorrect_count, topic_breakdown")
      .eq("user_id", session.userId)
      .order("evaluated_at", { ascending: false })
      .limit(10);

    const summaryText =
      recentResults && recentResults.length > 0
        ? JSON.stringify(recentResults.slice(0, 5))
        : "No tests attempted yet.";

    contextLines.push(
      `Student Branch/Category: ${session.branch?.code || session.profile?.student_category || "Student"}`,
      `Recent Performance Summary (real DB metrics): ${summaryText}`,
      `Suggest practical revision priorities grounded ONLY in the subjects shown above.`
    );
  }

  const promptText = [
    `You are the TECHLURA ExamHub AI Study Assistant.`,
    `Always separate AI-generated study guidance from official Anna University material.`,
    `Never claim to know secret or official future exam papers.`,
    `Return ONLY valid JSON with shape: { "explanation": string, "keyTakeaways": string[], "suggestedRevisionStep": string }.`,
    ``,
    ...contextLines.filter(Boolean),
  ].join("\n");

  try {
    const reply = await generateGroundedStudyAssistantJson(aiConfig, promptText);
    return NextResponse.json({
      success: true,
      disclaimer:
        "AI-Generated Study Support: Use this explanation for concept clarity alongside verified official Anna University syllabus material.",
      ...reply,
    });
  } catch (err) {
    logServerEvent({
      level: "error",
      category: "ai",
      message: err instanceof Error ? err.message : "AI Learning Assistant failure",
      context: { mode: d.mode },
    });
    if (err instanceof AiProviderError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Could not generate study explanation" }, { status: 500 });
  }
}
