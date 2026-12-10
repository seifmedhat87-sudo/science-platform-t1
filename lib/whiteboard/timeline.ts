import type {
  BoardPoint,
  PausePoint,
  TimelineEvent,
  TimelineIssue,
  TimelineTrackSegment,
  WhiteboardTimeline,
} from "./types";

export const DEFAULT_EVENT_DURATION = 0.8;
export const MIN_EVENT_DURATION = 0;

export function getEventEnd(event: TimelineEvent): number {
  return event.at + Math.max(MIN_EVENT_DURATION, event.duration ?? 0);
}

/** Total playable length: the later of the declared estimate and the last event end. */
export function getTimelineDuration(timeline: Pick<WhiteboardTimeline, "timeline" | "estimatedDuration">): number {
  const lastEnd = timeline.timeline.reduce((max, event) => Math.max(max, getEventEnd(event)), 0);
  return Math.max(0, timeline.estimatedDuration || 0, lastEnd);
}

export function clampTime(time: number, duration: number): number {
  if (!Number.isFinite(time)) return 0;
  return Math.min(Math.max(0, time), Math.max(0, duration));
}

/** Stable sort by start time, then by original order. */
export function sortTimeline(events: TimelineEvent[]): TimelineEvent[] {
  return events
    .map((event, index) => ({ event, index }))
    .sort((a, b) => a.event.at - b.event.at || a.index - b.index)
    .map((entry) => entry.event);
}

export function isEventStarted(event: TimelineEvent, time: number): boolean {
  return time >= event.at;
}

export function getEventProgress(event: TimelineEvent, time: number): number {
  if (time < event.at) return 0;
  const duration = Math.max(0, event.duration ?? 0);
  if (duration === 0) return 1;
  return Math.min(1, (time - event.at) / duration);
}

export function getActiveEvents(events: TimelineEvent[], time: number): TimelineEvent[] {
  return events.filter((event) => isEventStarted(event, time));
}

/** Index of the last event that has started at `time`, or -1. Assumes sorted input. */
export function findEventIndexAt(events: TimelineEvent[], time: number): number {
  let low = 0;
  let high = events.length - 1;
  let result = -1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (events[mid].at <= time) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return result;
}

export function getNextEventTime(events: TimelineEvent[], time: number): number | null {
  const next = events.find((event) => event.at > time + 0.01);
  return next ? next.at : null;
}

export function getPreviousEventTime(events: TimelineEvent[], time: number): number | null {
  const previous = [...events].reverse().find((event) => event.at < time - 0.01);
  return previous ? previous.at : null;
}

/**
 * Points where playback must stop for the student: an interactive question or a
 * "pause for thinking" prompt. Ordered by time.
 */
export function getPausePoints(timeline: Pick<WhiteboardTimeline, "timeline">): PausePoint[] {
  const points: PausePoint[] = [];
  for (const event of timeline.timeline) {
    if (event.type === "show_question" && event.pauseForAnswer) {
      points.push({
        eventId: event.id,
        at: event.at,
        kind: "question",
        prompt: event.prompt,
        questionId: event.questionId,
        choices: event.choices,
        correctIndex: event.correctIndex,
      });
    }
    if (event.type === "pause_for_thinking") {
      points.push({
        eventId: event.id,
        at: event.at,
        kind: "thinking",
        prompt: event.prompt,
        autoResumeSeconds: Math.max(0, event.seconds),
      });
    }
  }
  return points.sort((a, b) => a.at - b.at);
}

export function getNextPause(
  points: PausePoint[],
  time: number,
  consumed: Iterable<string> = [],
): PausePoint | null {
  const seen = new Set(consumed);
  for (const point of points) {
    if (point.at > time + 0.001 && !seen.has(point.eventId)) return point;
  }
  return null;
}

/** The pause point the playhead has just crossed, if it has not been consumed. */
export function getCrossedPause(
  points: PausePoint[],
  fromTime: number,
  toTime: number,
  consumed: Iterable<string> = [],
): PausePoint | null {
  const seen = new Set(consumed);
  for (const point of points) {
    if (point.at > fromTime + 0.001 && point.at <= toTime + 0.001 && !seen.has(point.eventId)) return point;
  }
  return null;
}

export function buildTrackSegments(timeline: Pick<WhiteboardTimeline, "timeline" | "estimatedDuration">): TimelineTrackSegment[] {
  const duration = Math.max(1, getTimelineDuration(timeline));
  return sortTimeline(timeline.timeline).map((event) => {
    const start = clampTime(event.at, duration);
    const end = clampTime(getEventEnd(event), duration);
    const width = Math.max(0.6, ((end - start) / duration) * 100);
    const left = (start / duration) * 100;
    return {
      id: event.id,
      type: event.type,
      label: event.label ?? event.type,
      start,
      end,
      leftPercent: Math.min(100 - width, left),
      widthPercent: width,
    };
  });
}

