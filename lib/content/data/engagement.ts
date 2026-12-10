import { PENDING_SOURCE, SAMPLE_MARKER, type Badge, type DailyChallenge, type ProgressRow, type SampleRow, type UserBadge } from "../types";

const at = "2026-01-01T00:00:00.000Z";

/** Progress and rewards are per-student records; empty until real accounts exist. */

export const SAMPLE_BADGE: SampleRow<Badge> = {
  _sample: SAMPLE_MARKER,
  id: "sample-badge",
  code: "SAMPLE_NOT_CONTENT",
  title: "SAMPLE_NOT_CONTENT",
  description: "SAMPLE_NOT_CONTENT",
  icon: "Award",
  criteria: { type: "lessons_completed", count: 1 },
  status: "pending_book",
  source: PENDING_SOURCE,
  updatedAt: at,
};

export const SAMPLE_PROGRESS_ROW: SampleRow<ProgressRow> = {
  _sample: SAMPLE_MARKER,
  id: "sample-progress",
  studentId: "sample-profile",
  lessonId: "sample-lesson",
  completedSectionIds: [],
  totalSections: 0,
  percent: 0,
  lastActivityAt: at,
};

export const SAMPLE_DAILY_CHALLENGE: SampleRow<DailyChallenge> = {
  _sample: SAMPLE_MARKER,
  id: "sample-daily-challenge",
  date: "2026-01-01",
  title: "SAMPLE_NOT_CONTENT",
  questionId: "sample-question",
  points: 0,
  lessonId: null,
};
