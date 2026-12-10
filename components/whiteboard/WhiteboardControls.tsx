"use client";

import * as React from "react";
import {
  Maximize,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn, formatClock } from "@/lib/utils";
import { SPEED_OPTIONS } from "@/lib/whiteboard/sync";

interface WhiteboardControlsProps {
  playing: boolean;
  time: number;
  duration: number;
  speed: number;
  muted: boolean;
  disabled?: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onRestart: () => void;
  onPreviousEvent: () => void;
  onNextEvent: () => void;
  onSpeedChange: (speed: number) => void;
  onToggleMute: () => void;
  onFullscreen?: () => void;
}

export function WhiteboardControls({
  playing,
  time,
  duration,
  speed,
  muted,
  disabled,
  onTogglePlay,
  onSeek,
  onRestart,
  onPreviousEvent,
  onNextEvent,
  onSpeedChange,
  onToggleMute,
  onFullscreen,
}: WhiteboardControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <Button
        size="icon"
        onClick={onTogglePlay}
        disabled={disabled}
        aria-label={playing ? "إيقاف مؤقت" : "تشغيل"}
        className="shrink-0"
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4 rtl:-scale-x-100" />}
      </Button>

      <div className="flex items-center gap-0.5">
        <Button variant="ghost" size="icon-sm" onClick={onRestart} aria-label="من البداية">
          <RotateCcw className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onPreviousEvent} aria-label="الحدث السابق">
          <SkipForward className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onNextEvent} aria-label="الحدث التالي">
          <SkipBack className="size-4" />
        </Button>
      </div>

      <span className="num hidden min-w-24 text-xs tabular-nums text-muted-foreground sm:inline">
        {formatClock(time)} / {formatClock(duration)}
      </span>

      <input
        type="range"
        className="scrubber min-w-32 flex-1"
        min={0}
        max={Math.max(0.1, duration)}
        step={0.1}
        value={Math.min(time, duration)}
        onChange={(event) => onSeek(Number(event.target.value))}
        aria-label="موضع التشغيل"
      />

      <Select value={String(speed)} onValueChange={(value) => onSpeedChange(Number(value))}>
        <SelectTrigger className="h-8 w-20 text-xs" aria-label="سرعة التشغيل">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SPEED_OPTIONS.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {option}×
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button variant="ghost" size="icon-sm" onClick={onToggleMute} aria-label={muted ? "إلغاء كتم الصوت" : "كتم الصوت"}>
        {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </Button>

      {onFullscreen ? (
        <Button variant="ghost" size="icon-sm" onClick={onFullscreen} aria-label="ملء الشاشة" className={cn("hidden sm:inline-flex")}>
          <Maximize className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}

export default WhiteboardControls;
