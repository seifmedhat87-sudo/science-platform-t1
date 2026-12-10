import { BOARD_HEIGHT, BOARD_WIDTH, type TimelineEvent, type WhiteboardTimeline } from "./types";


/**
 * Board composer.
 *
 * Rewrites a section's timeline so the drawing happens on the board itself,
 * beat by beat, using only these event kinds: write_text, draw_shape,
 * draw_arrow, highlight, show_question, pause_for_thinking, reveal_answer.
 *
 * Layout: the narration line is written in the left column (board units
 * x 40-560), the figure is built in the right column (x 590-950). The two
 * never overlap.
 *
 * Element budget: one narration line at a time, and at most five drawn
 * elements in the figure. Words come only from the section's own material
 * (its narration, printed diagram labels, steps and stated percentages).
 */

const MAX_FIGURE_ELEMENTS = 5;
const COLORS = ["#0F766E", "#0EA5E9", "#F59E0B", "#E11D48", "#6366F1"];
const INK = "#0F172A";
const MUTED = "#475569";

const TEXT_X = 500;
const TEXT_W = 920;
const TEXT_SIZE = 20;
const TEXT_TOP = 40;
const TEXT_BOTTOM = 520;

const FIG = { left: 590, right: 950, top: 130, bottom: 500, cx: 770, cy: 310 };

type Kind = "share" | "cycle" | "layers" | "curve" | "flow" | "compare" | "particles" | "organism" | "vessel";

interface Line {
  text: string;
  percent: number | null;
}

function boardLines(timeline: WhiteboardTimeline): Line[] {
  const lines: Line[] = [];
  for (const event of timeline.timeline) {
    if (event.type !== "write_text") continue;
    const value = event.text.trim();
    if (!value) continue;
    const match = value.match(/(\d+(?:[.,]\d+)?)\s*%/);
    lines.push({ text: value, percent: match ? Number(match[1].replace(",", ".")) : null });
  }
  return lines;
}

