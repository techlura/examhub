import { z } from "zod";

export const IMPORT_TARGET_FIELDS = [
  "subject_slug",
  "subject_code",
  "regulation_code",
  "branch_code",
  "semester_number",
  "unit_number",
  "topic_slug",
  "chapter_slug",
  "mode",
  "board",
  "class_level",
  "college_domain",
  "difficulty",
  "prompt",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "option_e",
  "option_f",
  "correct_option",
  "explanation",
  "marks",
  "negative_marks",
  "source_type",
  "exam_year",
  "exam_session",
  "verification_status",
] as const;

export type ImportTargetField = (typeof IMPORT_TARGET_FIELDS)[number];

export interface ParsedCsvQuestionRow {
  rowNumber: number;
  subjectSlug?: string;
  subjectCode?: string;
  regulationCode?: string;
  branchCode?: string;
  semesterNumber?: number | null;
  unitNumber?: number | null;
  topicSlug?: string;
  chapterSlug?: string;
  mode: "school" | "college";
  board?: "CBSE" | "TN_STATE_BOARD" | "ALL" | null;
  classLevel?: number | null;
  collegeDomain?: "aptitude" | "programming" | "placement" | null;
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  optionE?: string;
  optionF?: string;
  correctOption: "A" | "B" | "C" | "D" | "E" | "F";
  explanation: string;
  marks: number;
  negativeMarks: number;
  sourceType: "original" | "previous_year";
  examYear?: number | null;
  examSession?: string | null;
  verificationStatus?: "verified" | "pending_verification" | null;
}

const HEADER_ALIASES: Record<string, ImportTargetField> = {
  subject_slug: "subject_slug",
  subjectslug: "subject_slug",
  subject_code: "subject_code",
  subjectcode: "subject_code",
  code: "subject_code",
  regulation_code: "regulation_code",
  regulation: "regulation_code",
  reg: "regulation_code",
  branch_code: "branch_code",
  branch: "branch_code",
  semester_number: "semester_number",
  semester: "semester_number",
  sem: "semester_number",
  unit_number: "unit_number",
  unit: "unit_number",
  topic_slug: "topic_slug",
  topic: "topic_slug",
  chapter_slug: "chapter_slug",
  chapter: "chapter_slug",
  mode: "mode",
  board: "board",
  class_level: "class_level",
  class: "class_level",
  college_domain: "college_domain",
  domain: "college_domain",
  category: "college_domain",
  difficulty: "difficulty",
  level: "difficulty",
  prompt: "prompt",
  question: "prompt",
  question_text: "prompt",
  option_a: "option_a",
  optiona: "option_a",
  a: "option_a",
  option_b: "option_b",
  optionb: "option_b",
  b: "option_b",
  option_c: "option_c",
  optionc: "option_c",
  c: "option_c",
  option_d: "option_d",
  optiond: "option_d",
  d: "option_d",
  option_e: "option_e",
  optione: "option_e",
  e: "option_e",
  option_f: "option_f",
  optionf: "option_f",
  f: "option_f",
  correct_option: "correct_option",
  correct: "correct_option",
  ans: "correct_option",
  answer: "correct_option",
  correct_answer: "correct_option",
  explanation: "explanation",
  solution: "explanation",
  marks: "marks",
  negative_marks: "negative_marks",
  negative: "negative_marks",
  source_type: "source_type",
  source: "source_type",
  exam_year: "exam_year",
  year: "exam_year",
  exam_session: "exam_session",
  session: "exam_session",
  verification_status: "verification_status",
  verified: "verification_status",
};

const importRowSchema = z.object({
  subject_slug: z.string().trim().optional().default(""),
  subject_code: z.string().trim().optional().default(""),
  regulation_code: z.string().trim().optional().default(""),
  branch_code: z.string().trim().optional().default(""),
  semester_number: z.string().trim().optional().default(""),
  unit_number: z.string().trim().optional().default(""),
  topic_slug: z.string().trim().optional().default(""),
  chapter_slug: z.string().trim().optional().default(""),
  mode: z.enum(["school", "college"]).default("college"),
  board: z.enum(["CBSE", "TN_STATE_BOARD", "ALL", ""]).optional().default(""),
  class_level: z.string().trim().optional().default(""),
  college_domain: z.enum(["aptitude", "programming", "placement", ""]).optional().default(""),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  prompt: z.string().trim().min(5, "Question prompt must be at least 5 characters"),
  option_a: z.string().trim().min(1, "Option A is required"),
  option_b: z.string().trim().min(1, "Option B is required"),
  option_c: z.string().trim().min(1, "Option C is required"),
  option_d: z.string().trim().min(1, "Option D is required"),
  option_e: z.string().trim().optional().default(""),
  option_f: z.string().trim().optional().default(""),
  correct_option: z.enum(["A", "B", "C", "D", "E", "F"]),
  explanation: z.string().trim().min(2, "Explanation is required"),
  marks: z.coerce.number().positive().max(20).default(1),
  negative_marks: z.coerce.number().min(0).max(10).default(0),
  source_type: z.enum(["original", "previous_year"]).default("original"),
  exam_year: z.string().trim().optional().default(""),
  exam_session: z.string().trim().optional().default(""),
  verification_status: z
    .enum(["verified", "pending_verification", ""])
    .optional()
    .default(""),
});

