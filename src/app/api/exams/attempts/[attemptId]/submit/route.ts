import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { finalizeAttemptOnServer } from "@/lib/exam-engine/finalize";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const { attemptId } = await context.params;
  const session = await getCurrentSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rl = checkRateLimit(`submit-exam:${session.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many submission attempts" }, { status: 429 });
  }

  let autoSubmitted = false;
  try {
    const body = await request.json();
    autoSubmitted = Boolean(body?.autoSubmitted);
  } catch {
    autoSubmitted = false;
  }

  try {
    const { result } = await finalizeAttemptOnServer({
      attemptId,
      userId: session.userId,
      autoSubmitted,
    });
    return NextResponse.json({
      success: true,
      attemptId,
      resultId: result.id,
      redirectTo: `/results/${attemptId}`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to submit examination";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
