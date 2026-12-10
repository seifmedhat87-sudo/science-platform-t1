/**
 * Domain model for the science-learning platform.
 *
 * Every row below is shaped to match the Supabase tables in
 * `supabase/migrations/`. The source book has not arrived, so every content
 * table ships empty and the only sample rows are tagged `SAMPLE_NOT_CONTENT`.
 *
 * What the book must supply, per row, is captured by `SourceRef`: a page
 * number, a short locator inside the page, and the verification flag. Nothing
 * becomes `published` without a verified `SourceRef`.
 */

export type ID = string;

export type Role = "student" | "teacher" | "admin";

/** Where a row came from in the printed source book. */
export interface SourceRef {
  /** 1-based page number in the source book. */
  page: number | null;
  /** Human locator inside the page, e.g. "الفقرة الثانية" or "شكل 3". */
  locator: string | null;
  /** Edition / print run the page number refers to. */
  edition: string | null;
  /** `pending_book` until a human has read the page and confirmed the row. */
  verification: "pending_book" | "verified";
  /** Who verified it, and when. */
  verifiedBy?: string | null;
  verifiedAt?: string | null;
}

export type ContentStatus = "pending_book" | "draft" | "in_review" | "published";

export interface ContentMeta {
  status: ContentStatus;
  source: SourceRef;
  /** ISO timestamp of the last edit. */
  updatedAt: string;
}

export const PENDING_SOURCE: SourceRef = {
  page: null,
  locator: null,
  edition: null,
  verification: "pending_book",
};


/** Printed page range a lesson covers, e.g. 5–7. */
export interface PageRange {
  from: number | null;
  to: number | null;
}

/** One explained step inside a section, straight from the book's paragraph. */
export interface LessonStep {
  id: string;
  order: number;
  title: string;
  body: string;
  pageRef: string | null;
}

export interface SectionExample {
  text: string;
  pageRef: string | null;
}

export interface SectionDiagram {
  figureId: string | null;
  title: string;
  description: string;
  labels: string[];
  pageRef: string | null;
}

export interface CommonError {
  wrong: string;
  right: string;
  why: string;
}

export interface KeyTerm {
  term: string;
  definition: string;
  pageRef: string | null;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  pageRef: string | null;
}

/** A line the content producer flagged for a human teacher to check. */
export interface TeacherReviewItem {
  id: string;
  text: string;
  lessonId: string | null;
  sectionId: string | null;
  pageRef: string | null;
}

/** A printed figure and the SVG (if any) that reproduces it. */
export interface Figure {
  figureId: string;
  bookLabel: string;
  page: string | null;
  sectionId: string | null;
  caption: string;
  description: string;
  needsTeacherReview: boolean;
  /** The reason the content producer gave, verbatim, when a figure is flagged. */
  reviewReason: string | null;
  /** Path relative to `public/figures/`, or null when the figure has no drawing. */
  svg: string | null;
  note: string | null;
}

/** A printed experiment card kept outside `experiments.json`. */
export interface ExperimentReviewCard {
  lessonId: string;
  sectionId: string;
  title: string;
  pageRef: string | null;
  body: string;
}

