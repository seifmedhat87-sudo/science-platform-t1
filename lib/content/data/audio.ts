import { PENDING_SOURCE, SAMPLE_MARKER, type AudioFile, type SampleRow } from "../types";

const at = "2026-01-01T00:00:00.000Z";

/** Populated by `tools/tts/generate_audio.py` once the scripts are written. */

export const SAMPLE_AUDIO_FILE: SampleRow<AudioFile> = {
  _sample: SAMPLE_MARKER,
  id: "sample-audio",
  lessonId: "sample-lesson",
  sectionId: "sample-section",
  fileName: "SAMPLE_NOT_CONTENT.mp3",
  url: "/audio/SAMPLE_NOT_CONTENT.mp3",
  durationSeconds: 0,
  engine: "SAMPLE_NOT_CONTENT",
  voice: "SAMPLE_NOT_CONTENT",
  sampleRate: 0,
  checksum: null,
  status: "pending_book",
  source: PENDING_SOURCE,
  updatedAt: at,
};
