import { PENDING_SOURCE, SAMPLE_MARKER, type Lesson, type SampleRow, type Section, type Unit } from "../types";

const at = "2026-01-01T00:00:00.000Z";

/**
 * EMPTY ON PURPOSE. Every row here must be read from the source book.
 * See PROGRESS.md for the fields the book has to supply.
 */

export const SAMPLE_UNIT: SampleRow<Unit> = {
  _sample: SAMPLE_MARKER,
  id: "sample-unit",
  title: "SAMPLE_NOT_CONTENT",
  description: "SAMPLE_NOT_CONTENT",
  order: 1,
  grade: "SAMPLE_NOT_CONTENT",
  term: "first",
  lessonIds: [],
  status: "pending_book",
  source: PENDING_SOURCE,
  updatedAt: at,
};

export const SAMPLE_LESSON: SampleRow<Lesson> = {
  _sample: SAMPLE_MARKER,
  id: "sample-lesson",
  unitId: "sample-unit",
  title: "SAMPLE_NOT_CONTENT",
  summary: "SAMPLE_NOT_CONTENT",
  order: 1,
  estimatedMinutes: 0,
  learningGoals: [],
  pageRange: null,
  keyTerms: [],
  summaryMustMemorize: [],
  summaryMustUnderstand: [],
  flashcards: [],
  teacherReview: [],
  sectionIds: [],
  experimentIds: [],
  examId: null,
  status: "pending_book",
  source: PENDING_SOURCE,
  updatedAt: at,
};

export const SAMPLE_SECTION: SampleRow<Section> = {
  _sample: SAMPLE_MARKER,
  id: "sample-section",
  lessonId: "sample-lesson",
  title: "SAMPLE_NOT_CONTENT",
  order: 1,
  kind: "explanation",
  pageRef: null,
  durationMinutes: 0,
  objective: "",
  opener: "",
  steps: [],
  examples: [],
  diagram: null,
  commonError: null,
  examPoint: "",
  videoId: null,
  audioFileId: null,
  status: "pending_book",
  source: PENDING_SOURCE,
  updatedAt: at,
};
