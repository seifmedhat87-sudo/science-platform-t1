import type { Difficulty, Question } from "@/lib/content/types";
import { normalizeArabic } from "@/lib/experiments/scoring";
import type { LearningAnswer, ScoreBreakdownRow, ScoreResult } from "./types";

const EMPTY_ROW: ScoreBreakdownRow = { correct: 0, total: 0, score: 0, maxScore: 0 };

function asString(value: unknown): string {
  return typeof value === "string" ? value : value === null || value === undefined ? "" : String(value);
}

function asArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

/**
 * Partial credit: mcq / true_false / short_answer are all-or-nothing;
 * ordering and matching award a fraction for each correct position.
 */
function gradeAnswer(question: Question, answer: LearningAnswer | undefined): { correct: boolean; ratio: number } {
  if (!answer || answer.value === null || answer.value === undefined) return { correct: false, ratio: 0 };
  if (Array.isArray(answer.value) && answer.value.length === 0) return { correct: false, ratio: 0 };
  if (typeof answer.value === "string" && answer.value.trim() === "") return { correct: false, ratio: 0 };

  switch (question.type) {
    case "mcq":
    case "true_false": {
      const expected = question.correctAnswer;
      const submitted = answer.value;
      if (typeof expected === "number") {
        const numeric = typeof submitted === "number" ? submitted : Number.parseInt(asString(submitted), 10);
        return { correct: numeric === expected, ratio: numeric === expected ? 1 : 0 };
      }
      const expectedText = asString(expected);
      const submittedText = asString(submitted);
      const correct =
        normalizeArabic(expectedText) === normalizeArabic(submittedText) ||
        submittedText === expectedText;
      return { correct, ratio: correct ? 1 : 0 };
    }
    case "fill_blank":
    case "calculation":
    case "short_answer": {
      const expected = asString(question.correctAnswer);
      const submitted = asString(answer.value);
      const correct = normalizeArabic(expected) === normalizeArabic(submitted);
      return { correct, ratio: correct ? 1 : 0 };
    }
    case "ordering":
    case "matching": {
      const expected = asArray(question.correctAnswer);
      const submitted = asArray(answer.value);
      if (expected.length === 0) return { correct: false, ratio: 0 };
      const correctPositions = expected.reduce(
        (total, item, index) => (submitted[index] === item ? total + 1 : total),
        0,
      );
      return { correct: correctPositions === expected.length, ratio: correctPositions / expected.length };
    }
    default:
      return { correct: false, ratio: 0 };
  }
}

function emptyDifficulty(): Record<Difficulty, ScoreBreakdownRow> {
  return { easy: { ...EMPTY_ROW }, medium: { ...EMPTY_ROW }, hard: { ...EMPTY_ROW } };
}

/**
 * Scores a set of answers against a question bank.
 * `passingPercent` defaults to 50 and is only used for the `passed` flag.
 */
export function calculateScore(
  answers: LearningAnswer[],
  questions: Question[],
  passingPercent = 50,
): ScoreResult {
  const byDifficulty = emptyDifficulty();
  const byTag: Record<string, { correct: number; total: number; accuracy: number }> = {};
  const perQuestion: ScoreResult["perQuestion"] = [];
  const answerMap = new Map(answers.map((answer) => [answer.questionId, answer]));

  let score = 0;
  let maxScore = 0;
  let correctCount = 0;
  let unansweredCount = 0;

  for (const question of questions) {
    const points = Number.isFinite(question.points) && question.points > 0 ? question.points : 1;
    const answer = answerMap.get(question.id);
    const { correct, ratio } = gradeAnswer(question, answer);
    const awarded = Math.round(points * ratio * 100) / 100;

    maxScore += points;
    score += awarded;
    if (correct) correctCount += 1;
    if (!answer || answer.value === null || answer.value === undefined) unansweredCount += 1;

    perQuestion.push({ questionId: question.id, correct, pointsAwarded: awarded, points });

    const difficultyRow = byDifficulty[question.difficulty] ?? (byDifficulty[question.difficulty] = { ...EMPTY_ROW });
    difficultyRow.total += 1;
    difficultyRow.maxScore += points;
    difficultyRow.score += awarded;
    if (correct) difficultyRow.correct += 1;

    const tags = question.tags.length > 0 ? question.tags : ["untagged"];
    for (const tag of tags) {
      const row = (byTag[tag] ??= { correct: 0, total: 0, accuracy: 0 });
      row.total += 1;
      if (correct) row.correct += 1;
      row.accuracy = row.total === 0 ? 0 : Math.round((row.correct / row.total) * 1000) / 1000;
    }
  }

  const percent = maxScore === 0 ? 0 : Math.round((score / maxScore) * 1000) / 10;
  return {
    score: Math.round(score * 100) / 100,
    maxScore: Math.round(maxScore * 100) / 100,
    percent,
    passed: maxScore > 0 && percent >= passingPercent,
    correctCount,
    incorrectCount: questions.length - correctCount - unansweredCount,
    unansweredCount,
    byDifficulty,
    byTag,
    perQuestion,
  };
}
