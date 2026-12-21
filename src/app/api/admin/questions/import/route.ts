import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { readSheet } from "read-excel-file/node";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  normalizePromptForHash,
  parseQuestionMatrix,
  parseQuestionsCsv,
  type ParsedCsvQuestionRow,
} from "@/lib/csv/questions";
import { checkRateLimit } from "@/lib/security/rate-limit";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const rl = checkRateLimit(`csv-import:${session.userId}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit reached for bulk imports" }, { status: 429 });
  }

  let parsedResult: {
    validRows: ParsedCsvQuestionRow[];
    errors: string[];
    duplicateRowsInFile: number[];
  };
  let defaultSubjectId: string | null = null;
  let defaultUnitId: string | null = null;
  let defaultTopicId: string | null = null;
  let importFormat: "csv" | "xlsx" = "csv";

  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    const mappingRaw = String(formData.get("columnMapping") || "").trim();
    defaultSubjectId = String(formData.get("defaultSubjectId") || "").trim() || null;
    defaultUnitId = String(formData.get("defaultUnitId") || "").trim() || null;
    defaultTopicId = String(formData.get("defaultTopicId") || "").trim() || null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Upload a .csv or .xlsx file" }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_IMPORT_BYTES) {
      return NextResponse.json({ error: "Import file must be <= 5 MB" }, { status: 400 });
    }

    let columnMapping: Record<string, string> | undefined;
    if (mappingRaw) {
      try {
        columnMapping = JSON.parse(mappingRaw);
      } catch {
        return NextResponse.json({ error: "Invalid columnMapping JSON" }, { status: 400 });
      }
    }

    const fileName = file.name.toLowerCase();
    if (
      fileName.endsWith(".xlsx") ||
      file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ) {
      importFormat = "xlsx";
      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const sheetRows = await readSheet(buffer);
        if (!sheetRows || sheetRows.length < 2) {
          return NextResponse.json(
            { error: "Excel sheet must include a header row and at least one data row." },
            { status: 400 }
          );
        }
        const headers = sheetRows[0].map((cell) => String(cell ?? "").trim());
        const dataRows = sheetRows.slice(1);
        parsedResult = parseQuestionMatrix(headers, dataRows, columnMapping, {
          allowContextSubjectFallback: Boolean(defaultSubjectId),
        });
      } catch {
        return NextResponse.json(
          { error: "Could not parse Excel (.xlsx) file. Ensure it is a valid workbook." },
          { status: 400 }
        );
      }
    } else if (fileName.endsWith(".csv") || file.type === "text/csv" || file.type === "text/plain") {
      const csvText = await file.text();
      parsedResult = parseQuestionsCsv(csvText, columnMapping, {
        allowContextSubjectFallback: Boolean(defaultSubjectId),
      });
    } else {
      return NextResponse.json(
        { error: "Unsupported file format. Upload .csv or .xlsx." },
        { status: 400 }
      );
    }
  } else {
    let body: {
      csvText?: string;
      columnMapping?: Record<string, string>;
      defaultSubjectId?: string | null;
      defaultUnitId?: string | null;
      defaultTopicId?: string | null;
    };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const csvText = body.csvText || "";
    if (csvText.length > 1_000_000) {
      return NextResponse.json({ error: "CSV payload exceeds 1MB limit" }, { status: 400 });
    }
    defaultSubjectId = body.defaultSubjectId || null;
    defaultUnitId = body.defaultUnitId || null;
    defaultTopicId = body.defaultTopicId || null;

    parsedResult = parseQuestionsCsv(csvText, body.columnMapping, {
      allowContextSubjectFallback: Boolean(defaultSubjectId),
    });
  }

  const { validRows, errors, duplicateRowsInFile } = parsedResult;
  if (validRows.length === 0) {
    return NextResponse.json(
      { error: errors[0] || "No valid rows found in file", errors },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const [regsRes, branchesRes, subjectsRes, unitsRes, topicsRes, chaptersRes, existingHashRes] =
    await Promise.all([
      admin.from("examhub_regulations").select("id, code"),
      admin.from("examhub_branches").select("id, code"),
      admin
        .from("examhub_subjects")
        .select(
          "id, slug, subject_code, mode, regulation_id, branch_id, semester_number, verification_status"
        ),
      admin.from("examhub_units").select("id, subject_id, unit_number"),
      admin.from("examhub_topics").select("id, unit_id, subject_id, slug, title"),
      admin.from("examhub_chapters").select("id, slug, subject_id"),
      admin.from("examhub_questions").select("question_hash").not("question_hash", "is", null),
    ]);

  const regIdByCode = new Map(
    (regsRes.data ?? []).map((r) => [r.code.toUpperCase(), r.id])
  );
  const branchIdByCode = new Map(
    (branchesRes.data ?? []).map((b) => [b.code.toUpperCase(), b.id])
  );
  const subjectList = subjectsRes.data ?? [];
  const subjectById = new Map(subjectList.map((s) => [s.id, s]));
  const subjectBySlug = new Map(subjectList.map((s) => [s.slug.toLowerCase(), s]));
  const unitByKey = new Map(
    (unitsRes.data ?? []).map((u) => [`${u.subject_id}:${u.unit_number}`, u.id])
  );
  const topicByKey = new Map<string, { id: string; unit_id: string }>();
  for (const t of topicsRes.data ?? []) {
    topicByKey.set(`${t.subject_id}:${t.slug.toLowerCase()}`, { id: t.id, unit_id: t.unit_id });
    topicByKey.set(`${t.subject_id}:${t.title.toLowerCase()}`, { id: t.id, unit_id: t.unit_id });
  }
  const chapterByKey = new Map(
    (chaptersRes.data ?? []).map((c) => [`${c.subject_id}:${c.slug}`, c.id])
  );
  const existingHashes = new Set(
    (existingHashRes.data ?? []).map((r) => r.question_hash).filter(Boolean)
  );

  let insertedCount = 0;
  let duplicateSkipped = duplicateRowsInFile.length;
  const rowErrors = [...errors];

  for (const row of validRows) {
    // 1. Validate Regulation & Branch codes if specified
    let regIdFilter: string | null = null;
    if (row.regulationCode) {
      regIdFilter = regIdByCode.get(row.regulationCode) ?? null;
      if (!regIdFilter) {
        rowErrors.push(`Row ${row.rowNumber}: unknown regulation_code "${row.regulationCode}"`);
        continue;
      }
    }

    let branchIdFilter: string | null = null;
    if (row.branchCode) {
      branchIdFilter = branchIdByCode.get(row.branchCode) ?? null;
      if (!branchIdFilter) {
        rowErrors.push(`Row ${row.rowNumber}: unknown branch_code "${row.branchCode}"`);
        continue;
      }
    }

    // 2. Resolve Subject
    let subj = row.subjectSlug ? subjectBySlug.get(row.subjectSlug.toLowerCase()) : undefined;
    if (!subj && row.subjectCode) {
      const codeUpper = row.subjectCode.toUpperCase();
      const candidates = subjectList.filter(
        (s) =>
          (s.subject_code || "").toUpperCase() === codeUpper &&
          (!regIdFilter || s.regulation_id === regIdFilter) &&
          (!branchIdFilter || s.branch_id === branchIdFilter)
      );
      if (candidates.length === 1) {
        subj = candidates[0];
      } else if (candidates.length > 1) {
        rowErrors.push(
          `Row ${row.rowNumber}: subject_code "${row.subjectCode}" matches multiple branches/regulations; include regulation_code & branch_code or subject_slug.`
        );
        continue;
      }
    }
    if (!subj && defaultSubjectId) {
      subj = subjectById.get(defaultSubjectId);
    }

    if (!subj) {
      rowErrors.push(
        `Row ${row.rowNumber}: unknown subject (${row.subjectSlug || row.subjectCode || "missing"})`
      );
      continue;
    }

    if (subj.mode !== row.mode) {
      rowErrors.push(
        `Row ${row.rowNumber}: mode "${row.mode}" does not match subject "${subj.slug}" (${subj.mode}).`
      );
      continue;
    }

    if (regIdFilter && subj.regulation_id && subj.regulation_id !== regIdFilter) {
      rowErrors.push(
        `Row ${row.rowNumber}: regulation_code "${row.regulationCode}" does not match subject "${subj.subject_code || subj.slug}".`
      );
      continue;
    }

    if (branchIdFilter && subj.branch_id && subj.branch_id !== branchIdFilter) {
      rowErrors.push(
        `Row ${row.rowNumber}: branch_code "${row.branchCode}" does not match subject "${subj.subject_code || subj.slug}".`
      );
      continue;
    }

    if (
      row.semesterNumber &&
      subj.semester_number &&
      subj.semester_number !== row.semesterNumber
    ) {
      rowErrors.push(
        `Row ${row.rowNumber}: semester_number "${row.semesterNumber}" does not match subject semester ${subj.semester_number}.`
      );
      continue;
    }

    // 3. Resolve Unit & Topic
    let resolvedUnitId: string | null = defaultUnitId;
    if (row.unitNumber) {
      const foundUnit = unitByKey.get(`${subj.id}:${row.unitNumber}`);
      if (!foundUnit) {
        rowErrors.push(
          `Row ${row.rowNumber}: Unit ${row.unitNumber} is not mapped for subject "${subj.subject_code || subj.slug}".`
        );
        continue;
      }
      resolvedUnitId = foundUnit;
    }

    let resolvedTopicId: string | null = defaultTopicId;
    if (row.topicSlug) {
      const foundTopic = topicByKey.get(`${subj.id}:${row.topicSlug.toLowerCase()}`);
      if (!foundTopic) {
        rowErrors.push(
          `Row ${row.rowNumber}: unknown topic "${row.topicSlug}" for subject "${subj.subject_code || subj.slug}".`
        );
        continue;
      }
      if (resolvedUnitId && foundTopic.unit_id !== resolvedUnitId) {
        rowErrors.push(
          `Row ${row.rowNumber}: topic "${row.topicSlug}" does not belong to Unit ${row.unitNumber}.`
        );
        continue;
      }
      resolvedTopicId = foundTopic.id;
      if (!resolvedUnitId) resolvedUnitId = foundTopic.unit_id;
    }

    // 4. Syllabus verification guard
    const requestedVerification = row.verificationStatus;
    if (
      subj.branch_id &&
      subj.verification_status !== "verified" &&
      requestedVerification === "verified"
    ) {
      rowErrors.push(
        `Row ${row.rowNumber}: cannot mark question verified because subject "${subj.subject_code || subj.slug}" is still pending official syllabus verification.`
      );
      continue;
    }
    const finalVerificationStatus =
      requestedVerification ||
      (subj.branch_id && subj.verification_status !== "verified"
        ? "pending_verification"
        : "verified");

    // 5. Duplicate check
    const qHash = crypto
      .createHash("sha256")
      .update(normalizePromptForHash(row.prompt))
      .digest("hex");

    if (existingHashes.has(qHash)) {
      duplicateSkipped += 1;
      rowErrors.push(`Row ${row.rowNumber}: skipped duplicate question prompt already in database.`);
      continue;
    }
    existingHashes.add(qHash);

    const chapterId = row.chapterSlug
      ? chapterByKey.get(`${subj.id}:${row.chapterSlug}`) ?? null
      : null;

    const { data: q, error: qErr } = await admin
      .from("examhub_questions")
      .insert({
        subject_id: subj.id,
        chapter_id: chapterId,
        unit_id: resolvedUnitId,
        topic_id: resolvedTopicId,
        mode: row.mode,
        board: row.mode === "school" ? row.board || "ALL" : null,
        class_level: row.mode === "school" ? row.classLevel || null : null,
        college_domain: row.mode === "college" ? row.collegeDomain || "programming" : null,
        question_type: "mcq_single",
        difficulty: row.difficulty,
        prompt: row.prompt,
        explanation: row.explanation,
        marks: row.marks,
        negative_marks: row.negativeMarks,
        source_type: row.sourceType,
        exam_year: row.sourceType === "previous_year" ? row.examYear || null : null,
        exam_session: row.sourceType === "previous_year" ? row.examSession || null : null,
        verification_status: finalVerificationStatus,
        question_hash: qHash,
        is_published: finalVerificationStatus === "verified",
        created_by: session.userId,
      })
      .select("id")
      .single();

    if (qErr || !q) {
      rowErrors.push(`Row ${row.rowNumber}: database insert failed`);
      continue;
    }

    const opts: Array<{ label: string; text: string; isCorrect: boolean }> = [
      { label: "A", text: row.optionA, isCorrect: row.correctOption === "A" },
      { label: "B", text: row.optionB, isCorrect: row.correctOption === "B" },
      { label: "C", text: row.optionC, isCorrect: row.correctOption === "C" },
      { label: "D", text: row.optionD, isCorrect: row.correctOption === "D" },
    ];
    if (row.optionE) {
      opts.push({ label: "E", text: row.optionE, isCorrect: row.correctOption === "E" });
    }
    if (row.optionF) {
      opts.push({ label: "F", text: row.optionF, isCorrect: row.correctOption === "F" });
    }

    await admin.from("examhub_question_options").insert(
      opts.map((o, idx) => ({
        question_id: q.id,
        option_label: o.label,
        option_text: o.text,
        is_correct: o.isCorrect,
        sort_order: idx + 1,
      }))
    );

    insertedCount += 1;
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "questions_bulk_imported",
    target_type: "question_batch",
    metadata: {
      format: importFormat,
      insertedCount,
      duplicateSkipped,
      errorCount: rowErrors.length,
    },
  });

  return NextResponse.json({
    success: true,
    format: importFormat,
    totalParsedRows: validRows.length + errors.length,
    insertedCount,
    duplicateSkipped,
    failedCount: rowErrors.length,
    errors: rowErrors,
  });
}
