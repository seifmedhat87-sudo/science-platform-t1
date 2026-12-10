import { PENDING_SOURCE, type Question } from "@/lib/content/types";

export function makeQuestion(overrides: Partial<Question> = {}): Question {
  return {
    id: "q1",
    lessonId: "lesson-1",
    sectionId: null,
    type: "mcq",
    prompt: "SAMPLE_NOT_CONTENT",
    choices: ["a", "b", "c"],
    correctAnswer: 0,
    explanation: "",
    difficulty: "easy",
    points: 1,
    tags: ["tag-a"],
    status: "pending_book",
    source: PENDING_SOURCE,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}
