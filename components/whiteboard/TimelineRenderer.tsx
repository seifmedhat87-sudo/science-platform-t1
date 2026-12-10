"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import type { WhiteboardEventType, WhiteboardTimeline } from "@/lib/whiteboard/types";
import { buildTrackSegments, getTimelineDuration } from "@/lib/whiteboard/timeline";

export const eventColor: Record<WhiteboardEventType, string> = {
  write_text: "bg-primary",
  draw_shape: "bg-accent",
  draw_arrow: "bg-accent/70",
  highlight: "bg-warning",
  erase: "bg-muted-foreground/40",
  zoom: "bg-primary/40",
  show_image: "bg-primary/70",
  show_experiment_step: "bg-success",
  show_question: "bg-warning",
  pause_for_thinking: "bg-destructive/60",
  show_result: "bg-success/80",
  compare: "bg-primary/60",
  label: "bg-accent/60",
  draw_table: "bg-primary/50",
  reveal_answer: "bg-destructive/40",
};

export const eventLabel: Record<WhiteboardEventType, string> = {
  write_text: "كتابة",
  draw_shape: "شكل",
  draw_arrow: "سهم",
  highlight: "تظليل",
  erase: "مسح",
  zoom: "تكبير",
  show_image: "صورة",
  show_experiment_step: "خطوة تجربة",
  show_question: "سؤال",
  pause_for_thinking: "توقف للتفكير",
  show_result: "نتيجة",
  compare: "مقارنة",
  label: "وسم",
  draw_table: "جدول",
  reveal_answer: "كشف إجابة",
};

interface TimelineRendererProps {
  timeline: WhiteboardTimeline;
  time: number;
  onSeek?: (time: number) => void;
  className?: string;
  showLegend?: boolean;
}

export function TimelineRenderer({ timeline, time, onSeek, className, showLegend = true }: TimelineRendererProps) {
  const duration = Math.max(1, getTimelineDuration(timeline));
  const segments = React.useMemo(() => buildTrackSegments(timeline), [timeline]);
  const progress = Math.min(100, Math.max(0, (time / duration) * 100));

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const offset = event.clientX - rect.left;
    const ratio = 1 - offset / rect.width;
    onSeek(Math.min(duration, Math.max(0, ratio * duration)));
  };

  const usedTypes = Array.from(new Set(segments.map((segment) => segment.type)));

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className="relative h-11 w-full cursor-pointer rounded-lg bg-muted/70 px-1"
        onClick={handleClick}
        role="slider"
        aria-label="الشريط الزمني"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(time)}
        tabIndex={0}
        onKeyDown={(event) => {
          if (!onSeek) return;
          if (event.key === "ArrowLeft") onSeek(Math.min(duration, time + 1));
          if (event.key === "ArrowRight") onSeek(Math.max(0, time - 1));
        }}
      >
        <div className="absolute inset-y-1.5 inset-x-1">
          {segments.map((segment) => (
            <div
              key={segment.id}
              className={cn("absolute inset-y-0 rounded-sm opacity-80 transition-opacity hover:opacity-100", eventColor[segment.type])}
              style={{ right: `${segment.leftPercent}%`, width: `${segment.widthPercent}%`, minWidth: 2 }}
              title={`${eventLabel[segment.type]} — ${segment.start.toFixed(1)}ث`}
            />
          ))}
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-foreground"
          style={{ right: `${progress}%` }}
        >
          <span className="absolute -top-0.5 right-1/2 size-2.5 -translate-y-full translate-x-1/2 rounded-full bg-foreground" />
        </div>
      </div>
      {showLegend ? (
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {usedTypes.map((type) => (
            <span key={type} className="inline-flex items-center gap-1">
              <span className={cn("size-2 rounded-sm", eventColor[type])} />
              {eventLabel[type]}
            </span>
          ))}
          <span className="ms-auto num">
            {time.toFixed(1)} / {duration.toFixed(1)} ث
          </span>
        </div>
      ) : null}
    </div>
  );
}

export default TimelineRenderer;
