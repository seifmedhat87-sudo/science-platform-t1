"use client";

import * as React from "react";
import { AudioLines, Gauge, Info, MousePointerClick, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { renderBoard } from "@/lib/whiteboard/renderer";
import { clampTime, getCrossedPause, getNextEventTime, getPausePoints, getPreviousEventTime, getTimelineDuration, sortTimeline } from "@/lib/whiteboard/timeline";
import { clampSpeed, nextResumeTime, type SyncStatus } from "@/lib/whiteboard/sync";
import type { PausePoint, WhiteboardTimeline } from "@/lib/whiteboard/types";
import { BoardCanvas } from "./BoardCanvas";
import { SectionDiagram } from "@/components/whiteboard/SectionDiagram";
import { TimelineRenderer } from "./TimelineRenderer";
import { AudioSyncController } from "./AudioSyncController";
import { InteractivePause } from "./InteractivePause";
import { WhiteboardControls } from "./WhiteboardControls";

const syncLabel: Record<SyncStatus, string> = {
  "no-audio": "الصوت غير متاح بعد",
  loading: "جارٍ تحميل الصوت",
  synced: "الصوت متزامن",
  paused: "متوقف",
  "out-of-sync": "إعادة مزامنة",
};

interface WhiteboardPlayerProps {
  timeline: WhiteboardTimeline;
  initialTime?: number;
  autoPlay?: boolean;
  className?: string;
}

export function WhiteboardPlayer({ timeline, initialTime = 0, autoPlay = false, className }: WhiteboardPlayerProps) {
  const duration = React.useMemo(() => getTimelineDuration(timeline), [timeline]);
  const events = React.useMemo(() => sortTimeline(timeline.timeline), [timeline]);
  const pausePoints = React.useMemo(() => getPausePoints(timeline), [timeline]);
  const boardStyle = timeline.boardStyle;

  const [time, setTime] = React.useState(() => clampTime(initialTime, duration));
  const [playing, setPlaying] = React.useState(autoPlay);
  const [speed, setSpeed] = React.useState(1);
  const [muted, setMuted] = React.useState(false);
  const [answered, setAnswered] = React.useState<Record<string, number>>({});
  const [activePause, setActivePause] = React.useState<PausePoint | null>(null);
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>(timeline.audioFile ? "loading" : "no-audio");
  const [audioDuration, setAudioDuration] = React.useState<number | null>(null);

  const timeRef = React.useRef(time);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const resumeTimer = React.useRef<number | null>(null);
  const consumedRef = React.useRef<Set<string>>(
    new Set(pausePoints.filter((point) => point.at <= initialTime).map((point) => point.eventId)),
  );

  const commit = React.useCallback(
    (next: number) => {
      const clamped = clampTime(next, duration);
      timeRef.current = clamped;
      setTime(clamped);
    },
    [duration],
  );

  React.useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const delta = Math.min(0.25, (now - last) / 1000);
      last = now;
      const previous = timeRef.current;
      const next = Math.min(duration, previous + delta * speed);
      const pause = getCrossedPause(pausePoints, previous, next, consumedRef.current);

      if (pause) {
        consumedRef.current.add(pause.eventId);
        commit(pause.at);
        setActivePause(pause);
        setPlaying(false);
        return;
      }

      commit(next);
      if (next >= duration) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, duration, pausePoints, commit]);

  React.useEffect(() => {
    return () => {
      if (resumeTimer.current !== null) window.clearTimeout(resumeTimer.current);
    };
  }, []);

  const resumeFromPause = React.useCallback(() => {
    if (!activePause) return;
    if (resumeTimer.current !== null) {
      window.clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
    commit(nextResumeTime(activePause));
    setActivePause(null);
    setPlaying(true);
  }, [activePause, commit]);

  const handleTogglePlay = () => {
    if (activePause) return;
    if (!playing && time >= duration - 0.05) {
      commit(0);
      consumedRef.current = new Set();
    }
    setPlaying((value) => !value);
  };

  const handleSeek = (next: number) => {
    commit(next);
    setActivePause(null);
    if (resumeTimer.current !== null) window.clearTimeout(resumeTimer.current);
    consumedRef.current = new Set(pausePoints.filter((point) => point.at <= next).map((point) => point.eventId));
  };

  const handleAnswer = (index: number) => {
    if (!activePause?.questionId) return;
    setAnswered((current) => ({ ...current, [activePause.questionId as string]: index }));
    if (resumeTimer.current !== null) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => {
      resumeTimer.current = null;
      commit(nextResumeTime(activePause));
      setActivePause(null);
      setPlaying(true);
    }, 1100);
  };

  const boardState = React.useMemo(
    () => renderBoard(timeline, time, { answeredQuestionIds: Object.keys(answered) }),
    [timeline, time, answered],
  );

  const answeredIndex = activePause?.questionId ? (answered[activePause.questionId] ?? null) : null;
  const startedCount = events.filter((event) => event.at <= time).length;

  return (
    <div ref={rootRef} className={cn("overflow-hidden rounded-2xl border bg-card shadow-sm", className)}>
      <div className="flex flex-wrap items-start justify-between gap-2 border-b px-3 py-2.5 sm:px-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold sm:text-base">{timeline.title}</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 shrink-0" />
            <span className="truncate">هدف الدرس: {timeline.learningGoal}</span>
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="num gap-1">
            <Gauge className="size-3" />
            {startedCount}/{events.length}
          </Badge>
          <Badge variant={syncStatus === "synced" ? "success" : syncStatus === "out-of-sync" ? "warning" : "secondary"} className="gap-1">
            <AudioLines className="size-3" />
            {syncLabel[syncStatus]}
          </Badge>
        </div>
      </div>

      <div className="grid gap-2 bg-muted/30 p-2 sm:p-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="relative min-w-0">
          <BoardCanvas state={boardState} boardStyle={boardStyle} label={timeline.title} />
        </div>
        <SectionDiagram timeline={timeline} className="lg:max-h-[420px] lg:overflow-y-auto" />
      </div>

      <div className="space-y-3 border-t p-3 sm:p-4">
        <WhiteboardControls
          playing={playing}
          time={time}
          duration={duration}
          speed={speed}
          muted={muted}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onRestart={() => {
            handleSeek(0);
            setPlaying(false);
            setAnswered({});
            consumedRef.current = new Set();
          }}
          onPreviousEvent={() => handleSeek(getPreviousEventTime(events, time) ?? 0)}
          onNextEvent={() => handleSeek(getNextEventTime(events, time) ?? duration)}
          onSpeedChange={(value) => setSpeed(clampSpeed(value))}
          onToggleMute={() => setMuted((value) => !value)}
          onFullscreen={() => {
            const node = rootRef.current;
            if (!node) return;
            if (document.fullscreenElement) void document.exitFullscreen();
            else void node.requestFullscreen?.();
          }}
        />

        <TimelineRenderer timeline={timeline} time={time} onSeek={handleSeek} />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MousePointerClick className="size-3" />
            اضغط على الشريط الزمني للانتقال
          </span>
          <span className="inline-flex items-center gap-1">
            <Info className="size-3" />
            يتوقف الصوت عند السؤال ويكمل بعد الإجابة
          </span>
          {audioDuration ? <span className="num">مدة التسجيل: {audioDuration.toFixed(1)} ث</span> : null}
          <span className="num">المدة الكلية: {duration.toFixed(1)} ث</span>
        </div>
      </div>

      {activePause ? (
        <InteractivePause
          pause={activePause}
          answeredIndex={answeredIndex}
          onAnswer={handleAnswer}
          onResume={resumeFromPause}
        />
      ) : null}

      <AudioSyncController
        src={timeline.audioFile}
        time={time}
        playing={playing}
        speed={speed}
        muted={muted}
        pausedForInteraction={Boolean(activePause)}
        onReady={setAudioDuration}
        onEnded={() => setPlaying(false)}
        onStatusChange={(status) => setSyncStatus(status)}
      />
    </div>
  );
}

export default WhiteboardPlayer;
