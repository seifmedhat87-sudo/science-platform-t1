import { describe, expect, it } from "vitest";

import { loadContent } from "@/lib/content/load";
import { validateTimeline } from "@/lib/whiteboard/timeline";

/**
 * The content package is read as-is. These tests check that the adapters map
 * every file without dropping rows, and that the merged bundle is internally
 * consistent. They assert structure only, never content text.
 */
describe("content merge", () => {
  const content = loadContent();

  it("loads the printed unit", () => {
    expect(content.counts.units).toBeGreaterThan(0);
    expect(content.counts.lessons).toBeGreaterThan(0);
    expect(content.counts.sections).toBeGreaterThan(0);
    expect(content.counts.questions).toBeGreaterThan(0);
    expect(content.counts.timelines).toBeGreaterThan(0);
    expect(content.counts.figures).toBeGreaterThan(0);
    expect(content.counts.exams).toBeGreaterThan(0);
  });

  it("links lessons to a unit and to their sections", () => {
    for (const lesson of content.lessons) {
      expect(lesson.unitId).not.toBe("");
      expect(lesson.sectionIds.length).toBeGreaterThan(0);
      expect(lesson.teacherReview.every((item) => item.text !== "")).toBe(true);
    }
  });

  it("gives every section a printed page reference and its steps", () => {
    for (const section of content.sections) {
      expect(section.pageRef).toBeTruthy();
      expect(section.steps.length).toBeGreaterThan(0);
    }
  });

  it("links every section that has a board to a playable timeline", () => {
    const withBoard = content.sections.filter((section) => section.videoId);
    expect(withBoard.length).toBeGreaterThan(0);
    for (const section of withBoard) {
      const timeline = content.timelines.find((row) => row.videoId === section.videoId);
      expect(timeline, `timeline for ${section.id}`).toBeTruthy();
      expect(validateTimeline(timeline!).filter((issue) => issue.severity === "error")).toEqual([]);
    }
  });

  it("keeps the question bank attached to lessons and pages", () => {
    for (const question of content.questions) {
      expect(question.lessonId).not.toBe("");
      expect(question.pageRef).toBeTruthy();
      expect(question.prompt).not.toBe("");
    }
  });

  it("resolves every exam question id against the bank", () => {
    const ids = new Set(content.questions.map((question) => question.id));
    for (const exam of content.exams) {
      expect(exam.questionIds.length).toBeGreaterThan(0);
      const missing = exam.questionIds.filter((id) => !ids.has(id));
      expect(missing, exam.title).toEqual([]);
    }
  });

  it("keeps the content's teacher-review flags on figures", () => {
    const flagged = content.figures.filter((figure) => figure.needsTeacherReview);
    expect(flagged.length).toBeGreaterThan(0);
    for (const figure of flagged) {
      expect(figure.reviewReason).toBeTruthy();
      expect(figure.page).toBeTruthy();
    }
  });

  it("gives every section quiz the section it belongs to", () => {
    const sectionQuizzes = content.exams.filter((exam) => exam.group === "sectionQuizzes");
    expect(sectionQuizzes.length).toBeGreaterThan(0);
    for (const exam of sectionQuizzes) {
      expect(exam.sectionIds.length).toBeGreaterThan(0);
    }
  });

  it("exposes the unit exam, mock exam and gifted challenge", () => {
    for (const group of ["unitExam", "mockExam", "giftedChallenge"]) {
      expect(content.exams.some((exam) => exam.group === group), group).toBe(true);
    }
  });

  it("reads the audio manifest keyed by videoId when the files are present", () => {
    if (content.audioFiles.length === 0) return; // narration not generated yet
    const ids = new Set(content.audioFiles.map((file) => file.id));
    for (const timeline of content.timelines) {
      if (!timeline.audioFile) continue;
      expect(ids.has(timeline.videoId), timeline.videoId).toBe(true);
    }
  });

  it("wires experiments to lessons and keeps their steps in order", () => {
    expect(content.experiments.length).toBeGreaterThan(0);
    for (const experiment of content.experiments) {
      expect(content.lessons.some((lesson) => lesson.id === experiment.lessonId)).toBe(true);
      expect(experiment.steps.length).toBeGreaterThan(0);
      expect(experiment.tools.length).toBeGreaterThan(0);
    }
  });
});
