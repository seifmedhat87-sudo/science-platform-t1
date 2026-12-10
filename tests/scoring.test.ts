import { describe, expect, it } from "vitest";

import { calculateScore } from "@/lib/learning/scoring";
import { makeQuestion } from "./fixtures";

describe("calculateScore", () => {
  it("returns zero for an empty question bank", () => {
    const result = calculateScore([], []);
    expect(result.maxScore).toBe(0);
    expect(result.percent).toBe(0);
    expect(result.passed).toBe(false);
  });

  it("scores all-correct answers as 100%", () => {
    const questions = [
      makeQuestion({ id: "q1", points: 2 }),
      makeQuestion({ id: "q2", type: "true_false", correctAnswer: 1, points: 3, difficulty: "hard" }),
    ];
    const result = calculateScore(
      [
        { questionId: "q1", value: 0 },
        { questionId: "q2", value: 1 },
      ],
      questions,
    );
    expect(result.score).toBe(5);
    expect(result.maxScore).toBe(5);
    expect(result.percent).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.byDifficulty.hard.correct).toBe(1);
    expect(result.byDifficulty.hard.maxScore).toBe(3);
  });

  it("counts unanswered questions separately from wrong ones", () => {
    const questions = [makeQuestion({ id: "q1" }), makeQuestion({ id: "q2" }), makeQuestion({ id: "q3" })];
    const result = calculateScore([{ questionId: "q1", value: 0 }, { questionId: "q2", value: 1 }], questions);
    expect(result.correctCount).toBe(1);
    expect(result.incorrectCount).toBe(1);
    expect(result.unansweredCount).toBe(1);
    expect(result.percent).toBeCloseTo(33.3, 1);
  });

  it("compares short answers after Arabic normalization", () => {
    const question = makeQuestion({
      id: "q1",
      type: "short_answer",
      correctAnswer: "التمثيل الضوئي",
      choices: [],
    });
    const result = calculateScore([{ questionId: "q1", value: "التمثيل الضوئى" }], [question]);
    expect(result.correctCount).toBe(1);
  });

  it("awards partial credit for ordering questions", () => {
    const question = makeQuestion({
      id: "q1",
      type: "ordering",
      correctAnswer: ["a", "b", "c", "d"],
      points: 4,
      choices: [],
    });
    const result = calculateScore([{ questionId: "q1", value: ["a", "b", "x", "y"] }], [question]);
    expect(result.score).toBe(2);
    expect(result.correctCount).toBe(0);
    expect(result.perQuestion[0].pointsAwarded).toBe(2);
  });

  it("aggregates accuracy by tag", () => {
    const questions = [
      makeQuestion({ id: "q1", tags: ["tag-a"] }),
      makeQuestion({ id: "q2", tags: ["tag-a"] }),
      makeQuestion({ id: "q3", tags: ["tag-b"] }),
    ];
    const result = calculateScore(
      [
        { questionId: "q1", value: 0 },
        { questionId: "q2", value: 2 },
        { questionId: "q3", value: 0 },
      ],
      questions,
    );
    expect(result.byTag["tag-a"].accuracy).toBe(0.5);
    expect(result.byTag["tag-b"].accuracy).toBe(1);
  });

  it("respects the passing threshold", () => {
    const questions = [makeQuestion({ id: "q1" }), makeQuestion({ id: "q2" })];
    const result = calculateScore([{ questionId: "q1", value: 0 }], questions, 60);
    expect(result.percent).toBe(50);
    expect(result.passed).toBe(false);
  });
});
