import * as React from "react";
import { BookOpen } from "lucide-react";

import { SectionDrawing, pickDrawingKind, type DrawingInput } from "@/components/whiteboard/SectionDrawing";
import { Badge } from "@/components/ui/badge";
import type { WhiteboardTimeline } from "@/lib/whiteboard/types";
import { cn } from "@/lib/utils";

interface Line {
  text: string;
  percent: number | null;
}

const PALETTE = ["#0F766E", "#14B8A6", "#F59E0B", "#E11D48", "#6366F1"];

/** Lines the board itself writes, with any percentage they state. */
function boardLines(timeline: WhiteboardTimeline): Line[] {
  const lines: Line[] = [];
  for (const event of timeline.timeline) {
    if (event.type !== "write_text") continue;
    const text = event.text.trim();
    if (!text) continue;
    const match = text.match(/(\d+(?:[.,]\d+)?)\s*%/);
    const percent = match ? Number(match[1].replace(",", ".")) : null;
    lines.push({ text, percent: Number.isFinite(percent as number) ? percent : null });
  }
  return lines;
}

function shorten(text: string, max = 34): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Proportional bar for the percentages the section states, plus its key lines. */
function GeneratedDiagram({ lines }: { lines: Line[] }) {
  const percents = lines.filter((line) => line.percent !== null);
  const rest = lines.filter((line) => line.percent === null);
  const rows = [...percents, ...rest].slice(0, 5);
  const max = Math.max(1, ...percents.map((line) => line.percent as number));

  if (rows.length === 0) {
    return <p className="text-[11px] text-muted-foreground">لا توجد بنود لهذا القسم بعد.</p>;
  }

  return (
    <ul className="space-y-2">
      {rows.map((row, index) => {
        const color = PALETTE[index % PALETTE.length];
        const width = row.percent === null ? 0 : Math.max(8, ((row.percent as number) / max) * 100);
        return (
          <li key={`${row.text}-${index}`} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                <span className="truncate text-[11px] font-semibold leading-tight" title={row.text}>
                  {shorten(row.text, 44)}
                </span>
              </span>
              {row.percent !== null ? (
                <span className="num shrink-0 text-[10px] font-bold" style={{ color }}>
                  {row.percent}%
                </span>
              ) : null}
            </div>
            {row.percent !== null ? (
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full" style={{ width: `${width}%`, backgroundColor: color }} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function drawingInput(timeline: WhiteboardTimeline, lines: Line[]): DrawingInput {
  const section = timeline.section ?? null;
  const numbers = lines
    .filter((line) => line.percent !== null)
    .map((line) => ({ label: line.text, percent: line.percent as number }));
  return {
    title: section?.diagramTitle || timeline.title,
    page: section?.pageRef ?? timeline.figure?.page ?? null,
    description: section?.diagramDescription || "",
    labels: (section?.diagramLabels?.length ? section.diagramLabels : lines.map((line) => line.text)).filter(Boolean),
    steps: section?.steps ?? [],
    numbers,
  };
}

/**
 * A drawing is only shown when its shape is backed by the section's own words:
 * stated numbers, a named container, a named structure, a named animal, or a
 * described process. Otherwise the panel keeps the key-points list.
 */
function hasConfidentDrawing(input: DrawingInput): boolean {
  const kind = pickDrawingKind(input);
  const hay = `${input.title} ${input.description} ${input.labels.join(" ")}`;
  if (kind === "organism") return /سمكة|قرش|دلفين|سلمون|كلية|خياشيم/.test(hay);
  if (kind === "vessel") return /كأس|دورق|إناء|أسطوانة|حوض|بحيرة|دورق/.test(hay);
  if (kind === "particles") return /جزيء|ذرة|أيون|خلية|بلورة|غشاء/.test(hay);
  if (kind === "compare") return input.labels.length >= 2;
  return input.labels.length >= 2 || input.numbers.length >= 2;
}

interface SectionDiagramProps {
  timeline: WhiteboardTimeline;
  className?: string;
}

/**
 * The drawing panel beside the board.
 *
 * Shows the section's printed figure when the package carries one. Otherwise it
 * draws a diagram from the lines the board already writes (their stated
 * percentages and key statements), so nothing new is said.
 */
export function SectionDiagram({ timeline, className }: SectionDiagramProps) {
  const figure = timeline.figure ?? null;
  const lines = React.useMemo(() => boardLines(timeline), [timeline]);
  const drawing = React.useMemo(() => drawingInput(timeline, lines), [timeline, lines]);

  return (
    <aside
      className={cn("flex min-h-0 flex-col gap-2 rounded-xl border bg-card/70 p-2.5", className)}
      aria-label="رسمة القسم"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
          <BookOpen className="size-3.5" />
          {figure?.svg ? "رسمة القسم من الكتاب" : "رسمة توضيحية للقسم"}
        </p>
        {figure?.svg && figure.page ? (
          <Badge variant="outline" className="num text-[10px]">
            ص {figure.page}
          </Badge>
        ) : null}
      </div>

      {figure?.svg ? (
        <div className="overflow-hidden rounded-lg border bg-white p-1.5">
          {/* The drawing ships with the content package as an SVG file. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={figure.svg}
            alt={figure.caption || figure.bookLabel || "رسمة القسم"}
            className="h-auto w-full"
            loading="lazy"
          />
        </div>
      ) : hasConfidentDrawing(drawing) ? (
        <SectionDrawing input={drawing} />
      ) : (
        <GeneratedDiagram lines={lines} />
      )}

      {figure?.svg && figure.caption ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">{figure.caption}</p>
      ) : null}
    </aside>
  );
}