export interface Profile {
  id: ID;
  fullName: string;
  role: Role;
  email: string;
  classId: ID | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface SchoolClass {
  id: ID;
  name: string;
  grade: string;
  teacherId: ID;
  academicYear: string;
  studentIds: ID[];
}

export interface Unit extends ContentMeta {
  id: ID;
  title: string;
  description: string;
  order: number;
  grade: string;
  term: "first" | "second";
  lessonIds: ID[];
}

export interface Lesson extends ContentMeta {
  id: ID;
  unitId: ID;
  title: string;
  summary: string;
  order: number;
  estimatedMinutes: number;
  pageRange: PageRange | null;
  learningGoals: string[];
  keyTerms: KeyTerm[];
  summaryMustMemorize: string[];
  summaryMustUnderstand: string[];
  flashcards: Flashcard[];
  teacherReview: TeacherReviewItem[];
  sectionIds: ID[];
  experimentIds: ID[];
  examId: ID | null;
}

export type SectionKind = "explanation" | "experiment" | "summary" | "exercise";

export interface Section extends ContentMeta {
  id: ID;
  lessonId: ID;
  title: string;
  order: number;
  kind: SectionKind;
  /** Printed page(s) the section comes from, e.g. "5" or "12-13". */
  pageRef: string | null;
  durationMinutes: number;
  objective: string;
  opener: string;
  steps: LessonStep[];
  examples: SectionExample[];
  diagram: SectionDiagram | null;
  commonError: CommonError | null;
  examPoint: string;
  /** Whiteboard timeline that teaches this section, if any. */
  videoId: ID | null;
  /** Audio narration for this section, if any. */
  audioFileId: ID | null;
}

export interface AudioFile extends ContentMeta {
  id: ID;
  lessonId: ID;
  sectionId: ID;
  /** File name inside `public/audio/`, produced by `tools/tts/generate_audio.py`. */
  fileName: string;
  /** Public URL, e.g. `/audio/lesson-01-section-01.mp3`. */
  url: string;
  durationSeconds: number;
  /** Engine and voice used, e.g. `piper` / `ar_JO-kareem-medium`. */
  engine: string;
  voice: string;
  sampleRate: number;
  /** Checksum from `audio-manifest.json`, used to detect stale audio. */
  checksum: string | null;
}

export type QuestionType =
  | "mcq"
  | "true_false"
  | "fill_blank"
  | "short_answer"
  | "calculation"
  | "ordering"
  | "matching";

export type Difficulty = "easy" | "medium" | "hard";

export interface Question extends ContentMeta {
  id: ID;
  lessonId: ID;
  sectionId: ID | null;
  type: QuestionType;
  prompt: string;
  /** Choices for `mcq`; left/right pairs for `matching`. */
  choices: string[];
  /** Index for mcq/true_false, canonical string for short_answer, ordered ids for ordering. */
  correctAnswer: string | number | string[];
  explanation: string;
  difficulty: Difficulty;
  points: number;
  /** Skill tags used by `extractWeakPoints` and `recommendReview`. */
  tags: string[];
  /** Printed page the question is built on; shown with every question. */
  pageRef?: string | null;
  /** Content skill label, e.g. تذكر / فهم / تطبيق / تحليل. */
  skill?: string | null;
  feedbackCorrect?: string;
  feedbackWrong?: string;
  examImportance?: string | null;
  /** Order inside the bank, as printed by the content pipeline. */
  index?: number;
  /** Where the row came from, in the content producer's own words. */
  sourceLabel?: string;
  /** True when the answer is derived rather than printed, so the UI marks it. */
  needsTeacherReview?: boolean;
}

export type ExamKind = "quiz" | "exam" | "practice";

export interface Exam extends ContentMeta {
  id: ID;
  title: string;
  description: string;
  kind: ExamKind;
  /** Which group in `exams.json` produced it: section, lesson, unit, mock, gifted… */
  group: string;
  lessonIds: ID[];
  sectionIds: ID[];
  questionIds: ID[];
  durationMinutes: number;
  totalPoints: number;
  passingPercent: number;
  /** Whether answers are revealed after submission. */
  revealAnswers: boolean;
  revealAnswersAfterSubmit: boolean;
}

export interface Answer {
  questionId: ID;
  /** Raw value the student submitted. */
  value: string | number | string[] | null;
  isCorrect: boolean;
  pointsAwarded: number;
  timeSpentSeconds: number;
}

export type AttemptStatus = "in_progress" | "submitted" | "graded";

export interface Attempt {
  id: ID;
  examId: ID;
  studentId: ID;
  startedAt: string;
  submittedAt: string | null;
  status: AttemptStatus;
  answers: Answer[];
  score: number;
  maxScore: number;
  percent: number;
}

export interface ProgressRow {
  id: ID;
  studentId: ID;
  lessonId: ID;
  completedSectionIds: ID[];
  totalSections: number;
  percent: number;
  lastActivityAt: string;
}

export interface Badge extends ContentMeta {
  id: ID;
  code: string;
  title: string;
  description: string;
  icon: string;
  criteria: BadgeCriteria;
}

export type BadgeCriteria =
  | { type: "lessons_completed"; count: number }
  | { type: "streak_days"; count: number }
  | { type: "experiments_completed"; count: number }
  | { type: "average_score"; minPercent: number; minExams: number }
  | { type: "perfect_exams"; count: number };

export interface UserBadge {
  id: ID;
  userId: ID;
  badgeId: ID;
  awardedAt: string;
}

export interface DailyChallenge {
  id: ID;
  /** Local date, `YYYY-MM-DD`. */
  date: string;
  title: string;
  questionId: ID;
  points: number;
  lessonId: ID | null;
}

/** Marks a row as fabricated scaffolding, never real curriculum. */
export const SAMPLE_MARKER = "SAMPLE_NOT_CONTENT" as const;

export type SampleRow<T> = T & { _sample: typeof SAMPLE_MARKER };

export function isSampleRow(row: unknown): boolean {
  return Boolean(row && typeof row === "object" && (row as { _sample?: string })._sample === SAMPLE_MARKER);
}
