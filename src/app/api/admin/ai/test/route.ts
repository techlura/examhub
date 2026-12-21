import { NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { getServerAiProviderConfig } from "@/lib/env";
import {
  AiProviderError,
  testAiProviderConnection,
} from "@/lib/ai/question-generator";

export async function GET() {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const aiConfig = getServerAiProviderConfig();
  if (!aiConfig.configured) {
    return NextResponse.json(
      {
        connected: false,
        provider: null,
        model: null,
        error:
          "No server-side AI provider key is configured. Set GEMINI_API_KEY and GEMINI_MODEL in .env.local.",
      },
      { status: 503 }
    );
  }

  try {
    const result = await testAiProviderConnection(aiConfig);
    return NextResponse.json({
      connected: result.connected,
      provider: result.provider,
      model: result.model,
      status: "connected",
    });
  } catch (err) {
    if (err instanceof AiProviderError) {
      return NextResponse.json(
        {
          connected: false,
          provider: aiConfig.provider,
          model: aiConfig.model,
          code: err.code,
          error: err.message,
        },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      {
        connected: false,
        provider: aiConfig.provider,
        model: aiConfig.model,
        error: "Unable to verify AI provider connection.",
      },
      { status: 500 }
    );
  }
}
