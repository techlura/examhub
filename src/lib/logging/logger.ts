export type LogLevel = "info" | "warn" | "error";

export type LogCategory =
  | "api"
  | "auth"
  | "payment"
  | "subscription"
  | "ai"
  | "database"
  | "cron";

const SENSITIVE_KEY_PATTERN =
  /(password|secret|key|token|authorization|cookie|proof|email|phone)/i;

export function redactSensitiveString(input: string): string {
  return input
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_GEMINI_KEY]")
    .replace(/sk-[0-9A-Za-z_-]{16,}/g, "[REDACTED_API_KEY]")
    .replace(/eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z._-]+/g, "[REDACTED_JWT]")
    .replace(/sb_(?:publishable|secret)_[0-9A-Za-z_-]+/g, "[REDACTED_SUPABASE_KEY]");
}

export function sanitizeLogContext(
  context?: Record<string, unknown>
): Record<string, unknown> | undefined {
  if (!context) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(context)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      cleaned[k] = "[REDACTED]";
      continue;
    }
    if (typeof v === "string") {
      cleaned[k] = redactSensitiveString(v);
    } else if (typeof v === "number" || typeof v === "boolean" || v === null) {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

/**
 * Structured production logger that strips credentials, tokens, screenshots,
 * passwords, emails, and phones from log entries.
 */
export function logServerEvent(params: {
  level: LogLevel;
  category: LogCategory;
  message: string;
  context?: Record<string, unknown>;
}) {
  const entry = {
    ts: new Date().toISOString(),
    level: params.level,
    category: params.category,
    message: redactSensitiveString(params.message),
    context: sanitizeLogContext(params.context),
  };

  if (params.level === "error") {
    console.error(JSON.stringify(entry));
  } else if (params.level === "warn") {
    console.warn(JSON.stringify(entry));
  } else {
    console.info(JSON.stringify(entry));
  }
}
