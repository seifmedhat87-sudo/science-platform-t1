import type {
  BoardElement,
  BoardPoint,
  CompareColumn,
  RenderedCompare,
  RenderedExperimentStep,
  RenderedHighlight,
  RenderedImage,
  RenderedLabel,
  RenderedQuestion,
  RenderedResult,
  RenderedShape,
  RenderedTable,
  RenderedText,
  TimelineEvent,
  WhiteboardTimeline,
} from "./types";
import { getEventProgress, getZoomState, sortTimeline } from "./timeline";

const INK = "hsl(var(--board-ink))";
const ACCENT = "hsl(var(--accent))";
const PRIMARY = "hsl(var(--primary))";
const SUCCESS = "hsl(var(--success))";
const DESTRUCTIVE = "hsl(var(--destructive))";

export interface RenderOptions {
  answeredQuestionIds?: Iterable<string>;
}

interface ElementBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Approximate bounding boxes so highlights and labels can follow their target. */
function boxOf(element: BoardElement): ElementBox | null {
  switch (element.kind) {
    case "text":
      return { x: element.x, y: element.y - element.size, width: element.maxWidth ?? element.text.length * element.size * 0.55, height: element.size * 1.4 };
    case "shape":
      return { x: element.x, y: element.y, width: element.width, height: element.height };
    case "image":
      return { x: element.x, y: element.y, width: element.width, height: element.height };
    case "table":
      return { x: element.x, y: element.y, width: element.width, height: Math.max(40, element.rows.length * 40 + 44) };
    case "compare":
      return { x: 80, y: 140, width: 840, height: 340 };
    case "question":
      return { x: 100, y: 140, width: 800, height: 320 };
    case "experiment_step":
      return { x: 110, y: 150, width: 780, height: 280 };
    case "result":
      return { x: 150, y: 220, width: 700, height: 160 };
    case "label":
      return { x: element.x, y: element.y - 24, width: 160, height: 32 };
    default:
      return null;
  }
}

function compareElement(event: Extract<TimelineEvent, { type: "compare" }>, progress: number, z: number): RenderedCompare {
  return {
    id: event.id,
    kind: "compare",
    progress,
    z,
    left: event.left as CompareColumn,
    right: event.right as CompareColumn,
  };
}

/**
 * Replays the timeline up to `time` and returns the board state.
 * Pure: no timers, no DOM. Seeking backwards produces the same board as
 * playing forwards to the same second.
 */