/** Folds events into a lookup of the last zoom state at or before `time`. */
export function getZoomState(events: TimelineEvent[], time: number): { zoom: number; focus: BoardPoint } {
  let zoom = 1;
  let focus: BoardPoint = { x: 500, y: 300 };
  for (const event of events) {
    if (event.type !== "zoom" || event.at > time) continue;
    zoom = Math.min(3, Math.max(0.5, event.scale));
    if (event.focus) focus = event.focus;
  }
  return { zoom, focus };
}

/**
 * Structural validation. Returns errors (the timeline cannot play) and warnings
 * (it plays but the result is suspicious). Used by tests and by the content
 * pipeline before a timeline is accepted.
 */
export function validateTimeline(timeline: WhiteboardTimeline): TimelineIssue[] {
  const issues: TimelineIssue[] = [];
  const ids = new Set<string>();
  const questionIds = new Set<string>();

  if (!timeline.videoId) issues.push({ severity: "error", path: "videoId", message: "videoId مطلوب" });
  if (!timeline.lessonId) issues.push({ severity: "error", path: "lessonId", message: "lessonId مطلوب" });
  if (!timeline.timeline.length) {
    issues.push({ severity: "error", path: "timeline", message: "التايم لاين فارغ" });
    return issues;
  }

  for (const [index, event] of timeline.timeline.entries()) {
    const path = `timeline[${index}]`;
    if (!event.id) issues.push({ severity: "error", path: `${path}.id`, message: "المعرّف مطلوب" });
    else if (ids.has(event.id)) issues.push({ severity: "error", path: `${path}.id`, message: `معرّف مكرر: ${event.id}` });
    else ids.add(event.id);

    if (!Number.isFinite(event.at) || event.at < 0) {
      issues.push({ severity: "error", path: `${path}.at`, message: "الوقت يجب أن يكون رقمًا غير سالب" });
    }
    if (!Number.isFinite(event.duration) || event.duration < 0) {
      issues.push({ severity: "error", path: `${path}.duration`, message: "المدة يجب أن تكون غير سالبة" });
    }
    if (event.type === "show_question") {
      questionIds.add(event.questionId);
      // A free-text question on the board carries no choices; one lone choice is broken.
      if (event.choices.length === 1) {
        issues.push({ severity: "error", path: `${path}.choices`, message: "السؤال بخيار واحد فقط" });
      }
      if (event.pauseForAnswer && event.correctIndex === undefined) {
        issues.push({ severity: "warning", path: `${path}.correctIndex`, message: "لا يوجد جواب صحيح للتحقق" });
      }
    }
    if (event.type === "reveal_answer" && !event.answer) {
      issues.push({ severity: "error", path: `${path}.answer`, message: "الإجابة المكشوفة فارغة" });
    }
    if (event.type === "zoom" && (event.scale < 0.5 || event.scale > 3)) {
      issues.push({ severity: "warning", path: `${path}.scale`, message: "التكبير خارج المدى 0.5..3" });
    }
    if (event.type === "show_image" && !event.src) {
      issues.push({ severity: "error", path: `${path}.src`, message: "مسار الصورة مطلوب" });
    }
  }

  for (const [index, event] of timeline.timeline.entries()) {
    if (event.type === "reveal_answer" && !questionIds.has(event.questionId)) {
      issues.push({
        severity: "error",
        path: `timeline[${index}].questionId`,
        message: `لا يوجد سؤال بالمعرّف ${event.questionId}`,
      });
    }
  }

  const sorted = sortTimeline(timeline.timeline);
  if (sorted.some((event, index) => event !== timeline.timeline[index])) {
    issues.push({ severity: "warning", path: "timeline", message: "الأحداث غير مرتبة زمنيًا" });
  }

  const duration = getTimelineDuration(timeline);
  if (timeline.estimatedDuration > 0 && Math.abs(duration - timeline.estimatedDuration) > 2) {
    issues.push({
      severity: "warning",
      path: "estimatedDuration",
      message: `المدة المعلنة ${timeline.estimatedDuration}ث والمحسوبة ${duration}ث`,
    });
  }
  if (timeline.audioFile !== null && !timeline.audioFile.startsWith("/")) {
    issues.push({ severity: "warning", path: "audioFile", message: "مسار الصوت يفضل أن يبدأ بـ /" });
  }

  return issues;
}

export function isValidTimeline(timeline: WhiteboardTimeline): boolean {
  return validateTimeline(timeline).every((issue) => issue.severity !== "error");
}
