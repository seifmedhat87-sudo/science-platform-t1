"use client";

import * as React from "react";

import { computeDrift, resolveAudioIntent, shouldResync, type SyncStatus } from "@/lib/whiteboard/sync";

interface AudioSyncControllerProps {
  src: string | null;
  time: number;
  playing: boolean;
  speed: number;
  muted: boolean;
  pausedForInteraction: boolean;
  onReady?: (durationSeconds: number) => void;
  onEnded?: () => void;
  onStatusChange?: (status: SyncStatus, drift: number) => void;
}

/**
 * Headless audio element. The player's timeline is the master clock; this
 * component makes the narration follow it: play/pause, speed, mute, and a
 * corrective seek whenever the audio drifts more than the tolerance.
 */
export function AudioSyncController({
  src,
  time,
  playing,
  speed,
  muted,
  pausedForInteraction,
  onReady,
  onEnded,
  onStatusChange,
}: AudioSyncControllerProps) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const lastReport = React.useRef<string>("");

  React.useEffect(() => {
    setReady(false);
    setFailed(false);
  }, [src]);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = speed;
    audio.muted = muted;
  }, [speed, muted, ready]);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const intent = resolveAudioIntent({ playing, pausedForInteraction, audioReady: ready, hasAudio: Boolean(src) && !failed });
    if (intent === "play") {
      const promise = audio.play();
      if (promise && typeof promise.catch === "function") promise.catch(() => undefined);
    }
    if (intent === "pause") audio.pause();
  }, [playing, pausedForInteraction, ready, src, failed]);

  // Correct drift on every clock tick. Seeking while paused is fine.
  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !ready) return;
    if (shouldResync(audio.currentTime, time)) {
      try {
        audio.currentTime = Math.max(0, time);
      } catch {
        // Seeking before metadata is available throws in some browsers; ignore.
      }
    }
  }, [time, ready]);

  React.useEffect(() => {
    if (!onStatusChange) return;
    const audio = audioRef.current;
    const drift = audio ? computeDrift(audio.currentTime, time) : 0;
    const status: SyncStatus = !src
      ? "no-audio"
      : failed
        ? "no-audio"
        : !ready
          ? "loading"
          : pausedForInteraction || !playing
            ? "paused"
            : Math.abs(drift) > 0.35
              ? "out-of-sync"
              : "synced";
    const key = `${status}:${Math.round(drift * 10)}`;
    if (key !== lastReport.current) {
      lastReport.current = key;
      onStatusChange(status, drift);
    }
  }, [time, playing, pausedForInteraction, ready, failed, src, onStatusChange]);

  if (!src) return null;

  return (
    <audio
      ref={audioRef}
      src={src}
      preload="auto"
      className="hidden"
      onLoadedMetadata={(event) => {
        setReady(true);
        onReady?.(event.currentTarget.duration || 0);
      }}
      onError={() => {
        setFailed(true);
        setReady(false);
      }}
      onEnded={onEnded}
    />
  );
}

export default AudioSyncController;
