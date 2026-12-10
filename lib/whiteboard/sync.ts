import type { PausePoint } from "./types";

/** Audio may drift this far from the master clock before we force a seek. */
export const AUDIO_DRIFT_TOLERANCE_SECONDS = 0.35;
export const MIN_SPEED = 0.5;
export const MAX_SPEED = 2;
export const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;

export function computeDrift(audioTime: number, timelineTime: number): number {
  if (!Number.isFinite(audioTime) || !Number.isFinite(timelineTime)) return 0;
  return audioTime - timelineTime;
}

export function shouldResync(
  audioTime: number,
  timelineTime: number,
  tolerance = AUDIO_DRIFT_TOLERANCE_SECONDS,
): boolean {
  return Math.abs(computeDrift(audioTime, timelineTime)) > tolerance;
}

/** Timeline seconds to audio seconds. Audio is expected to start at 0. */
export function toAudioTime(timelineTime: number, offsetSeconds = 0): number {
  return Math.max(0, timelineTime + offsetSeconds);
}

export function clampSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1;
  return Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));
}

/**
 * What the audio element should do right now. A pause for a question wins over
 * the play flag, because the student is answering.
 */
export function resolveAudioIntent(input: {
  playing: boolean;
  pausedForInteraction: boolean;
  audioReady: boolean;
  hasAudio: boolean;
}): "play" | "pause" | "idle" {
  if (!input.hasAudio) return "idle";
  if (input.pausedForInteraction) return "pause";
  if (!input.playing) return "pause";
  if (!input.audioReady) return "idle";
  return "play";
}

export function shouldAutoResume(pause: PausePoint | null, elapsedSeconds: number): boolean {
  if (!pause) return false;
  if (pause.kind !== "thinking") return false;
  const wait = pause.autoResumeSeconds ?? 0;
  return elapsedSeconds >= wait;
}

/** Time to seek to when resuming, so the same pause does not fire twice. */
export function nextResumeTime(pause: PausePoint, epsilon = 0.08): number {
  return pause.at + epsilon;
}

export function computeVolume(muted: boolean, volume = 1): number {
  if (muted) return 0;
  return Math.min(1, Math.max(0, volume));
}

export function formatSpeed(speed: number): string {
  const clamped = clampSpeed(speed);
  return `${Number.isInteger(clamped) ? clamped.toFixed(1) : clamped}×`;
}

export type SyncStatus = "no-audio" | "loading" | "synced" | "paused" | "out-of-sync";

export function describeSync(input: {
  hasAudio: boolean;
  audioReady: boolean;
  playing: boolean;
  pausedForInteraction: boolean;
  drift?: number;
  tolerance?: number;
}): SyncStatus {
  if (!input.hasAudio) return "no-audio";
  if (!input.audioReady) return "loading";
  if (input.pausedForInteraction) return "paused";
  if (!input.playing) return "paused";
  const tolerance = input.tolerance ?? AUDIO_DRIFT_TOLERANCE_SECONDS;
  if (Math.abs(input.drift ?? 0) > tolerance) return "out-of-sync";
  return "synced";
}
