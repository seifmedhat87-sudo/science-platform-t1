import { describe, expect, it } from "vitest";

import { SAMPLE_NOT_CONTENT_TIMELINE } from "@/lib/content/data/whiteboards";
import { renderBoard } from "@/lib/whiteboard/renderer";
import { clampSpeed, computeDrift, describeSync, nextResumeTime, resolveAudioIntent, shouldAutoResume, shouldResync } from "@/lib/whiteboard/sync";
import {
  buildTrackSegments,
  clampTime,
  getCrossedPause,
  getEventProgress,
  getPausePoints,
  getTimelineDuration,
  getZoomState,
  sortTimeline,
  validateTimeline,
} from "@/lib/whiteboard/timeline";
import type { TimelineEvent, WhiteboardTimeline } from "@/lib/whiteboard/types";

const base: WhiteboardTimeline = {
  videoId: "v1",
  lessonId: "l1",
  sectionId: "s1",
  title: "SAMPLE_NOT_CONTENT",
  estimatedDuration: 10,
  audioFile: null,
  learningGoal: "SAMPLE_NOT_CONTENT",
  boardStyle: "paper",
  timeline: [],
};

const event = (over: Partial<TimelineEvent> & Pick<TimelineEvent, "id" | "type" | "at">): TimelineEvent =>
  ({ duration: 1, ...over }) as TimelineEvent;

