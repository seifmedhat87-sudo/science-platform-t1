import type { Difficulty, ID, Question } from "@/lib/content/types";

export interface LearningAnswer {
  questionId: ID;
  value: string | number | string[] | null;
  timeSpentSeconds?: number;
}

export interface ScoreBreakdownRow {
  correct: number;
  total: number;
  score: number;
  maxScore: number;
}

export interface QuestionScore {
  questionId: ID;
  correct: boolean;
  pointsAwarded: number;
  points: number;
}

export interface ScoreResult {
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  byDifficulty: Record<Difficulty, ScoreBreakdownRow>;
  byTag: Record<string, { correct: number; total: number; accuracy: number }>;
  perQuestion: QuestionScore[];
}

export interface LessonProgressInput {
  lessonId: ID;
  completedSections: number;
  totalSections: number;
  lastActivityAt?: string | null;
}

export interface LessonProgressRow extends LessonProgressInput {
  percent: number;
  completed: boolean;
}

export interface ProgressSummary {
  totalLessons: number;
  completedLessons: number;
  startedLessons: number;
  totalSections: number;
  completedSections: number;
  percent: number;
  lessons: LessonProgressRow[];
}

export interface WeakPoint {
  tag: string;
  lessonId: ID;
  correct: number;
  total: number;
  accuracy: number;
  priority: number;
}

export interface ReviewableLesson {
  id: ID;
  title: string;
  unitId: ID;
  tags: string[];
}

export interface ReviewRecommendation {
  lessonId: ID;
  lessonTitle: string;
  reason: "low_accuracy" | "unseen_tag" | "weakest_unit";
  accuracy: number;
  attempts: number;
  priority: number;
  tag: string | null;
}

export interface BadgeStats {
  lessonsCompleted: number;
  streakDays: number;
  experimentsCompleted: number;
  examPercents: number[];
  perfectExams: number;
}

export interface AwardedBadge {
  badgeId: ID;
  code: string;
  title: string;
  awardedAt: string;
  criterion: string;
}

export type { Question };
