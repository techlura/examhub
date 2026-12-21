import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  examinationCreateSchema,
  onboardingCategorySchema,
  questionCreateSchema,
  registerSchema,
  submitPaymentSchema,
} from "../src/lib/validation/schemas";
import {
  autoDetectColumnMapping,
  escapeCsvCell,
  normalizePromptForHash,
  parseQuestionMatrix,
  parseQuestionsCsv,
} from "../src/lib/csv/questions";
import { buildContentCoverageReport } from "../src/lib/admin/coverage";

function buildMinimalXlsxBuffer(rows: Array<Array<string | number>>): Buffer {
  // Construct a minimal valid OOXML .xlsx zip workbook using fflate (bundled with read-excel-file)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fflate = require("fflate");
  const escXml = (v: string | number) =>
    String(v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const sheetRowsXml = rows
    .map((row, rIdx) => {
      const cells = row
        .map((val, cIdx) => {
          const colLetter = String.fromCharCode(65 + cIdx);
          const ref = `${colLetter}${rIdx + 1}`;
          if (typeof val === "number") {
            return `<c r="${ref}"><v>${val}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${escXml(val)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rIdx + 1}">${cells}</row>`;
    })
    .join("");

  const files = {
    "[Content_Types].xml": fflate.strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
        `</Types>`
    ),
    "_rels/.rels": fflate.strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
        `</Relationships>`
    ),
    "xl/workbook.xml": fflate.strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
        `<sheets><sheet name="Questions" sheetId="1" r:id="rId1"/></sheets>` +
        `</workbook>`
    ),
    "xl/_rels/workbook.xml.rels": fflate.strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
        `</Relationships>`
    ),
    "xl/worksheets/sheet1.xml": fflate.strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<sheetData>${sheetRowsXml}</sheetData>` +
        `</worksheet>`
    ),
  };

  return Buffer.from(fflate.zipSync(files));
}

describe("Validation Schemas & CSV Handling", () => {
  it("validates student registration and rejects weak passwords", () => {
    const weak = registerSchema.safeParse({
      fullName: "Arjun R",
      email: "arjun@example.com",
      password: "password",
      classOrDegree: "Class 10",
      state: "Tamil Nadu",
    });
    assert.equal(weak.success, false);

    const valid = registerSchema.safeParse({
      fullName: "Arjun R",
      email: "arjun@example.com",
      password: "Password1",
      classOrDegree: "Class 10",
      state: "Tamil Nadu",
      phone: "9876543210",
    });
    assert.equal(valid.success, true);
  });

  it("validates school/college onboarding bounds", () => {
    const badClass = onboardingCategorySchema.safeParse({
      studentCategory: "school",
      board: "CBSE",
      classLevel: 4,
    });
    assert.equal(badClass.success, false);

    const validSchool = onboardingCategorySchema.safeParse({
      studentCategory: "school",
      board: "TN_STATE_BOARD",
      classLevel: 12,
    });
    assert.equal(validSchool.success, true);
  });

  it("enforces single-choice MCQ rules and supports 5 configurable options with Anna University academic mapping", () => {
    const twoCorrect = questionCreateSchema.safeParse({
      subjectId: "11111111-1111-4111-8111-111111111111",
      mode: "college",
      collegeDomain: "aptitude",
      difficulty: "medium",
      prompt: "What is 10% of 200?",
      explanation: "10% of 200 is 20.",
      options: [
        { optionLabel: "A", optionText: "20", isCorrect: true },
        { optionLabel: "B", optionText: "10", isCorrect: true },
      ],
    });
    assert.equal(twoCorrect.success, false);

    const academicFiveOpts = questionCreateSchema.safeParse({
      subjectId: "11111111-1111-4111-8111-111111111111",
      unitId: "22222222-2222-4222-8222-222222222222",
      topicId: "33333333-3333-4333-8333-333333333333",
      mode: "college",
      collegeDomain: "programming",
      questionType: "mcq_single",
      difficulty: "hard",
      prompt: "Which traversal visits nodes of a BST in non-decreasing sorted order?",
      explanation: "Inorder traversal visits left subtree, root, then right subtree.",
      marks: 2,
      negativeMarks: 0.5,
      sourceType: "previous_year",
      examYear: 2024,
      examSession: "Nov/Dec 2024",
      verificationStatus: "verified",
      options: [
        { optionLabel: "A", optionText: "Preorder", isCorrect: false },
        { optionLabel: "B", optionText: "Inorder", isCorrect: true },
        { optionLabel: "C", optionText: "Postorder", isCorrect: false },
        { optionLabel: "D", optionText: "Level-order", isCorrect: false },
        { optionLabel: "E", optionText: "Reverse Preorder", isCorrect: false },
      ],
    });
    assert.equal(academicFiveOpts.success, true);
  });

  it("validates academic examination creation across all test categories and payment UTR format", () => {
    const validExam = examinationCreateSchema.safeParse({
      title: "CS3301 Semester Model Examination",
      mode: "college",
      examKind: "mock",
      testCategory: "semester_model",
      regulationId: "11111111-1111-4111-8111-111111111111",
      branchId: "22222222-2222-4222-8222-222222222222",
      semesterNumber: 3,
      subjectId: "33333333-3333-4333-8333-333333333333",
      unitId: "44444444-4444-4444-8444-444444444444",
      durationMinutes: 60,
      totalQuestions: 50,
      marksPerQuestion: 2,
      negativeMarksPerWrong: 0.25,
      accessTier: "premium",
      isPublished: true,
      questionIds: ["11111111-1111-4111-8111-111111111111"],
    });
    assert.equal(validExam.success, true);

    const badUtr = submitPaymentSchema.safeParse({
      orderId: "11111111-1111-4111-8111-111111111111",
      transactionReference: "12 3",
    });
    assert.equal(badUtr.success, false);
  });

  it("parses valid CSV question rows, detects duplicates, and reports malformed rows", () => {
    const csv = [
      "subject_slug,chapter_slug,mode,board,class_level,college_domain,difficulty,prompt,option_a,option_b,option_c,option_d,correct_option,explanation,marks",
      'school-mathematics,algebra-and-equations,school,CBSE,10,,easy,"Solve: 2x = 10",2,5,8,10,B,"Divide both sides by 2.",1',
      'school-mathematics,algebra-and-equations,school,CBSE,10,,easy,"Solve:   2x = 10",2,5,8,10,B,"Duplicate prompt.",1',
      'school-mathematics,algebra-and-equations,school,CBSE,3,,easy,"Invalid class",1,2,3,4,A,"Class 3 is out of 6-12.",1',
    ].join("\n");

    const parsed = parseQuestionsCsv(csv);
    assert.equal(parsed.validRows.length, 1);
    assert.equal(parsed.validRows[0].correctOption, "B");
    assert.equal(parsed.duplicateRowsInFile.length, 1);
    assert.equal(parsed.errors.length, 2);
    assert.equal(
      normalizePromptForHash("Solve:   2x = 10"),
      normalizePromptForHash("solve: 2x = 10")
    );
  });

  it("parses real Excel (.xlsx) workbooks with custom column mapping and validation", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const readXlsxMod = require("read-excel-file/node");
    const readSheet = readXlsxMod.readSheet;

    const xlsxBuffer = buildMinimalXlsxBuffer([
      [
        "Reg",
        "Branch",
        "Sem",
        "Code",
        "Unit",
        "Mode",
        "Level",
        "Question Text",
        "A",
        "B",
        "C",
        "D",
        "Ans",
        "Solution",
        "Marks",
      ],
      [
        "R2021",
        "CSE",
        3,
        "CS3301",
        1,
        "college",
        "medium",
        "What is the time complexity of binary search on a sorted array?",
        "O(1)",
        "O(log n)",
        "O(n)",
        "O(n^2)",
        "B",
        "Each step halves the search interval.",
        1,
      ],
      [
        "R2021",
        "CSE",
        3,
        "CS3301",
        1,
        "college",
        "medium",
        "What is the time complexity of binary search on a sorted array?",
        "O(1)",
        "O(log n)",
        "O(n)",
        "O(n^2)",
        "B",
        "Duplicate prompt inside Excel sheet.",
        1,
      ],
      [
        "R2021",
        "CSE",
        9,
        "CS3301",
        1,
        "college",
        "easy",
        "Valid prompt length but invalid semester 9",
        "1",
        "2",
        "3",
        "4",
        "A",
        "Semester 9 is invalid (must be 1-8).",
        1,
      ],
    ]);

    const sheetRows: Array<Array<unknown>> = await readSheet(xlsxBuffer);
    const headers = sheetRows[0].map((c) => String(c ?? ""));
    const detected = autoDetectColumnMapping(headers);
    const result = parseQuestionMatrix(headers, sheetRows.slice(1), detected);

    assert.equal(result.validRows.length, 1);
    assert.equal(result.validRows[0].regulationCode, "R2021");
    assert.equal(result.validRows[0].branchCode, "CSE");
    assert.equal(result.validRows[0].semesterNumber, 3);
    assert.equal(result.validRows[0].subjectCode, "CS3301");
    assert.equal(result.validRows[0].unitNumber, 1);
    assert.equal(result.validRows[0].correctOption, "B");
    assert.equal(result.duplicateRowsInFile.length, 1);
    assert.equal(result.errors.length, 2);
  });

  it("builds accurate Content Coverage metrics across regulations, branches, semesters, units, and topics", () => {
    const report = buildContentCoverageReport({
      regulations: [
        { id: "r21", code: "R2021", name: "Regulation 2021", is_active: true },
        { id: "r25", code: "R2025", name: "Regulation 2025", is_active: true },
      ],
      branches: [
        { id: "cse", code: "CSE", name: "CSE", degree: "B.E.", is_active: true },
        { id: "it", code: "IT", name: "IT", degree: "B.Tech.", is_active: true },
      ],
      subjects: [
        {
          id: "s1",
          slug: "cs3301",
          name: "Data Structures",
          subject_code: "CS3301",
          mode: "college",
          regulation_id: "r21",
          branch_id: "cse",
          semester_number: 3,
          unit_count: 5,
          syllabus_source: "AU R2021 PDF",
          verification_status: "verified",
        },
        {
          id: "s2",
          slug: "it3401",
          name: "Web Essentials",
          subject_code: "IT3401",
          mode: "college",
          regulation_id: "r25",
          branch_id: "it",
          semester_number: 4,
          unit_count: 5,
          syllabus_source: null,
          verification_status: "pending_verification",
        },
      ],
      units: [{ id: "u1", subject_id: "s1", unit_number: 1, title: "Lists" }],
      topics: [{ id: "t1", unit_id: "u1", subject_id: "s1", title: "Linked Lists" }],
      questions: [
        {
          id: "q1",
          subject_id: "s1",
          unit_id: "u1",
          topic_id: "t1",
          verification_status: "verified",
          is_published: true,
        },
        {
          id: "q2",
          subject_id: "s1",
          unit_id: "u1",
          topic_id: null,
          verification_status: "pending_verification",
          is_published: false,
        },
      ],
    });

    assert.equal(report.summary.totalQuestions, 2);
    assert.equal(report.summary.verifiedQuestions, 1);
    assert.equal(report.summary.pendingQuestions, 1);
    assert.equal(report.summary.verifiedSubjects, 1);
    assert.equal(report.summary.unverifiedSubjects, 1);
    assert.equal(report.summary.subjectsWithZeroQuestions, 1);
    assert.equal(report.summary.subjectsBelowTarget, 2);
    assert.equal(report.subjects[0].unitStats[0].questionCount, 2);
    assert.equal(report.subjects[0].unitStats[0].topics[0].questionCount, 1);
  });

  it("neutralizes CSV formula injection characters", () => {
    assert.equal(escapeCsvCell("=CMD('calc')"), "'=CMD('calc')");
    assert.equal(escapeCsvCell("+1234"), "'+1234");
    assert.equal(escapeCsvCell("Normal, value"), '"Normal, value"');
  });
});