describe("timeline helpers", () => {
  it("computes duration from the last event end", () => {
    const timeline = { timeline: [event({ id: "a", type: "write_text", at: 2, duration: 3, text: "x", x: 0, y: 0 })], estimatedDuration: 1 };
    expect(getTimelineDuration(timeline)).toBe(5);
  });

  it("clamps time inside the duration", () => {
    expect(clampTime(-4, 10)).toBe(0);
    expect(clampTime(44, 10)).toBe(10);
    expect(clampTime(Number.NaN, 10)).toBe(0);
  });

  it("progresses events linearly and holds at 1", () => {
    const e = event({ id: "a", type: "draw_shape", at: 2, duration: 2, shape: "rect", x: 0, y: 0, width: 10, height: 10 });
    expect(getEventProgress(e, 1)).toBe(0);
    expect(getEventProgress(e, 3)).toBe(0.5);
    expect(getEventProgress(e, 9)).toBe(1);
  });

  it("sorts events stably by start time", () => {
    const sorted = sortTimeline([
      event({ id: "b", type: "zoom", at: 3, scale: 1.2 }),
      event({ id: "a", type: "zoom", at: 1, scale: 1.2 }),
    ]);
    expect(sorted.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("finds pause points for questions and thinking", () => {
    const timeline = {
      timeline: [
        event({ id: "q", type: "show_question", at: 4, questionId: "qq", prompt: "p", choices: ["a", "b"], pauseForAnswer: true }),
        event({ id: "t", type: "pause_for_thinking", at: 8, prompt: "p", seconds: 5 }),
        event({ id: "q2", type: "show_question", at: 9, questionId: "q2", prompt: "p", choices: ["a", "b"] }),
      ],
    };
    const points = getPausePoints(timeline);
    expect(points).toHaveLength(2);
    expect(points[0].kind).toBe("question");
    expect(points[1].autoResumeSeconds).toBe(5);
  });

  it("detects a pause crossed between two frames", () => {
    const points = [{ eventId: "q", at: 4, kind: "question" as const, prompt: "p" }];
    expect(getCrossedPause(points, 3.9, 4.1)?.eventId).toBe("q");
    expect(getCrossedPause(points, 4.1, 4.2)).toBeNull();
    expect(getCrossedPause(points, 3.9, 4.1, ["q"])).toBeNull();
  });

  it("builds track segments within 0..100 percent", () => {
    const segments = buildTrackSegments({ timeline: SAMPLE_NOT_CONTENT_TIMELINE.timeline, estimatedDuration: 34 });
    expect(segments.length).toBe(SAMPLE_NOT_CONTENT_TIMELINE.timeline.length);
    for (const segment of segments) {
      expect(segment.leftPercent).toBeGreaterThanOrEqual(0);
      expect(segment.leftPercent + segment.widthPercent).toBeLessThanOrEqual(100.0001);
    }
  });

  it("accumulates zoom state", () => {
    const events = [
      event({ id: "z1", type: "zoom", at: 1, scale: 1.5, focus: { x: 100, y: 100 } }),
      event({ id: "z2", type: "zoom", at: 5, scale: 2, focus: { x: 200, y: 200 } }),
    ];
    expect(getZoomState(events, 0).zoom).toBe(1);
    expect(getZoomState(events, 3).zoom).toBe(1.5);
    expect(getZoomState(events, 6).focus).toEqual({ x: 200, y: 200 });
  });
});

describe("renderBoard", () => {
  const timeline = {
    timeline: [
      event({ id: "text", type: "write_text", at: 1, duration: 0, text: "SAMPLE_NOT_CONTENT", x: 100, y: 100 }),
      event({ id: "rect", type: "draw_shape", at: 2, duration: 0, shape: "rect", x: 10, y: 10, width: 50, height: 50 }),
      event({ id: "erase", type: "erase", at: 5, duration: 0, targetId: "rect" }),
      event({ id: "q", type: "show_question", at: 6, duration: 0, questionId: "qq", prompt: "p", choices: ["a", "b"] }),
      event({ id: "reveal", type: "reveal_answer", at: 8, duration: 0, questionId: "qq", answer: "SAMPLE_NOT_CONTENT" }),
    ],
  };

  it("returns an empty board before the first event", () => {
    expect(renderBoard(timeline, 0).elements).toHaveLength(0);
  });

  it("reveals elements as time advances", () => {
    expect(renderBoard(timeline, 1.5).elements.map((el) => el.id)).toEqual(["text"]);
    expect(renderBoard(timeline, 3).elements.map((el) => el.id)).toEqual(["text", "rect"]);
  });

  it("removes erased elements", () => {
    expect(renderBoard(timeline, 5.5).elements.map((el) => el.id)).toEqual(["text"]);
  });

  it("decorates a question with its revealed answer", () => {
    const state = renderBoard(timeline, 9);
    const question = state.elements.find((el) => el.id === "q");
    expect(question?.kind).toBe("question");
    if (question?.kind === "question") {
      expect(question.revealedAnswer).toBe("SAMPLE_NOT_CONTENT");
      expect(question.answered).toBe(false);
    }
    expect(renderBoard(timeline, 9, { answeredQuestionIds: ["qq"] }).elements.find((el) => el.id === "q")).toMatchObject({
      answered: true,
    });
  });

  it("produces the same board when seeking backwards", () => {
    const forward = renderBoard(timeline, 4);
    const backward = renderBoard(timeline, 4);
    expect(backward).toEqual(forward);
  });
});

describe("validateTimeline", () => {
  it("accepts the sample timeline", () => {
    const issues = validateTimeline(SAMPLE_NOT_CONTENT_TIMELINE);
    expect(issues.filter((issue) => issue.severity === "error")).toEqual([]);
  });

  it("rejects duplicate ids and empty timelines", () => {
    const issues = validateTimeline({ ...base, timeline: [] });
    expect(issues.some((issue) => issue.message.includes("فارغ"))).toBe(true);

    const duplicate = validateTimeline({
      ...base,
      timeline: [
        event({ id: "x", type: "write_text", at: 0, text: "a", x: 0, y: 0 }),
        event({ id: "x", type: "write_text", at: 1, text: "b", x: 0, y: 0 }),
      ],
    });
    expect(duplicate.some((issue) => issue.message.includes("مكرر"))).toBe(true);
  });

  it("rejects a reveal for a question that does not exist", () => {
    const issues = validateTimeline({
      ...base,
      timeline: [event({ id: "r", type: "reveal_answer", at: 1, questionId: "missing", answer: "x" })],
    });
    expect(issues.some((issue) => issue.path.includes("questionId"))).toBe(true);
  });
});

describe("sync helpers", () => {
  it("measures drift and resync threshold", () => {
    expect(computeDrift(4, 3.5)).toBeCloseTo(0.5);
    expect(shouldResync(4, 3.5)).toBe(true);
    expect(shouldResync(4, 3.9)).toBe(false);
    expect(shouldResync(4, 3.6, 0.5)).toBe(false);
  });

  it("pauses audio while the student answers", () => {
    expect(resolveAudioIntent({ playing: true, pausedForInteraction: true, audioReady: true, hasAudio: true })).toBe("pause");
    expect(resolveAudioIntent({ playing: true, pausedForInteraction: false, audioReady: true, hasAudio: true })).toBe("play");
    expect(resolveAudioIntent({ playing: true, pausedForInteraction: false, audioReady: true, hasAudio: false })).toBe("idle");
    expect(resolveAudioIntent({ playing: false, pausedForInteraction: false, audioReady: true, hasAudio: true })).toBe("pause");
  });

  it("auto-resumes thinking pauses only", () => {
    expect(shouldAutoResume({ eventId: "t", at: 1, kind: "thinking", prompt: "p", autoResumeSeconds: 5 }, 5)).toBe(true);
    expect(shouldAutoResume({ eventId: "t", at: 1, kind: "thinking", prompt: "p", autoResumeSeconds: 5 }, 4)).toBe(false);
    expect(shouldAutoResume({ eventId: "q", at: 1, kind: "question", prompt: "p" }, 99)).toBe(false);
  });

  it("resumes just after the pause point", () => {
    expect(nextResumeTime({ eventId: "q", at: 10, kind: "question", prompt: "p" })).toBe(10.08);
  });

  it("clamps playback speed", () => {
    expect(clampSpeed(4)).toBe(2);
    expect(clampSpeed(0.1)).toBe(0.5);
    expect(clampSpeed(Number.NaN)).toBe(1);
  });

  it("describes the sync state", () => {
    expect(describeSync({ hasAudio: false, audioReady: false, playing: false, pausedForInteraction: false })).toBe("no-audio");
    expect(describeSync({ hasAudio: true, audioReady: false, playing: true, pausedForInteraction: false })).toBe("loading");
    expect(describeSync({ hasAudio: true, audioReady: true, playing: true, pausedForInteraction: true })).toBe("paused");
    expect(describeSync({ hasAudio: true, audioReady: true, playing: true, pausedForInteraction: false, drift: 2 })).toBe("out-of-sync");
    expect(describeSync({ hasAudio: true, audioReady: true, playing: true, pausedForInteraction: false, drift: 0.1 })).toBe("synced");
  });
});
