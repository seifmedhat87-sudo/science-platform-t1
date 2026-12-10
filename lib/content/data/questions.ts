import { PENDING_SOURCE, SAMPLE_MARKER, type Exam, type Question, type SampleRow } from "../types";

const at = "2026-01-01T00:00:00.000Z";

/**
 * EMPTY ON PURPOSE. No question may be written before its page in the book is
 * read. The sample rows below exist only to prove the types compile and to let
 * the quiz UI be inspected; every string is the literal marker.
 */

export const SAMPLE_QUESTION: SampleRow<Question> = {
  _sample: SAMPLE_MARKER,
  id: "sample-question",
  lessonId: "sample-lesson",
  sectionId: null,
  type: "mcq",
  prompt: "SAMPLE_NOT_CONTENT",
  choices: ["SAMPLE_NOT_CONTENT 1", "SAMPLE_NOT_CONTENT 2", "SAMPLE_NOT_CONTENT 3"],
  correctAnswer: 0,
  explanation: "SAMPLE_NOT_CONTENT",
  difficulty: "easy",
  points: 1,
  tags: ["SAMPLE_NOT_CONTENT"],
  status: "pending_book",
  source: PENDING_SOURCE,
  updatedAt: at,
};

export const SAMPLE_EXAM: SampleRow<Exam> = {
  _sample: SAMPLE_MARKER,
  id: "sample-exam",
  title: "SAMPLE_NOT_CONTENT",
  description: "SAMPLE_NOT_CONTENT",
  kind: "practice",
  group: "exams",
  sectionIds: [],
  lessonIds: ["sample-lesson"],
  questionIds: ["sample-question"],
  durationMinutes: 10,
  totalPoints: 1,
  passingPercent: 50,
  revealAnswers: true,
  revealAnswersAfterSubmit: true,
  status: "pending_book",
  source: PENDING_SOURCE,
  updatedAt: at,
};