export function renderBoard(
  timeline: Pick<WhiteboardTimeline, "timeline">,
  time: number,
  options: RenderOptions = {},
): { elements: BoardElement[]; zoom: number; focus: BoardPoint; activeQuestionId: string | null } {
  const answered = new Set(options.answeredQuestionIds ?? []);
  const events = sortTimeline(timeline.timeline).filter((event) => event.at <= time);
  const elements: BoardElement[] = [];
  const erased = new Set<string>();
  const questionAnswers = new Map<string, { answer: string; explanation?: string }>();
  let activeQuestionId: string | null = null;

  // First pass: collect erases and revealed answers so a reveal that appears
  // after the question still decorates the question element.
  let clearBefore = -1;
  for (const [index, event] of events.entries()) {
    if (event.type === "erase") {
      if (event.targetId) erased.add(event.targetId);
      else clearBefore = index;
    }
    if (event.type === "reveal_answer") {
      questionAnswers.set(event.questionId, { answer: event.answer, explanation: event.explanation });
    }
  }

  events.forEach((event, index) => {
    const progress = getEventProgress(event, time);
    const z = index + 1;
    if (event.type === "erase" || event.type === "zoom") return;
    if (erased.has(event.id)) return;
    // An erase with no target wipes everything drawn before it.
    if (index < clearBefore) return;

    switch (event.type) {
      case "write_text": {
        const element: RenderedText = {
          id: event.id,
          kind: "text",
          progress,
          z,
          text: event.text,
          x: event.x,
          y: event.y,
          size: event.size ?? 34,
          color: event.color ?? INK,
          align: event.align ?? "start",
          weight: event.weight ?? 600,
          maxWidth: event.maxWidth,
        };
        elements.push(element);
        break;
      }
      case "draw_shape": {
        const element: RenderedShape = {
          id: event.id,
          kind: "shape",
          progress,
          z,
          shape: event.shape,
          x: event.x,
          y: event.y,
          width: event.width,
          height: event.height,
          stroke: event.stroke ?? INK,
          fill: event.fill ?? "transparent",
          strokeWidth: event.strokeWidth ?? 3,
          dashed: event.dashed ?? false,
        };
        elements.push(element);
        break;
      }
      case "draw_arrow":
        elements.push({
          id: event.id,
          kind: "arrow",
          progress,
          z,
          from: event.from,
          to: event.to,
          color: event.color ?? PRIMARY,
          width: event.width ?? 4,
          dashed: event.dashed ?? false,
        });
        break;
      case "show_image": {
        const element: RenderedImage = {
          id: event.id,
          kind: "image",
          progress,
          z,
          src: event.src,
          alt: event.alt,
          x: event.x,
          y: event.y,
          width: event.width,
          height: event.height,
          caption: event.caption,
        };
        elements.push(element);
        break;
      }
      case "show_experiment_step": {
        const element: RenderedExperimentStep = {
          id: event.id,
          kind: "experiment_step",
          progress,
          z,
          stepNumber: event.stepNumber,
          title: event.title,
          tools: event.tools ?? [],
          note: event.note,
        };
        elements.push(element);
        break;
      }
      case "show_question": {
        activeQuestionId = event.questionId;
        const revealed = questionAnswers.get(event.questionId);
        const element: RenderedQuestion = {
          id: event.id,
          kind: "question",
          progress,
          z,
          questionId: event.questionId,
          prompt: event.prompt,
          choices: event.choices,
          correctIndex: event.correctIndex,
          answered: answered.has(event.questionId),
          revealedAnswer: revealed?.answer,
          revealedExplanation: revealed?.explanation,
        };
        elements.push(element);
        break;
      }
      case "show_result": {
        const element: RenderedResult = {
          id: event.id,
          kind: "result",
          progress,
          z,
          text: event.text,
          correct: event.correct ?? true,
        };
        elements.push(element);
        break;
      }
      case "compare":
        elements.push(compareElement(event, progress, z));
        break;
      case "draw_table": {
        const element: RenderedTable = {
          id: event.id,
          kind: "table",
          progress,
          z,
          columns: event.columns,
          rows: event.rows,
          x: event.x,
          y: event.y,
          width: event.width ?? 760,
          highlightRow: event.highlightRow,
        };
        elements.push(element);
        break;
      }
      case "reveal_answer":
        // Decorates the question element through questionAnswers; nothing new to draw.
        break;
      case "pause_for_thinking":
        break;
      default:
        break;
    }
  });

  // Highlights and labels are resolved after their targets exist.
  events.forEach((event, index) => {
    if (index < clearBefore) return;
    if (event.type === "highlight") {
      if (erased.has(event.id)) return;
      const target =
        (event.targetId ? elements.find((element) => element.id === event.targetId) : undefined) ??
        (event.targetText
          ? elements.find(
              (element) =>
                (element.kind === "text" || element.kind === "label") &&
                element.text.trim() === event.targetText?.trim(),
            )
          : undefined);
      // A highlight whose target was erased has nothing to follow: drop it too.
      if ((event.targetId || event.targetText) && !target) return;
      const progress = getEventProgress(event, time);
      const box = target ? boxOf(target) : null;
      const highlight: RenderedHighlight = {
        id: event.id,
        kind: "highlight",
        progress,
        z: 90,
        x: event.x ?? (box ? box.x - 10 : 100),
        y: event.y ?? (box ? box.y - 8 : 100),
        width: event.width ?? (box ? box.width + 20 : 300),
        height: event.height ?? (box ? box.height + 16 : 60),
        color: event.color ?? ACCENT,
      };
      elements.push(highlight);
    }
    if (event.type === "label") {
      if (erased.has(event.id)) return;
      const progress = getEventProgress(event, time);
      const label: RenderedLabel = {
        id: event.id,
        kind: "label",
        progress,
        z: 95,
        text: event.text,
        x: event.x,
        y: event.y,
        targetId: event.targetId,
      };
      elements.push(label);
    }
  });

  elements.sort((a, b) => a.z - b.z);
  const { zoom, focus } = getZoomState(timeline.timeline, time);
  return { elements, zoom, focus, activeQuestionId };
}

/** Colors used by the board, exported so the controls legend stays in sync. */
export const boardPalette = { ink: INK, accent: ACCENT, primary: PRIMARY, success: SUCCESS, destructive: DESTRUCTIVE };
