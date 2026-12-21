import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeTimeTakenSeconds,
  evaluateAttemptOnServer,
  isAttemptExpired,
  sanitizeQuestionsForActiveAttempt,
  shuffleArray,
  type RawQuestionRecord,
} from "../src/lib/exam-engine/evaluator";

const SAMPLE_QUESTIONS: RawQuestionRecord[] = [
  {
    id: "q-1",
    subject_id: "subj-math",
    subject_name: "Mathematics",
    prompt: "What is 2 + 2?",
    explanation: "2 + 2 equals 4.",
    marks: 2,
    difficulty: "easy",
    options: [
      { id: "o-1a", question_id: "q-1", option_label: "A", option_text: "3", is_correct: false, sort_order: 1 },
      { id: "o-1b", question_id: "q-1", option_label: "B", option_text: "4", is_correct: true, sort_order: 2 },
      { id: "o-1c", question_id: "q-1", option_label: "C", option_text: "5", is_correct: false, sort_order: 3 },
      { id: "o-1d", question_id: "q-1", option_label: "D", option_text: "6", is_correct: false, sort_order: 4 },
    ],
  },
  {
    id: "q-2",
    subject_id: "subj-sci",
    subject_name: "Science",
    prompt: "SI unit of electric current?",
    explanation: "Electric current is measured in Ampere.",
    marks: 2,
    difficulty: "medium",
    options: [
      { id: "o-2a", question_id: "q-2", option_label: "A", option_text: "Volt", is_correct: false, sort_order: 1 },
      { id: "o-2b", question_id: "q-2", option_label: "B", option_text: "Ampere", is_correct: true, sort_order: 2 },
    ],
  },
  {
    id: "q-3",
    subject_id: "subj-math",
    subject_name: "Mathematics",
    prompt: "Square root of 81?",
    explanation: "9 * 9 = 81.",
    marks: 2,
    difficulty: "easy",
    options: [
      { id: "o-3a", question_id: "q-3", option_label: "A", option_text: "9", is_correct: true, sort_order: 1 },
      { id: "o-3b", question_id: "q-3", option_label: "B", option_text: "8", is_correct: false, sort_order: 2 },
    ],
  },
];

describe("Examination Engine", () => {
  it("strips is_correct and explanation before sending questions to an active attempt", () => {
    const sanitized = sanitizeQuestionsForActiveAttempt(
      SAMPLE_QUESTIONS,
      ["q-2", "q-1"],
      {
        "q-1": ["o-1b", "o-1a", "o-1c", "o-1d"],
        "q-2": ["o-2a", "o-2b"],
      }
    );

    assert.equal(sanitized.length, 2);
    assert.equal(sanitized[0].id, "q-2");
    assert.equal("explanation" in sanitized[0], false);
    assert.equal("is_correct" in sanitized[0].options[0], false);
    assert.equal(sanitized[1].options[0].optionLabel, "A");
    assert.equal(sanitized[1].options[0].id, "o-1b");
  });

  it("evaluates answers on the server with negative marking and topic breakdown", () => {
    const summary = evaluateAttemptOnServer({
      questions: SAMPLE_QUESTIONS,
      questionOrder: ["q-1", "q-2", "q-3"],
      marksPerQuestion: 2,
      negativeMarksPerWrong: 0.5,
      answersByQuestionId: {
        "q-1": "o-1b",
        "q-2": "o-2a",
        "q-3": null,
      },
    });

    assert.equal(summary.totalQuestions, 3);
    assert.equal(summary.correctCount, 1);
    assert.equal(summary.incorrectCount, 1);
    assert.equal(summary.unansweredCount, 1);
    assert.equal(summary.totalMarks, 6);
    assert.equal(summary.obtainedMarks, 1.5);
    assert.equal(summary.percentage, 25);

    const sciBreakdown = summary.topicBreakdown.find((t) => t.subjectName === "Science");
    assert.equal(sciBreakdown?.accuracyPercentage, 0);
    assert.equal(sciBreakdown?.isWeakTopic, true);
  });

  it("enforces server-side expiration and caps time taken at exam duration", () => {
    const started = "2026-12-21T10:00:00.000Z";
    const expires = "2026-12-21T10:15:00.000Z";
    const within = new Date("2026-12-21T10:14:00.000Z").getTime();
    const past = new Date("2026-12-21T10:16:00.000Z").getTime();

    assert.equal(isAttemptExpired(expires, within), false);
    assert.equal(isAttemptExpired(expires, past), true);
    assert.equal(isAttemptExpired(expires, new Date("2026-12-21T10:15:03.000Z").getTime(), 5000), false);

    assert.equal(computeTimeTakenSeconds(started, past, 15), 900);
    assert.equal(computeTimeTakenSeconds(started, within, 15), 840);
  });

  it("shuffles arrays without losing or duplicating elements", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const shuffled = shuffleArray(input);
    assert.equal(shuffled.length, input.length);
    assert.deepEqual([...shuffled].sort((a, b) => a - b), input);
  });
});
