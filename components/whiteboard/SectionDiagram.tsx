import * as React from "react";
import { BookOpen, ImageOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { WhiteboardTimeline } from "@/lib/whiteboard/types";
import { cn } from "@/lib/utils";

interface TextLine {
  text: string;
  percent: number | null;
}

/** Pulls the lines the board already writes, in order, and any percentage in them. */
function boardLines(timeline: WhiteboardTimeline): TextLine[] {
  const lines: TextLine[] = [];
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

function PercentBars({ lines }: { lines: TextLine[] }) {
  const rows = lines.filter((line) => line.percent !== null).slice(0, 5);
  const max = Math.max(100, ...rows.map((row) => row.percent as number));

  return (
    <div className="space-y-2.5">
      {rows.map((row, index) => {
        const width = Math.max(6, ((row.percent as number) / max) * 100);
        return (
          <div key={`${row.text}-${index}`} className="space-y-1">
            <p className="truncate text-[11px] font-semibold leading-tight">{row.text}</p>
            <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary/80"
                style={{ width: `${width}%` }}
                aria-hidden
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ConceptMap({ lines }: { lines: TextLine[] }) {
  const rows = lines.slice(0, 4);
  return (
    <ol className="space-y-1.5">
      {rows.map((row, index) => (
        <li key={`${row.text}-${index}`} className="relative">
          <div className="rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-1.5 text-[11px] font-semibold leading-snug">
            {row.text}
          </div>
          {index < rows.length - 1 ? (
            <span className="mx-auto block h-2.5 w-px bg-primary/30" aria-hidden />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

interface SectionDiagramProps {
  timeline: WhiteboardTimeline;
  className?: string;
}

/**
 * The drawing panel beside the board.
 *
 * It shows the section's printed figure when the package has one. Sections
 * without a drawing get a diagram built only from lines the board already
 * writes, so nothing new is stated.
 */
export function SectionDiagram({ timeline, className }: SectionDiagramProps) {
  const figure = timeline.figure ?? null;
  const lines = React.useMemo(() => boardLines(timeline), [timeline]);
  const withPercent = lines.filter((line) => line.percent !== null);

  return (
    <aside
      className={cn(
        "flex min-h-0 flex-col gap-2 rounded-xl border bg-card/70 p-2.5",
        className,
      )}
      aria-label="رسمة القسم"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
          <BookOpen className="size-3.5" />
          رسمة القسم
        </p>
        {figure?.page ? (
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
      ) : withPercent.length >= 2 ? (
        <PercentBars lines={lines} />
      ) : lines.length > 0 ? (
        <ConceptMap lines={lines} />
      ) : (
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ImageOff className="size-3.5" />
          لا توجد رسمة لهذا القسم بعد.
        </p>
      )}

      {figure?.caption ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">{figure.caption}</p>
      ) : null}
    </aside>
  );
}