function pickKind(timeline: WhiteboardTimeline, lines: Line[]): Kind {
  const section = timeline.section ?? null;
  const hay = `${section?.diagramTitle ?? timeline.title} ${section?.diagramDescription ?? ""} ${(section?.diagramLabels ?? []).join(" ")}`;
  if (/دورة/.test(hay)) return "cycle";
  if (lines.filter((line) => line.percent !== null).length >= 1 || /نسبة|نسب|%/.test(hay)) return "share";
  if (/منحنى|محور|تدريج/.test(hay)) return "curve";
  if (/طبقة|طبقات|مقطع|عمق|متر|أعماق|مناطق/.test(hay)) return "layers";
  if (/مقارنة|جزءان|صيغتان|مخططان|جانبين|مقارن/.test(hay)) return "compare";
  if (/خلية|جزيء|ذرة|أيون|بلورة/.test(hay)) return "particles";
  if (/سمكة|قرش|دلفين|سلمون|كلية|خياشيم/.test(hay)) return "organism";
  if (/كأس|دورق|إناء|أسطوانة|حوض|سائل|ضغط/.test(hay)) return "vessel";
  return "flow";
}

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${++seq}`;

function textEvent(
  id: string,
  at: number,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: "start" | "center" | "end" = "center",
  maxWidth?: number,
): TimelineEvent {
  return { id, type: "write_text", at, duration: 0.7, text: value, x, y, size, color, weight: 600, align, maxWidth };
}

function shape(
  id: string,
  at: number,
  kind: "rect" | "circle" | "triangle" | "line",
  x: number,
  y: number,
  width: number,
  height: number,
  stroke: string,
  fill = "transparent",
  dashed = false,
): TimelineEvent {
  return { id, type: "draw_shape", at, duration: 0.7, shape: kind, x, y, width, height, stroke, fill, strokeWidth: 3, dashed };
}

function arrow(id: string, at: number, fromX: number, fromY: number, toX: number, toY: number, color = "#0F766E"): TimelineEvent {
  return { id, type: "draw_arrow", at, duration: 0.5, from: { x: fromX, y: fromY }, to: { x: toX, y: toY }, color, width: 4 };
}

/** Figure primitives, in reveal order. Each primitive is one drawn element. */
function buildFigure(timeline: WhiteboardTimeline, kind: Kind, lines: Line[], start: number, end: number): TimelineEvent[] {
  const section = timeline.section ?? null;
  const labels = (section?.diagramLabels?.length ? section.diagramLabels : section?.steps?.length ? section.steps : [])
    .map((label) => String(label).trim())
    .filter(Boolean)
    .slice(0, 4);
  const short = (value: string | undefined, limit = 16) => {
    if (!value) return "";
    const trimmed = value.trim();
    if (trimmed.length <= limit) return trimmed;
    const cut = trimmed.slice(0, limit);
    const space = cut.lastIndexOf(" ");
    return space > limit * 0.5 ? cut.slice(0, space) : cut;
  };
  const percents = lines.filter((line) => line.percent !== null).slice(0, 2);
  const span = Math.max(1, end - start);
  const beat = (index: number, total: number) => start + (span * (index + 1)) / (total + 1);
  const out: TimelineEvent[] = [];
  const caption = short(section?.diagramTitle ?? labels[0], 24);

  if (kind === "share" && percents.length) {
    const axisY = 460;
    const maxPercent = Math.max(...percents.map((line) => line.percent as number), 1);
    out.push(shape(nextId("axis"), beat(0, percents.length + 2), "line", 620, axisY, 330, 0, MUTED));
    percents.forEach((line, index) => {
      const height = Math.min(280, Math.max(60, ((line.percent as number) / maxPercent) * 280));
      const width = 92;
      const x = 900 - index * 140;
      const color = COLORS[index % COLORS.length];
      const at = beat(index + 1, percents.length + 2);
      out.push(shape(nextId("bar"), at, "rect", x, axisY - height, width, height, color, color));
      out.push(textEvent(nextId("bar-t"), at + 0.35, `${line.percent}%`, x + width / 2, axisY - height - 26, 22, INK, "center", 130));
    });
    if (out.length < MAX_FIGURE_ELEMENTS && caption) {
      out.push(textEvent(nextId("bar-cap"), beat(percents.length + 1, percents.length + 2), caption, FIG.cx, 500, 20, MUTED, "center", 340));
    }
    return out.slice(0, MAX_FIGURE_ELEMENTS);
  }

  if (kind === "cycle") {
    const nodes: [number, number][] = [
      [700, 210],
      [870, 260],
      [790, 420],
    ];
    out.push(shape(nextId("ring"), beat(0, 5), "circle", 630, 150, 300, 300, "#94A3B8", "transparent", true));
    nodes.forEach(([x, y], index) => {
      out.push(shape(nextId("node"), beat(index + 1, 5), "circle", x - 32, y - 32, 64, 64, COLORS[index % COLORS.length], COLORS[index % COLORS.length]));
    });
    if (caption) out.push(textEvent(nextId("cyc-cap"), beat(4, 5), caption, FIG.cx, 480, 20, MUTED, "center", 340));
    return out;
  }

  if (kind === "layers") {
    const bands = labels.slice(0, 3);
    bands.forEach((label, index) => {
      const y = 150 + index * 96;
      const color = COLORS[index % COLORS.length];
      out.push(shape(nextId("layer"), beat(index, bands.length + 1), "rect", 620, y, 320, 80, color, "#F8FAFC"));
      if (index < 2) out.push(textEvent(nextId("layer-t"), beat(index, bands.length + 1) + 0.3, short(label, 22), 780, y + 42, 18, INK, "center", 290));
    });
    return out;
  }

  if (kind === "curve") {
    out.push(shape(nextId("axis-x"), beat(0, 5), "line", 620, 430, 320, 0, MUTED));
    out.push(shape(nextId("axis-y"), beat(1, 5), "line", 620, 430, 0, -290, MUTED));
    [
      [670, 350],
      [790, 260],
      [910, 180],
    ].slice(0, 2).forEach(([x, y], index) => {
      out.push(shape(nextId("pt"), beat(index + 2, 5), "circle", x - 12, y - 12, 24, 24, COLORS[index % COLORS.length], COLORS[index % COLORS.length]));
    });
    if (caption) out.push(textEvent(nextId("curve-cap"), beat(4, 5), caption, FIG.cx, 480, 20, MUTED, "center", 340));
    return out;
  }

  if (kind === "compare") {
    out.push(shape(nextId("cmp-r"), beat(0, 4), "rect", 780, 160, 160, 260, "#0EA5E9", "#F8FAFC"));
    out.push(shape(nextId("cmp-l"), beat(1, 4), "rect", 600, 160, 160, 260, "#0F766E", "#F8FAFC"));
    out.push(textEvent(nextId("cmp-rt"), beat(2, 4), short(labels[0], 12), 860, 200, 19, INK, "center", 150));
    out.push(textEvent(nextId("cmp-lt"), beat(2, 4) + 0.4, short(labels[1] ?? labels[0], 12), 680, 200, 19, INK, "center", 150));
    if (caption) out.push(textEvent(nextId("cmp-cap"), beat(3, 4), caption, FIG.cx, 470, 19, MUTED, "center", 340));
    return out;
  }

  if (kind === "particles") {
    const spots: [number, number, number][] = [
      [700, 210, 86],
      [850, 250, 60],
      [770, 390, 60],
    ];
    spots.forEach(([x, y, size], index) => {
      out.push(shape(nextId("atom"), beat(index, 5), "circle", x - size / 2, y - size / 2, size, size, COLORS[index % COLORS.length], COLORS[index % COLORS.length]));
    });
    labels.slice(0, 2).forEach((label, index) => {
      out.push(textEvent(nextId("atom-t"), beat(index + 3, 5), short(label, 16), FIG.cx, 150 + index * 34, 19, MUTED, "center", 340));
    });
    return out;
  }

  if (kind === "organism") {
    out.push(shape(nextId("body"), beat(0, 5), "circle", 640, 190, 220, 150, "#0284C7", "#E0F2FE"));
    out.push(shape(nextId("tail"), beat(1, 5), "triangle", 850, 220, 70, 80, "#0284C7", "#7DD3FC"));
    out.push(arrow(nextId("org-a"), beat(2, 5), 700, 150, 740, 190, "#E11D48"));
    out.push(textEvent(nextId("org-t"), beat(3, 5), short(labels[0], 16), 700, 140, 19, INK, "center", 300));
    out.push(textEvent(nextId("org-t2"), beat(4, 5), short(labels[1] ?? caption, 16), FIG.cx, 470, 19, MUTED, "center", 340));
    return out;
  }

  if (kind === "vessel") {
    out.push(shape(nextId("cup"), beat(0, 5), "rect", 660, 170, 220, 240, "#0EA5E9", "#E0F2FE"));
    out.push(shape(nextId("obj"), beat(1, 5), "circle", 745, 245, 70, 70, "#F59E0B", "#F59E0B"));
    out.push(arrow(nextId("v-a1"), beat(2, 5), 690, 200, 735, 240, "#E11D48"));
    out.push(arrow(nextId("v-a2"), beat(3, 5), 850, 210, 805, 245, "#E11D48"));
    out.push(textEvent(nextId("v-cap"), beat(4, 5), short(labels[0] ?? caption, 20), FIG.cx, 470, 19, MUTED, "center", 340));
    return out;
  }

  const steps = labels.slice(0, 3);
  steps.forEach((step, index) => {
    const y = 150 + index * 100;
    out.push(shape(nextId("step"), beat(index, steps.length + 1), "rect", 620, y, 320, 78, COLORS[index % COLORS.length], "#F8FAFC"));
    out.push(textEvent(nextId("step-t"), beat(index, steps.length + 1) + 0.3, short(step, 26), 780, y + 42, 18, INK, "center", 290));
  });
  if (steps.length < 3 && caption) out.push(textEvent(nextId("flow-cap"), beat(3, 4), caption, FIG.cx, 470, 19, MUTED, "center", 340));
  return out.slice(0, MAX_FIGURE_ELEMENTS);
}

/** Places each narration line in the left column, one at a time. */
type TextEvent = Extract<TimelineEvent, { type: "write_text" }>;

function placeText(event: TextEvent, cursor: { y: number; slot?: number }): TimelineEvent {
  const value = event.text;
  // Two fixed slots at the top of the board, so a line never drifts down over the figure.
  const slot = (cursor.slot = ((cursor.slot ?? -1) + 1) % 2);
  const center = TEXT_TOP + slot * 72;
  return {
    ...event,
    x: TEXT_X,
    y: center,
    size: TEXT_SIZE,
    maxWidth: TEXT_W,
    align: "center",
    weight: 600,
  };
}

export function composeBoardTimeline(timeline: WhiteboardTimeline): WhiteboardTimeline {
  seq = 0;
  const lines = boardLines(timeline);
  // A timeline that already draws its own figure keeps that figure; the composer
  // only lays out its written lines. Sections with no drawing get one built here.
  const hasOwnDrawing = timeline.timeline.some((event) =>
    ["draw_shape", "draw_arrow", "show_image", "draw_table", "compare", "label"].includes(event.type),
  );
  const kind = hasOwnDrawing ? null : pickKind(timeline, lines);

  if (hasOwnDrawing) {
    const cursorOwn = { y: TEXT_TOP };
    const figure = timeline.figure ?? null;
    const listLabels = figure?.listLabels ?? [];
    const figureSvg = figure?.svg ?? null;
    // With a figure on the board the script's blanket erases are dropped: the
    // figure stays, and written lines are replaced one at a time.
    const own = timeline.timeline.filter((event) => {
      if (figureSvg && ["draw_shape", "draw_arrow", "label", "show_image", "show_result", "draw_table", "compare", "show_experiment_step"].includes(event.type)) return false;
      if (figureSvg && event.type === "erase") return false;
      return true;
    });
    const events: TimelineEvent[] = own.map((event) =>
      event.type === "write_text" ? placeText(event as TextEvent, cursorOwn) : event,
    );

    const firstDraw = timeline.timeline.find((event) => ["draw_shape", "show_image", "draw_table", "compare"].includes(event.type));
    const early = Math.max(6, Math.round(timeline.estimatedDuration * 0.1));
    const base = firstDraw ? Math.min(firstDraw.at, early) : early;

    if (figureSvg && listLabels.length >= 2) {
      // A numbered-list SVG is drawn as the flow it describes: boxes, labels, arrows.
      const labels = listLabels.slice(0, 3);
      const boxHeight = 104;
      const gap = 34;
      const total = labels.length * boxHeight + (labels.length - 1) * gap;
      let y = Math.round((BOARD_HEIGHT - total) / 2 + 20);
      labels.forEach((label, index) => {
        const at = base + index * 4.5;
        const color = COLORS[index % COLORS.length];
        events.push(shape(nextId("flow-box"), at, "rect", 170, y, 660, boxHeight, color, "#F8FAFC"));
        events.push(textEvent(nextId("flow-label"), at + 0.5, `${index + 1}. ${label}`.slice(0, 58), 500, y + boxHeight / 2, 24, INK, "center", 600));
        if (index < labels.length - 1) events.push(arrow(nextId("flow-arrow"), at + 3.4, 500, y + boxHeight, 500, y + boxHeight + gap, color));
        y += boxHeight + gap;
      });
    } else if (figureSvg) {
      events.push({
        id: nextId("figure"),
        type: "show_image",
        at: base,
        duration: 1.2,
        src: figureSvg,
        alt: figure?.bookLabel ?? timeline.title,
        caption: `${figure?.bookLabel ?? ""}${figure?.page ? ` — ص${figure.page}` : ""}`.trim(),
        x: 140,
        y: 150,
        width: 720,
        height: 380,
      } as TimelineEvent);
    }

    const erases: TimelineEvent[] = [];
    const live: string[] = [];
    for (const event of [...events].sort((a, b) => a.at - b.at)) {
      if (event.type !== "write_text") continue;
      if (event.id.startsWith("flow-") || event.id.startsWith("figure-")) continue;
      live.push(event.id);
      while (live.length > 2) {
        const oldest = live.shift();
        if (oldest) erases.push({ id: nextId("clear"), type: "erase", at: Math.max(0, event.at - 0.05), duration: 0, targetId: oldest });
      }
    }
    return { ...timeline, timeline: [...events, ...erases].sort((a, b) => a.at - b.at) };
  }

  const duration = Math.max(
    timeline.estimatedDuration,
    ...timeline.timeline.map((event) => event.at + event.duration),
  );
  const narration = timeline.timeline
    .filter((event) => ["write_text", "show_question", "pause_for_thinking", "reveal_answer"].includes(event.type))
    .sort((a, b) => a.at - b.at);
  const firstBeat = narration.length ? narration[0].at : 0;
  const lastBeat = narration.length ? narration[narration.length - 1].at : duration;

  const start = Math.max(0.5, firstBeat);
  const end = Math.min(duration - 1, Math.max(lastBeat, start + 8));

  const cursor = { y: TEXT_TOP };
  const textEvents: TimelineEvent[] = [];
  for (const event of narration) {
    if (event.type === "write_text") textEvents.push(placeText(event as TextEvent, cursor));
    else textEvents.push(event);
  }
  const figure = kind ? buildFigure(timeline, kind, lines, start, end).slice(0, MAX_FIGURE_ELEMENTS) : [];

  const scripted: TimelineEvent[] = [...textEvents, ...figure].sort((a, b) => a.at - b.at);

  // One narration line at a time: the previous line is wiped as the next is written.
  const erases: TimelineEvent[] = [];
  const liveText: string[] = [];
  for (const event of scripted) {
    if (event.type !== "write_text") continue;
    if (figure.some((item) => item.id === event.id)) continue;
    liveText.push(event.id);
    while (liveText.length > 2) {
      const oldest = liveText.shift();
      if (oldest) erases.push({ id: nextId("clear"), type: "erase", at: Math.max(0, event.at - 0.05), duration: 0, targetId: oldest });
    }
  }

  return { ...timeline, timeline: [...scripted, ...erases].sort((a, b) => a.at - b.at) };
}

export const BOARD_BOUNDS = { width: BOARD_WIDTH, height: BOARD_HEIGHT };
