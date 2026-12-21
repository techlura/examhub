function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  return raw.trim().replace(/^(['"])(.*)\1$/, "$2").trim();
}

export function getPublicSupabaseEnv() {
  const url = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const publishableKey =
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return { url, publishableKey };
}

export function getSupabaseConfigIssue(): string | null {
  const { url, publishableKey } = getPublicSupabaseEnv();

  if (!url) {
    return "NEXT_PUBLIC_SUPABASE_URL is missing in .env.local.";
  }
  if (url.includes("your-project-ref")) {
    return "NEXT_PUBLIC_SUPABASE_URL in .env.local is still set to the example placeholder (https://your-project-ref.supabase.co). Replace it with your Supabase Project URL.";
  }
  if (!url.startsWith("https://")) {
    return "NEXT_PUBLIC_SUPABASE_URL must start with https://.";
  }

  if (!publishableKey) {
    return "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing in .env.local.";
  }
  if (publishableKey.includes("your-supabase")) {
    return "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local is still set to the example placeholder.";
  }
  if (publishableKey.length <= 20) {
    return "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY appears invalid or incomplete.";
  }

  return null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfigIssue() === null;
}

export function getSupabaseSecretKey(): string {
  return cleanEnvValue(process.env.SUPABASE_SECRET_KEY);
}

export function getSupabaseSecretConfigIssue(): string | null {
  const key = getSupabaseSecretKey();
  if (!key) {
    return "SUPABASE_SECRET_KEY is missing in environment configuration.";
  }
  if (key.includes("your-supabase") || key.includes("replace-with")) {
    return "SUPABASE_SECRET_KEY is still set to an example placeholder.";
  }
  if (key.startsWith("sb_publishable_")) {
    return "SUPABASE_SECRET_KEY must not be a sb_publishable_ key. Use a server-only sb_secret_ key.";
  }
  if (key.length <= 20) {
    return "SUPABASE_SECRET_KEY appears invalid or incomplete.";
  }
  if (!key.startsWith("sb_secret_") && !key.startsWith("eyJ")) {
    return "SUPABASE_SECRET_KEY must be a Supabase sb_secret_ key (or legacy JWT secret key).";
  }
  return null;
}

export function isSupabaseSecretConfigured(): boolean {
  return getSupabaseSecretConfigIssue() === null;
}

export function getTechluraUpiConfig() {
  return {
    upiId: cleanEnvValue(process.env.NEXT_PUBLIC_TECHLURA_UPI_ID) || "techlura@upi",
    upiName: cleanEnvValue(process.env.NEXT_PUBLIC_TECHLURA_UPI_NAME) || "TECHLURA",
  };
}

export function getAppUrl(): string {
  return cleanEnvValue(process.env.NEXT_PUBLIC_APP_URL) || "http://localhost:3000";
}

export interface ServerAiProviderConfig {
  configured: boolean;
  provider: "gemini" | "openai" | null;
  apiKey: string;
  model: string;
}

/**
 * Server-only AI provider configuration (NEVER expose API keys to client components).
 */
export function getServerAiProviderConfig(): ServerAiProviderConfig {
  const geminiKey = cleanEnvValue(process.env.GEMINI_API_KEY);
  if (geminiKey.length > 10 && !geminiKey.includes("your-")) {
    return {
      configured: true,
      provider: "gemini",
      apiKey: geminiKey,
      model: cleanEnvValue(process.env.GEMINI_MODEL) || "gemini-flash-lite-latest",
    };
  }

  const openAiKey = cleanEnvValue(process.env.OPENAI_API_KEY);
  if (openAiKey.length > 10 && !openAiKey.includes("your-")) {
    return {
      configured: true,
      provider: "openai",
      apiKey: openAiKey,
      model: cleanEnvValue(process.env.OPENAI_MODEL) || "gpt-4o-mini",
    };
  }

  return {
    configured: false,
    provider: null,
    apiKey: "",
    model: "",
  };
}
