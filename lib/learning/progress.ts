import type { Badge } from "@/lib/content/types";
import type {
  AwardedBadge,
  BadgeStats,
  LessonProgressInput,
  ProgressSummary,
  ReviewableLesson,
  ReviewRecommendation,
  WeakPoint,
} from "./types";
import type { LearningAnswer, Question } from "./types";

function round(value: number, digits = 1): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/**
 * Progress is weighted by sections, not lessons, so a long lesson counts more
 * than a one-section lesson. Percent is 0..100.
 */
export function calculateProgress(input: LessonProgressInput[]): ProgressSummary {
  const lessons = input.map((row) => {
    const totalSections = Math.max(0, row.totalSections);
    const completedSections = Math.min(Math.max(0, row.completedSections), totalSections);
    const percent = totalSections === 0 ? 0 : round((completedSections / totalSections) * 100);
    return {
      ...row,
      completedSections,
      totalSections,
      percent,
      completed: totalSections > 0 && completedSections >= totalSections,
    };
  });

  const totalSections = lessons.reduce((sum, row) => sum + row.totalSections, 0);
  const completedSections = lessons.reduce((sum, row) => sum + row.completedSections, 0);

  return {
    totalLessons: lessons.length,
    completedLessons: lessons.filter((row) => row.completed).length,
    startedLessons: lessons.filter((row) => row.completedSections > 0 && !row.completed).length,
    totalSections,
    completedSections,
    percent: totalSections === 0 ? 0 : round((completedSections / totalSections) * 100),
    lessons,
  };
}

/**
 * Groups answers by skill tag and returns the tags below `threshold` accuracy.
 * A tag needs at least `minAttempts` answers before it can be called weak.
 */
export function extractWeakPoints(
  answers: LearningAnswer[],
  questions: Question[],
  threshold = 0.6,
  minAttempts = 1,
): WeakPoint[] {
  const byQuestion = new Map(questions.map((question) => [question.id, question]));
  const stats = new Map<string, { tag: string; lessonId: string; correct: number; total: number }>();

  for (const answer of answers) {
    const question = byQuestion.get(answer.questionId);
    if (!question) continue;
    const tags = question.tags.length > 0 ? question.tags : ["untagged"];
    // Correctness is approximated here from the raw answer; calculateScore owns the
    // authoritative grade. This keeps weak-point extraction independent of scoring.
    const correct = isAnswerCorrect(question, answer);
    for (const tag of tags) {
      const key = `${question.lessonId}::${tag}`;
      const row = stats.get(key) ?? { tag, lessonId: question.lessonId, correct: 0, total: 0 };
      row.total += 1;
      if (correct) row.correct += 1;
      stats.set(key, row);
    }
  }

  return Array.from(stats.values())
    .filter((row) => row.total >= minAttempts)
    .map((row) => {
      const accuracy = row.total === 0 ? 0 : row.correct / row.total;
      return {
        tag: row.tag,
        lessonId: row.lessonId,
        correct: row.correct,
        total: row.total,
        accuracy: round(accuracy, 3),
        priority: round((1 - accuracy) * row.total, 3),
      };
    })
    .filter((row) => row.accuracy < threshold)
    .sort((a, b) => a.accuracy - b.accuracy || b.priority - a.priority);
}

function isAnswerCorrect(question: Question, answer: LearningAnswer): boolean {
  const value = answer.value;
  if (value === null || value === undefined) return false;
  if (Array.isArray(question.correctAnswer)) {
    const submitted = Array.isArray(value) ? value.map(String) : [];
    return (
      submitted.length === question.correctAnswer.length &&
      question.correctAnswer.every((item, index) => submitted[index] === String(item))
    );
  }
  if (typeof question.correctAnswer === "number") {
    const numeric = typeof value === "number" ? value : Number.parseInt(String(value), 10);
    return numeric === question.correctAnswer;
  }
  return String(value).trim() === String(question.correctAnswer).trim();
}

/**
 * Turns weak points into an ordered review list. Lessons the student has not
 * opened yet are only recommended when they share a weak tag.
 */
export function recommendReview(
  weakPoints: WeakPoint[],
  lessons: ReviewableLesson[],
  limit = 3,
): ReviewRecommendation[] {
  const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const grouped = new Map<string, ReviewRecommendation>();

  for (const point of weakPoints) {
    const lesson = lessonById.get(point.lessonId);
    const existing = grouped.get(point.lessonId);
    const priority = point.priority;
    if (existing) {
      existing.priority = round(existing.priority + priority, 3);
      existing.attempts += point.total;
      existing.accuracy = Math.min(existing.accuracy, point.accuracy);
      if (!existing.tag) existing.tag = point.tag;
      continue;
    }
    grouped.set(point.lessonId, {
      lessonId: point.lessonId,
      lessonTitle: lesson?.title ?? "",
      reason: "low_accuracy",
      accuracy: point.accuracy,
      attempts: point.total,
      priority: round(priority, 3),
      tag: point.tag,
    });
  }

  return Array.from(grouped.values())
    .filter((row) => row.lessonTitle !== "" || lessonById.has(row.lessonId))
    .sort((a, b) => b.priority - a.priority || a.accuracy - b.accuracy)
    .slice(0, Math.max(0, limit));
}

function criterionLabel(badge: Badge): string {
  const criteria = badge.criteria;
  switch (criteria.type) {
    case "lessons_completed":
      return `${criteria.count} دروس مكتملة`;
    case "streak_days":
      return `${criteria.count} أيام متتابعة`;
    case "experiments_completed":
      return `${criteria.count} تجارب مكتملة`;
    case "average_score":
      return `متوسط ${criteria.minPercent}% في ${criteria.minExams} اختبارات`;
    case "perfect_exams":
      return `${criteria.count} اختبارات كاملة`;
    default:
      return "معيار غير معروف";
  }
}

function meetsCriterion(badge: Badge, stats: BadgeStats): boolean {
  const criteria = badge.criteria;
  switch (criteria.type) {
    case "lessons_completed":
      return stats.lessonsCompleted >= criteria.count;
    case "streak_days":
      return stats.streakDays >= criteria.count;
    case "experiments_completed":
      return stats.experimentsCompleted >= criteria.count;
    case "average_score": {
      if (stats.examPercents.length < criteria.minExams) return false;
      const average = stats.examPercents.reduce((sum, value) => sum + value, 0) / stats.examPercents.length;
      return average >= criteria.minPercent;
    }
    case "perfect_exams":
      return stats.perfectExams >= criteria.count;
    default:
      return false;
  }
}

/** Returns badges the student has earned and does not already own. */
export function awardBadges(
  stats: BadgeStats,
  badges: Badge[],
  ownedBadgeIds: string[] = [],
  awardedAt = new Date().toISOString(),
): AwardedBadge[] {
  const owned = new Set(ownedBadgeIds);
  return badges
    .filter((badge) => !owned.has(badge.id) && meetsCriterion(badge, stats))
    .map((badge) => ({
      badgeId: badge.id,
      code: badge.code,
      title: badge.title,
      awardedAt,
      criterion: criterionLabel(badge),
    }));
}
