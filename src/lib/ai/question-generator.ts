import crypto from "node:crypto";
import { z } from "zod";
import type { ServerAiProviderConfig } from "../env";
import { normalizePromptForHash } from "../csv/questions";

export const AI_QUESTION_TYPES = [
  "mcq_single",
  "numerical",
  "programming",
  "short_answer",
  "descriptive",
] as const;

export type AiQuestionType = (typeof AI_QUESTION_TYPES)[number];

export type AiErrorCode =
  | "missing_key"
  | "invalid_key"
  | "rate_limit"
  | "model_not_found"
  | "empty_response"
  | "invalid_response"
  | "timeout"
  | "upstream_error";

export class AiProviderError extends Error {
  statusCode: number;
  code: AiErrorCode;

  constructor(message: string, statusCode: number, code: AiErrorCode) {
    super(message);
    this.name = "AiProviderError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface SyllabusContextForAi {
  regulationCode: string;
  regulationName: string;
  branchCode: string;
  branchName: string;
  semesterNumber: number;
  subjectCode: string;
  subjectName: string;
  unitNumber: number;
  unitTitle: string;
  topicsSummary: string;
  importantConcepts: string;
  importantFormulas: string;
  topicTitle?: string | null;
  topicSubtopics?: string | null;
}

export interface GenerateQuestionsInput {
  context: SyllabusContextForAi;
  questionType: AiQuestionType;
  difficulty: "easy" | "medium" | "hard";
  count: number;
}

export const generatedOptionSchema = z.object({
  optionLabel: z.string().trim().min(1).max(4),
  optionText: z.string().trim().min(1).max(1000),
  isCorrect: z.boolean(),
});

export const generatedQuestionSchema = z.object({
  prompt: z.string().trim().min(8).max(4000),
  options: z.array(generatedOptionSchema).optional().default([]),
  answerText: z.string().trim().max(4000).optional().default(""),
  explanation: z.string().trim().min(5).max(4000),
  solutionSteps: z.string().trim().max(4000).optional().default(""),
  marks: z.coerce.number().positive().max(20).default(1),
  negativeMarks: z.coerce.number().min(0).max(10).default(0),
});

export type ValidatedGeneratedQuestion = z.infer<typeof generatedQuestionSchema>;

export function sanitizeSecretFromText(text: string, secret: string): string {
  if (!secret || secret.length < 6) return text;
  return text.split(secret).join("[REDACTED]");
}

function mapProviderHttpError(
  provider: "gemini" | "openai",
  status: number,
  rawBody: string,
  secret: string
): AiProviderError {
  const safeBody = sanitizeSecretFromText(rawBody, secret);
  const lower = safeBody.toLowerCase();

  if (status === 401 || status === 403 || lower.includes("api_key_invalid") || lower.includes("api key not valid")) {
    return new AiProviderError(
      `${provider === "gemini" ? "Gemini" : "OpenAI"} API authentication failed. Verify your server API key in .env.local.`,
      401,
      "invalid_key"
    );
  }
  if (status === 429 || lower.includes("resource_exhausted") || lower.includes("rate limit")) {
    return new AiProviderError(
      `${provider === "gemini" ? "Gemini" : "OpenAI"} API rate limit reached. Wait briefly and try again.`,
      429,
      "rate_limit"
    );
  }
  if (status === 404 || (lower.includes("model") && lower.includes("not found"))) {
    return new AiProviderError(
      `Configured ${provider === "gemini" ? "Gemini" : "OpenAI"} model was not found or is unsupported. Check GEMINI_MODEL in .env.local.`,
      404,
      "model_not_found"
    );
  }
  if (status === 503 || lower.includes("unavailable") || lower.includes("high demand")) {
    return new AiProviderError(
      `${provider === "gemini" ? "Gemini" : "OpenAI"} AI service is temporarily experiencing high demand. Please try again in a moment.`,
      503,
      "upstream_error"
    );
  }
  return new AiProviderError(
    `${provider === "gemini" ? "Gemini" : "OpenAI"} API request failed (HTTP ${status}).`,
    502,
    "upstream_error"
  );
}

export function validateGeneratedBatch(
  rawItems: unknown[],
  questionType: AiQuestionType,
  existingHashes: Set<string> = new Set()
): { valid: ValidatedGeneratedQuestion[]; errors: string[] } {
  const valid: ValidatedGeneratedQuestion[] = [];
  const errors: string[] = [];
  const batchHashes = new Set<string>();

  rawItems.forEach((item, idx) => {
    const parsed = generatedQuestionSchema.safeParse(item);
    if (!parsed.success) {
      errors.push(
        `Generated item #${idx + 1} invalid: ${parsed.error.issues[0]?.message || "schema mismatch"}`
      );
      return;
    }

    const q = parsed.data;
    if (questionType === "mcq_single") {
      if (q.options.length < 4) {
        errors.push(`Generated MCQ #${idx + 1} must provide at least 4 answer options.`);
        return;
      }
      if (q.options.filter((o) => o.isCorrect).length !== 1) {
        errors.push(`Generated MCQ #${idx + 1} must mark exactly one correct option.`);
        return;
      }
    } else if (!q.answerText.trim()) {
      errors.push(`Generated ${questionType} #${idx + 1} must include a model answerText.`);
      return;
    }

    const norm = normalizePromptForHash(q.prompt);
    const sha = crypto.createHash("sha256").update(norm).digest("hex");
    if (
      existingHashes.has(norm) ||
      existingHashes.has(sha) ||
      batchHashes.has(sha)
    ) {
      errors.push(`Generated item #${idx + 1} skipped as duplicate prompt.`);
      return;
    }
    batchHashes.add(sha);
    valid.push(q);
  });

  return { valid, errors };
}

export function buildSyllabusGenerationPrompt(input: GenerateQuestionsInput): string {
  const { context, questionType, difficulty, count } = input;
  const typeInstruction =
    questionType === "mcq_single"
      ? `Generate Single-Correct MCQs. Each item MUST include "options" with 4 distinct items labeled A, B, C, D and exactly one with "isCorrect": true.`
      : `Generate "${questionType}" questions. Set "options" to [] and provide a thorough expected answer in "answerText" plus step-by-step reasoning in "solutionSteps".`;

  return [
    `You are an Anna University B.E./B.Tech. engineering question author.`,
    `Generate exactly ${count} ${difficulty.toUpperCase()} "${questionType}" examination question(s) strictly grounded ONLY in the syllabus context below.`,
    `CRITICAL RULES:`,
    `1. Do NOT invent unverified syllabus topics or claim any question is an official previous-year Anna University exam question.`,
    `2. Use clear, student-friendly academic English.`,
    `3. Every question must be self-contained, accurate, and distinct from the others.`,
    `4. ${typeInstruction}`,
    `5. Return ONLY valid JSON with shape: { "questions": [ { "prompt": string, "options": [{ "optionLabel": "A"|"B"|"C"|"D", "optionText": string, "isCorrect": boolean }], "answerText": string, "explanation": string, "solutionSteps": string, "marks": number, "negativeMarks": number } ] }.`,
    ``,
    `SYLLABUS CONTEXT:`,
    `Regulation: ${context.regulationCode} (${context.regulationName})`,
    `Branch: ${context.branchCode} (${context.branchName}) • Semester ${context.semesterNumber}`,
    `Subject: ${context.subjectCode} - ${context.subjectName}`,
    `Unit ${context.unitNumber}: ${context.unitTitle}`,
    context.topicsSummary ? `Unit Topics: ${context.topicsSummary}` : "",
    context.importantConcepts ? `Key Concepts: ${context.importantConcepts}` : "",
    context.importantFormulas ? `Key Formulas: ${context.importantFormulas}` : "",
    context.topicTitle ? `Focused Topic: ${context.topicTitle}` : "",
    context.topicSubtopics ? `Subtopics: ${context.topicSubtopics}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function extractJsonArrayFromText(rawText: string): unknown[] {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  if (!cleaned) {
    throw new AiProviderError("AI provider returned an empty response.", 502, "empty_response");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new AiProviderError(
      "AI provider returned an invalid JSON response format. Please try again.",
      502,
      "invalid_response"
    );
  }

  if (Array.isArray(parsed)) return parsed;
  if (
    parsed &&
    typeof parsed === "object" &&
    "questions" in parsed &&
    Array.isArray((parsed as { questions?: unknown }).questions)
  ) {
    return (parsed as { questions: unknown[] }).questions;
  }

  throw new AiProviderError(
    "AI provider response did not include a 'questions' list.",
    502,
    "invalid_response"
  );
}

const GEMINI_FALLBACK_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
] as const;

async function callGeminiOnce(
  apiKey: string,
  model: string,
  promptText: string,
  signal: AbortSignal,
  triedModels: Set<string> = new Set()
): Promise<{ text: string; modelUsed: string }> {
  triedModels.add(model);
  // Pass API key strictly via x-goog-api-key header (never in URL query string)
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    signal,
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: promptText }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.4,
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    const safeBody = sanitizeSecretFromText(errBody, apiKey);
    const isDeprecated =
      res.status === 404 && safeBody.toLowerCase().includes("no longer available to new users");
    if (isDeprecated || res.status === 503) {
      const nextModel = GEMINI_FALLBACK_MODELS.find((m) => !triedModels.has(m));
      if (nextModel) {
        return callGeminiOnce(apiKey, nextModel, promptText, signal, triedModels);
      }
    }
    throw mapProviderHttpError("gemini", res.status, safeBody, apiKey);
  }

  const payload = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return {
    text: payload.candidates?.[0]?.content?.parts?.[0]?.text || "",
    modelUsed: model,
  };
}

async function callProviderRawText(
  config: ServerAiProviderConfig,
  promptText: string,
  timeoutMs: number
): Promise<{ text: string; modelUsed: string }> {
  if (!config.configured || !config.provider || !config.apiKey) {
    throw new AiProviderError(
      "No AI provider API key is configured. Set GEMINI_API_KEY or OPENAI_API_KEY in .env.local on the server.",
      503,
      "missing_key"
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (config.provider === "gemini") {
      return await callGeminiOnce(config.apiKey, config.model, promptText, controller.signal);
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        response_format: { type: "json_object" },
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content:
              "You output strictly valid JSON containing Anna University syllabus-aligned engineering questions.",
          },
          { role: "user", content: promptText },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw mapProviderHttpError("openai", res.status, errBody, config.apiKey);
    }

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return {
      text: payload.choices?.[0]?.message?.content || "",
      modelUsed: config.model,
    };
  } catch (err) {
    if (err instanceof AiProviderError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AiProviderError(
        "AI provider request timed out. Please retry with fewer questions.",
        504,
        "timeout"
      );
    }
    const safeMsg = sanitizeSecretFromText(
      err instanceof Error ? err.message : "Network error reaching AI provider",
      config.apiKey
    );
    throw new AiProviderError(safeMsg, 502, "upstream_error");
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Minimal, non-destructive live AI connection test (does NOT save anything to database).
 */
export async function testAiProviderConnection(config: ServerAiProviderConfig): Promise<{
  connected: boolean;
  provider: "gemini" | "openai";
  model: string;
}> {
  const { text, modelUsed } = await callProviderRawText(
    config,
    'Respond with exact JSON: {"ok": true, "service": "TECHLURA ExamHub"}',
    15000
  );
  if (!text.trim()) {
    throw new AiProviderError(
      "AI provider returned an empty response during connection check.",
      502,
      "empty_response"
    );
  }
  return {
    connected: true,
    provider: config.provider!,
    model: modelUsed,
  };
}

/**
 * Generates a structured JSON study-assistant response strictly grounded in verified syllabus/approved question context.
 */
export async function generateGroundedStudyAssistantJson(
  config: ServerAiProviderConfig,
  promptText: string
): Promise<{
  explanation: string;
  keyTakeaways: string[];
  suggestedRevisionStep: string;
  provider: "gemini" | "openai";
  model: string;
}> {
  const { text, modelUsed } = await callProviderRawText(config, promptText, 25000);
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  if (!cleaned) {
    throw new AiProviderError("AI assistant returned an empty response.", 502, "empty_response");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new AiProviderError(
      "AI assistant returned an invalid JSON format. Please try again.",
      502,
      "invalid_response"
    );
  }

  const schema = z.object({
    explanation: z.string().trim().min(10).max(3000),
    keyTakeaways: z.array(z.string().trim().min(2).max(400)).min(1).max(6),
    suggestedRevisionStep: z.string().trim().min(5).max(500),
  });
  const checked = schema.safeParse(parsed);
  if (!checked.success) {
    throw new AiProviderError(
      "AI assistant output did not match expected structured format.",
      502,
      "invalid_response"
    );
  }

  return {
    ...checked.data,
    provider: config.provider!,
    model: modelUsed,
  };
}

export async function generateQuestionsWithAiProvider(
  config: ServerAiProviderConfig,
  input: GenerateQuestionsInput,
  existingHashes: Set<string> = new Set()
): Promise<{
  questions: ValidatedGeneratedQuestion[];
  warnings: string[];
  provider: "gemini" | "openai";
  model: string;
}> {
  const promptText = buildSyllabusGenerationPrompt(input);
  const { text: rawOutputText, modelUsed } = await callProviderRawText(config, promptText, 30000);

  if (!rawOutputText.trim()) {
    throw new AiProviderError("AI provider returned an empty response.", 502, "empty_response");
  }

  const rawItems = extractJsonArrayFromText(rawOutputText);
  if (rawItems.length === 0) {
    throw new AiProviderError(
      "AI provider returned zero questions. Try adjusting topic notes or difficulty.",
      502,
      "empty_response"
    );
  }

  const { valid, errors } = validateGeneratedBatch(rawItems, input.questionType, existingHashes);

  if (valid.length === 0) {
    throw new AiProviderError(
      errors[0] || "AI output did not produce any valid non-duplicate questions.",
      422,
      "invalid_response"
    );
  }

  return {
    questions: valid,
    warnings: errors,
    provider: config.provider!,
    model: modelUsed,
  };
}
