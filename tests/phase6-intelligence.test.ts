import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ACHIEVEMENT_CATALOG,
  buildSmartRecommendations,
  buildStudentIntelligenceReport,
  classifyPerformance,
  computeLearningStreaks,
  evaluateEarnedAchievements,
  PERFORMANCE_THRESHOLDS,
  type RawEvaluatedAnswerRecord,
  type RawStudentResultRow,
} from "../src/lib/analytics/student-intelligence";
import { buildAdminIntelligenceReport } from "../src/lib/analytics/admin-intelligence";
import {
  aiAssistantRequestSchema,
  revisionUpdateSchema,
  studyPlanCreateSchema,
  studyPlanUpdateSchema,
  studySessionCreateSchema,
} from "../src/lib/validation/schemas";

describe("Phase 6: Student Intelligence, Recommendations, Achievements & Security", () => {
  it("refuses mastery classification when fewer than minimum answered questions exist", () => {
    assert.equal(
      classifyPerformance({ answeredCount: 0, accuracy: 0 }),
      "Insufficient Data"
    );
    assert.equal(
      classifyPerformance({
        answeredCount: PERFORMANCE_THRESHOLDS.minAnsweredForClassification - 1,
        accuracy: 100,
      }),
      "Insufficient Data"
    );
    assert.equal(classifyPerformance({ answeredCount: 5, accuracy: 85 }), "Strong");
    assert.equal(classifyPerformance({ answeredCount: 5, accuracy: 70 }), "Improving");
    assert.equal(
      classifyPerformance({ answeredCount: 6, accuracy: 55, trendDelta: 15 }),
      "Improving"
    );
    assert.equal(classifyPerformance({ answeredCount: 5, accuracy: 55 }), "Needs Practice");
    assert.equal(classifyPerformance({ answeredCount: 5, accuracy: 40 }), "Weak");
  });

  it("computes consecutive current and best learning streaks accurately in IST", () => {
    const nowMs = Date.parse("2026-12-21T12:00:00Z");
    const timestamps = [
      "2026-12-01T08:00:00Z",
      "2026-12-02T08:00:00Z",
      "2026-12-03T08:00:00Z",
      "2026-12-04T08:00:00Z",
      "2026-12-20T09:00:00Z",
      "2026-12-21T10:00:00Z",
    ];
    const streaks = computeLearningStreaks(timestamps, nowMs);
    assert.equal(streaks.bestStreak, 4);
    assert.equal(streaks.currentStreak, 2);

    const stale = computeLearningStreaks(["2026-12-10T09:00:00Z"], nowMs);
    assert.equal(stale.currentStreak, 0);
    assert.equal(stale.bestStreak, 1);
  });

  it("aggregates student performance, difficulty breakdown, study time, and weak/strong areas", () => {
    const nowMs = Date.parse("2026-12-21T14:00:00Z");
    const results: RawStudentResultRow[] = [
      {
        id: "r1",
        attempt_id: "a1",
        examination_id: "e1",
        exam_title: "DBMS Free Sample",
        exam_mode: "college",
        total_questions: 10,
        correct_count: 9,
        incorrect_count: 1,
        unanswered_count: 0,
        total_marks: 10,
        obtained_marks: 9,
        percentage: 90,
        time_taken_seconds: 600,
        evaluated_at: "2026-12-20T10:00:00Z",
      },
      {
        id: "r2",
        attempt_id: "a2",
        examination_id: "e2",
        exam_title: "CN Free Sample",
        exam_mode: "college",
        total_questions: 10,
        correct_count: 3,
        incorrect_count: 6,
        unanswered_count: 1,
        total_marks: 10,
        obtained_marks: 3,
        percentage: 30,
        time_taken_seconds: 480,
        evaluated_at: "2026-12-21T10:00:00Z",
      },
    ];

    const answers: RawEvaluatedAnswerRecord[] = [
      ...Array.from({ length: 10 }, (_, idx) => ({
        attemptId: "a1",
        questionId: `q-dbms-${idx}`,
        subjectId: "subj-dbms",
        subjectName: "Database Management Systems",
        subjectCode: "CS3492",
        unitId: "u-dbms-1",
        unitLabel: "Unit 1",
        topicId: "t-norm",
        topicTitle: "Normalization",
        difficulty: "medium" as const,
        isCorrect: idx < 9,
        isUnanswered: false,
        evaluatedAt: "2026-12-20T10:00:00Z",
      })),
      ...Array.from({ length: 10 }, (_, idx) => ({
        attemptId: "a2",
        questionId: `q-cn-${idx}`,
        subjectId: "subj-cn",
        subjectName: "Computer Networks",
        subjectCode: "CS3591",
        unitId: "u-cn-2",
        unitLabel: "Unit 2",
        topicId: "t-tcp",
        topicTitle: "TCP Congestion Control",
        difficulty: "hard" as const,
        isCorrect: idx < 3,
        isUnanswered: idx === 9,
        evaluatedAt: "2026-12-21T10:00:00Z",
      })),
    ];

    const report = buildStudentIntelligenceReport({
      results,
      answers,
      completedSessionTimestamps: ["2026-12-19T12:00:00Z"],
      completedSessionMinutes: 30,
      nowMs,
    });

    assert.equal(report.kpis.totalTestsAttempted, 2);
    assert.equal(report.kpis.totalQuestionsAnswered, 19); // 1 skipped
    assert.equal(report.kpis.totalSkipped, 1);
    assert.equal(report.kpis.averageTestScore, 60);
    assert.equal(report.kpis.totalStudyTimeSeconds, 600 + 480 + 1800);
    assert.equal(report.kpis.currentLearningStreak, 3);
    assert.equal(report.strongSubjects[0]?.name, "Database Management Systems");
    assert.equal(report.weakSubjects[0]?.name, "Computer Networks");
  });

  it("recommends only entitled exams and excludes locked paid tests", () => {
    const report = buildStudentIntelligenceReport({ results: [], answers: [] });
    const { recommendations, recommendedExams } = buildSmartRecommendations({
      studentCategory: "college",
      currentSemester: 3,
      report,
      branchSubjects: [
        {
          id: "s-verified",
          name: "Data Structures",
          subject_code: "CS3301",
          semester_number: 3,
          verification_status: "verified",
        },
        {
          id: "s-pending",
          name: "Pending Subject",
          subject_code: "CS3999",
          semester_number: 3,
          verification_status: "pending_verification",
        },
      ],
      entitledExams: [
        {
          id: "exam-free",
          title: "CSE Free DS Test",
          mode: "college",
          test_category: "free_sample",
          subject_id: "s-verified",
          branch_id: "b-cse",
          semester_number: 3,
          duration_minutes: 15,
          total_questions: 10,
          has_access: true,
          access_tier: "free",
        },
        {
          id: "exam-locked",
          title: "Locked Paid Mock",
          mode: "college",
          test_category: "semester_model",
          subject_id: "s-verified",
          branch_id: "b-cse",
          semester_number: 3,
          duration_minutes: 60,
          total_questions: 50,
          has_access: false,
          access_tier: "pro_subscription",
        },
      ],
      incorrectQuestionCount: 2,
      unansweredQuestionCount: 1,
    });

    assert.equal(recommendedExams.length, 1);
    assert.equal(recommendedExams[0]?.id, "exam-free");
    assert.ok(!recommendations.some((r) => r.title.includes("Locked Paid Mock")));
    assert.ok(!recommendations.some((r) => r.title.includes("Pending Subject")));
    assert.ok(recommendations.some((r) => r.href === "/revision?filter=incorrect"));
  });

  it("unlocks achievements strictly when real activity criteria are met", () => {
    const empty = buildStudentIntelligenceReport({ results: [], answers: [] });
    assert.equal(
      evaluateEarnedAchievements({ report: empty, reviewedOrMasteredRevisionCount: 0 }).length,
      0
    );

    const results: RawStudentResultRow[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `res-${idx}`,
      attempt_id: `att-${idx}`,
      examination_id: `ex-${idx}`,
      exam_title: `Exam ${idx}`,
      exam_mode: "college",
      total_questions: 10,
      correct_count: 9,
      incorrect_count: 1,
      unanswered_count: 0,
      total_marks: 10,
      obtained_marks: 9,
      percentage: 90,
      time_taken_seconds: 300,
      evaluated_at: `2026-12-${String(idx + 1).padStart(2, "0")}T10:00:00Z`,
    }));
    const answers: RawEvaluatedAnswerRecord[] = Array.from({ length: 10 }, (_, idx) => ({
      attemptId: "att-0",
      questionId: `q-${idx}`,
      subjectId: "subj-1",
      subjectName: "Operating Systems",
      subjectCode: "CS3451",
      unitId: null,
      unitLabel: null,
      topicId: null,
      topicTitle: null,
      difficulty: "medium",
      isCorrect: idx < 9,
      isUnanswered: false,
      evaluatedAt: "2026-12-01T10:00:00Z",
    }));

    const activeReport = buildStudentIntelligenceReport({
      results,
      answers,
      nowMs: Date.parse("2026-12-10T12:00:00Z"),
    });
    const earned = evaluateEarnedAchievements({
      report: activeReport,
      reviewedOrMasteredRevisionCount: 10,
    });
    const codes = new Set(earned.map((e) => e.code));

    assert.equal(ACHIEVEMENT_CATALOG.length, 8);
    assert.ok(codes.has("FIRST_QUIZ_COMPLETED"));
    assert.ok(codes.has("TEN_TESTS_COMPLETED"));
    assert.ok(codes.has("HUNDRED_QUESTIONS_PRACTICED"));
    assert.ok(codes.has("SEVEN_DAY_STREAK"));
    assert.ok(!codes.has("THIRTY_DAY_STREAK"));
    assert.ok(codes.has("EIGHTY_PERCENT_ACCURACY"));
    assert.ok(codes.has("SUBJECT_MASTER"));
    assert.ok(codes.has("REVISION_CHAMPION"));
  });

  it("computes aggregated Admin Intelligence report without exposing student PII", () => {
    const nowMs = Date.parse("2026-12-21T12:00:00Z");
    const intel = buildAdminIntelligenceReport({
      totalRegisteredStudents: 25,
      attempts: [
        {
          id: "a1",
          user_id: "user-secret-1",
          examination_id: "ex-1",
          status: "submitted",
          created_at: "2026-12-20T09:00:00Z",
          question_order: ["q1", "q2", "q3"],
        },
        {
          id: "a2",
          user_id: "user-secret-2",
          examination_id: "ex-1",
          status: "submitted",
          created_at: "2026-12-21T09:00:00Z",
          question_order: ["q1", "q4"],
        },
      ],
      results: [
        {
          id: "r1",
          examination_id: "ex-1",
          user_id: "user-secret-1",
          correct_count: 8,
          incorrect_count: 2,
          percentage: 80,
          evaluated_at: "2026-12-20T09:15:00Z",
          topic_breakdown: [
            {
              subjectId: "s1",
              subjectName: "DBMS",
              totalQuestions: 10,
              correctCount: 8,
              incorrectCount: 2,
            },
          ],
        },
      ],
      examinations: [{ id: "ex-1", title: "CSE DBMS Mock", mode: "college" }],
      questions: [
        { id: "q1", is_published: true, source_type: "manual", verification_status: "verified" },
        { id: "q2", is_published: true, source_type: "manual", verification_status: "verified" },
        { id: "q3", is_published: false, source_type: "ai_generated", verification_status: "pending_review" },
      ],
      nowMs,
    });

    const serialized = JSON.stringify(intel);
    assert.ok(!serialized.includes("user-secret-1"));
    assert.ok(!serialized.includes("user-secret-2"));
    assert.equal(intel.activeStudents30d, 2);
    assert.equal(intel.averagePlatformAccuracy, 80);
    assert.equal(intel.popularExaminations[0]?.attemptCount, 2);
    assert.equal(intel.questionUsageStats.questionsServedInAttempts, 4);
    assert.equal(intel.questionUsageStats.totalQuestionDeliveries, 5);
  });

  it("validates Study Planner, Revision & AI Assistant Zod schemas strictly", () => {
    assert.equal(
      studyPlanCreateSchema.safeParse({
        title: "Daily DBMS Revision",
        planType: "daily",
        targetMinutes: 45,
        targetQuestions: 25,
      }).success,
      true
    );
    assert.equal(studyPlanCreateSchema.safeParse({ title: "x" }).success, false);
    assert.equal(
      studyPlanUpdateSchema.safeParse({
        id: "11111111-1111-4111-8111-111111111111",
        status: "completed",
      }).success,
      true
    );
    assert.equal(
      studySessionCreateSchema.safeParse({
        title: "Solve Trees MCQs",
        durationMinutes: 30,
      }).success,
      true
    );
    assert.equal(
      revisionUpdateSchema.safeParse({
        questionId: "11111111-1111-4111-8111-111111111111",
        status: "mastered",
        incrementRetry: true,
      }).success,
      true
    );
    assert.equal(
      aiAssistantRequestSchema.safeParse({
        mode: "suggest_revision",
      }).success,
      true
    );
  });

  it("enforces additive-only migration 0009 with strict auth.uid() RLS & protected Phase 6 APIs", () => {
    const migrationPath = path.join(
      process.cwd(),
      "supabase/migrations/202612210009_phase6_student_intelligence.sql"
    );
    const sql = fs.readFileSync(migrationPath, "utf8");

    assert.ok(!/\bDROP\s+TABLE\b/i.test(sql));
    assert.ok(sql.includes("examhub_study_plans"));
    assert.ok(sql.includes("examhub_study_sessions"));
    assert.ok(sql.includes("examhub_revision_progress"));
    assert.ok(sql.includes("examhub_student_achievements"));
    assert.ok(sql.includes("ENABLE ROW LEVEL SECURITY"));
    assert.ok(sql.includes("auth.uid() = user_id"));

    const aiRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/student/ai-assistant/route.ts"),
      "utf8"
    );
    assert.ok(aiRoute.includes("getCurrentSessionContext"));
    assert.ok(aiRoute.includes('status", ["submitted", "auto_submitted"]'));

    const plannerRoute = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/study-planner/route.ts"),
      "utf8"
    );
    assert.ok(plannerRoute.includes("getCurrentSessionContext"));
    assert.ok(plannerRoute.includes('.eq("user_id", session.userId)'));
  });
});