export function normalizePromptForHash(prompt: string): string {
  return prompt.toLowerCase().replace(/\s+/g, " ").trim();
}

export function autoDetectColumnMapping(sourceHeaders: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const rawHeader of sourceHeaders) {
    const clean = rawHeader.trim().toLowerCase().replace(/[\s\-]+/g, "_");
    const compact = clean.replace(/_/g, "");
    const target = HEADER_ALIASES[clean] ?? HEADER_ALIASES[compact];
    if (target) {
      mapping[rawHeader] = target;
    }
  }
  return mapping;
}

export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseCsvMatrix(csvText: string): {
  headers: string[];
  rows: string[][];
} {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = parseCsvLine(lines[0]);
  const rows = lines.slice(1).map((line) => parseCsvLine(line));
  return { headers, rows };
}

export function parseQuestionMatrix(
  sourceHeaders: string[],
  dataRows: Array<Array<unknown>>,
  columnMapping?: Record<string, string>,
  options?: { allowContextSubjectFallback?: boolean }
): {
  validRows: ParsedCsvQuestionRow[];
  errors: string[];
  duplicateRowsInFile: number[];
  detectedMapping: Record<string, string>;
} {
  if (sourceHeaders.length === 0 || dataRows.length === 0) {
    return {
      validRows: [],
      errors: ["File must contain a header row and at least one data row."],
      duplicateRowsInFile: [],
      detectedMapping: {},
    };
  }

  const detectedMapping =
    columnMapping && Object.keys(columnMapping).length > 0
      ? columnMapping
      : autoDetectColumnMapping(sourceHeaders);

  const mappedTargets = new Set(Object.values(detectedMapping).filter(Boolean));
  const requiredCore = [
    "prompt",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "correct_option",
    "explanation",
  ];
  const missingCore = requiredCore.filter((f) => !mappedTargets.has(f));
  if (
    !options?.allowContextSubjectFallback &&
    !mappedTargets.has("subject_slug") &&
    !mappedTargets.has("subject_code")
  ) {
    missingCore.unshift("subject_slug or subject_code");
  }

  if (missingCore.length > 0) {
    return {
      validRows: [],
      errors: [`Missing required column mapping: ${missingCore.join(", ")}`],
      duplicateRowsInFile: [],
      detectedMapping,
    };
  }

  const validRows: ParsedCsvQuestionRow[] = [];
  const errors: string[] = [];
  const duplicateRowsInFile: number[] = [];
  const seenPrompts = new Set<string>();

  for (let i = 0; i < dataRows.length; i++) {
    const rawValues = dataRows[i];
    const rowNumber = i + 2;
    const isEmptyRow = rawValues.every((v) => String(v ?? "").trim() === "");
    if (isEmptyRow) continue;

    const record: Record<string, string> = {};
    sourceHeaders.forEach((header, idx) => {
      const target = detectedMapping[header];
      if (target) {
        record[target] = String(rawValues[idx] ?? "").trim();
      }
    });

    if (record.correct_option) {
      record.correct_option = record.correct_option.toUpperCase();
    }
    if (record.difficulty) {
      record.difficulty = record.difficulty.toLowerCase();
    }
    if (record.mode) {
      record.mode = record.mode.toLowerCase();
    }
    if (record.source_type) {
      record.source_type = record.source_type.toLowerCase();
    }
    if (record.verification_status) {
      record.verification_status = record.verification_status.toLowerCase();
    }
    if (record.marks === "") delete record.marks;
    if (record.negative_marks === "") delete record.negative_marks;
    if (record.difficulty === "") delete record.difficulty;
    if (record.mode === "") delete record.mode;
    if (record.source_type === "") delete record.source_type;

    const parsed = importRowSchema.safeParse(record);
    if (!parsed.success) {
      errors.push(
        `Row ${rowNumber}: ${parsed.error.issues
          .map((iss) => `${iss.path.join(".")}: ${iss.message}`)
          .join("; ")}`
      );
      continue;
    }

    const d = parsed.data;
    if (!options?.allowContextSubjectFallback && !d.subject_slug && !d.subject_code) {
      errors.push(`Row ${rowNumber}: subject_slug or subject_code is required.`);
      continue;
    }

    if (d.correct_option === "E" && !d.option_e) {
      errors.push(`Row ${rowNumber}: correct_option is E, but option_e is empty.`);
      continue;
    }
    if (d.correct_option === "F" && !d.option_f) {
      errors.push(`Row ${rowNumber}: correct_option is F, but option_f is empty.`);
      continue;
    }

    const classNum = d.class_level ? Number(d.class_level) : null;
    if (classNum !== null && (Number.isNaN(classNum) || classNum < 6 || classNum > 12)) {
      errors.push(`Row ${rowNumber}: class_level must be between 6 and 12.`);
      continue;
    }

    const semNum = d.semester_number ? Number(d.semester_number) : null;
    if (semNum !== null && (Number.isNaN(semNum) || semNum < 1 || semNum > 8)) {
      errors.push(`Row ${rowNumber}: semester_number must be between 1 and 8.`);
      continue;
    }

    const unitNum = d.unit_number ? Number(d.unit_number) : null;
    if (unitNum !== null && (Number.isNaN(unitNum) || unitNum < 1 || unitNum > 10)) {
      errors.push(`Row ${rowNumber}: unit_number must be between 1 and 10.`);
      continue;
    }

    const examYearNum = d.exam_year ? Number(d.exam_year) : null;
    if (examYearNum !== null && (Number.isNaN(examYearNum) || examYearNum < 1990 || examYearNum > 2100)) {
      errors.push(`Row ${rowNumber}: exam_year must be a valid 4-digit year.`);
      continue;
    }

    const normPrompt = normalizePromptForHash(d.prompt);
    if (seenPrompts.has(normPrompt)) {
      duplicateRowsInFile.push(rowNumber);
      errors.push(`Row ${rowNumber}: duplicate question prompt found within the uploaded file.`);
      continue;
    }
    seenPrompts.add(normPrompt);

    validRows.push({
      rowNumber,
      subjectSlug: d.subject_slug || undefined,
      subjectCode: d.subject_code ? d.subject_code.toUpperCase() : undefined,
      regulationCode: d.regulation_code ? d.regulation_code.toUpperCase() : undefined,
      branchCode: d.branch_code ? d.branch_code.toUpperCase() : undefined,
      semesterNumber: semNum,
      unitNumber: unitNum,
      topicSlug: d.topic_slug || undefined,
      chapterSlug: d.chapter_slug || undefined,
      mode: d.mode,
      board: d.board ? (d.board as "CBSE" | "TN_STATE_BOARD" | "ALL") : null,
      classLevel: classNum,
      collegeDomain: d.college_domain
        ? (d.college_domain as "aptitude" | "programming" | "placement")
        : null,
      difficulty: d.difficulty,
      prompt: d.prompt,
      optionA: d.option_a,
      optionB: d.option_b,
      optionC: d.option_c,
      optionD: d.option_d,
      optionE: d.option_e || undefined,
      optionF: d.option_f || undefined,
      correctOption: d.correct_option,
      explanation: d.explanation,
      marks: d.marks,
      negativeMarks: d.negative_marks,
      sourceType: d.source_type,
      examYear: examYearNum,
      examSession: d.exam_session || null,
      verificationStatus: d.verification_status
        ? (d.verification_status as "verified" | "pending_verification")
        : null,
    });
  }

  return { validRows, errors, duplicateRowsInFile, detectedMapping };
}

export function parseQuestionsCsv(
  csvText: string,
  columnMapping?: Record<string, string>,
  options?: { allowContextSubjectFallback?: boolean }
): {
  validRows: ParsedCsvQuestionRow[];
  errors: string[];
  duplicateRowsInFile: number[];
  detectedMapping: Record<string, string>;
} {
  const { headers, rows } = parseCsvMatrix(csvText);
  return parseQuestionMatrix(headers, rows, columnMapping, options);
}

/**
 * Neutralizes CSV formula injection (=, +, -, @) and escapes quotes.
 */
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
