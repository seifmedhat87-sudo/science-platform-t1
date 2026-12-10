import { describe, expect, it } from "vitest";

import { awardBadges, calculateProgress, extractWeakPoints, recommendReview } from "@/lib/learning/progress";
import type { Badge } from "@/lib/content/types";
import { PENDING_SOURCE } from "@/lib/content/types";
import { makeQuestion } from "./fixtures";

describe("calculateProgress", () => {
  it("returns zeros for no lessons", () => {
    const result = calculateProgress([]);
    expect(result).toMatchObject({ totalLessons: 0, completedLessons: 0, percent: 0, totalSections: 0 });
  });

  it("weights progress by sections, not lessons", () => {
    const result = calculateProgress([
      { lessonId: "l1", completedSections: 1, totalSections: 1 },
      { lessonId: "l2", completedSections: 0, totalSections: 9 },
    ]);
    expect(result.percent).toBe(10);
    expect(result.completedLessons).toBe(1);
    expect(result.startedLessons).toBe(0);
    expect(result.totalSections).toBe(10);
  });

  it("clamps completed sections and marks finished lessons", () => {
    const result = calculateProgress([{ lessonId: "l1", completedSections: 5, totalSections: 3 }]);
    expect(result.lessons[0].completedSections).toBe(3);
    expect(result.lessons[0].completed).toBe(true);
    expect(result.percent).toBe(100);
  });

  it("does not treat a zero-section lesson as complete", () => {
    const result = calculateProgress([{ lessonId: "l1", completedSections: 0, totalSections: 0 }]);
    expect(result.lessons[0].completed).toBe(false);
    expect(result.percent).toBe(0);
  });
});

describe("extractWeakPoints", () => {
  const questions = [
    makeQuestion({ id: "q1", lessonId: "l1", tags: ["tag-a"] }),
    makeQuestion({ id: "q2", lessonId: "l1", tags: ["tag-a"] }),
    makeQuestion({ id: "q3", lessonId: "l1", tags: ["tag-b"] }),
  ];

  it("flags tags below the accuracy threshold", () => {
    const points = extractWeakPoints(
      [
        { questionId: "q1", value: 0 },
        { questionId: "q2", value: 1 },
        { questionId: "q3", value: 0 },
      ],
      questions,
    );
    expect(points).toHaveLength(1);
    expect(points[0]).toMatchObject({ tag: "tag-a", correct: 1, total: 2, accuracy: 0.5 });
  });

  it("ignores tags with too few attempts", () => {
    const points = extractWeakPoints([{ questionId: "q1", value: 1 }], questions, 0.6, 2);
    expect(points).toHaveLength(0);
  });

  it("sorts by accuracy then priority", () => {
    const many = [
      makeQuestion({ id: "q1", lessonId: "l1", tags: ["a"] }),
      makeQuestion({ id: "q2", lessonId: "l1", tags: ["a"] }),
      makeQuestion({ id: "q3", lessonId: "l1", tags: ["b"] }),
      makeQuestion({ id: "q4", lessonId: "l1", tags: ["b"] }),
      makeQuestion({ id: "q5", lessonId: "l1", tags: ["b"] }),
    ];
    const points = extractWeakPoints(
      [
        { questionId: "q1", value: 1 },
        { questionId: "q2", value: 1 },
        { questionId: "q3", value: 1 },
        { questionId: "q4", value: 1 },
        { questionId: "q5", value: 1 },
      ],
      many,
    );
    expect(points[0].tag).toBe("b");
    expect(points[1].tag).toBe("a");
  });

  it("returns nothing when every answer is correct", () => {
    const points = extractWeakPoints(
      [
        { questionId: "q1", value: 0 },
        { questionId: "q2", value: 0 },
        { questionId: "q3", value: 0 },
      ],
      questions,
    );
    expect(points).toHaveLength(0);
  });
});

describe("recommendReview", () => {
  const lessons = [
    { id: "l1", title: "SAMPLE_NOT_CONTENT", unitId: "u1", tags: ["a"] },
    { id: "l2", title: "SAMPLE_NOT_CONTENT", unitId: "u1", tags: ["b"] },
  ];

  it("orders by priority and limits the result", () => {
    const recommendations = recommendReview(
      [
        { tag: "a", lessonId: "l1", correct: 1, total: 4, accuracy: 0.25, priority: 3 },
        { tag: "b", lessonId: "l2", correct: 3, total: 4, accuracy: 0.75, priority: 1 },
      ],
      lessons,
      1,
    );
    expect(recommendations).toHaveLength(1);
    expect(recommendations[0].lessonId).toBe("l1");
  });

  it("merges several weak tags from the same lesson", () => {
    const recommendations = recommendReview(
      [
        { tag: "a", lessonId: "l1", correct: 0, total: 1, accuracy: 0, priority: 1 },
        { tag: "b", lessonId: "l1", correct: 1, total: 2, accuracy: 0.5, priority: 0.5 },
      ],
      lessons,
    );
    expect(recommendations).toHaveLength(1);
    expect(recommendations[0].attempts).toBe(3);
    expect(recommendations[0].priority).toBe(1.5);
  });

  it("returns an empty list for no weak points", () => {
    expect(recommendReview([], lessons)).toEqual([]);
  });
});

describe("awardBadges", () => {
  const badge = (over: Partial<Badge>): Badge => ({
    id: "b1",
    code: "code",
    title: "SAMPLE_NOT_CONTENT",
    description: "",
    icon: "Award",
    criteria: { type: "lessons_completed", count: 3 },
    status: "published",
    source: PENDING_SOURCE,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...over,
  });

  const stats = {
    lessonsCompleted: 4,
    streakDays: 2,
    experimentsCompleted: 1,
    examPercents: [80, 90],
    perfectExams: 0,
  };

  it("awards badges whose criteria are met", () => {
    const awarded = awardBadges(stats, [badge({})], [], "2026-01-01T00:00:00.000Z");
    expect(awarded).toHaveLength(1);
    expect(awarded[0].criterion).toContain("3");
  });

  it("skips badges the student already owns", () => {
    expect(awardBadges(stats, [badge({})], ["b1"])).toHaveLength(0);
  });

  it("checks average score against the exam count", () => {
    const average = badge({ id: "b2", criteria: { type: "average_score", minPercent: 85, minExams: 3 } });
    expect(awardBadges(stats, [average])).toHaveLength(0);
    const two = badge({ id: "b3", criteria: { type: "average_score", minPercent: 85, minExams: 2 } });
    expect(awardBadges(stats, [two])).toHaveLength(1);
  });

  it("does not award a streak badge early", () => {
    const streak = badge({ id: "b4", criteria: { type: "streak_days", count: 7 } });
    expect(awardBadges(stats, [streak])).toHaveLength(0);
  });
});
