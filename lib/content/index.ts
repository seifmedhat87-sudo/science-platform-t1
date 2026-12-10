/**
 * Client-safe content exports: types and sample rows only.
 *
 * Real content is read from `content/` by `lib/content/load.ts` in server
 * components. Nothing here touches the filesystem, so client components can
 * import these types and sample rows safely.
 */
export * from "./types";
export * from "./data/classes";
export * from "./data/curriculum";
export * from "./data/audio";
export * from "./data/questions";
export * from "./data/experiments";
export * from "./data/whiteboards";
export * from "./data/engagement";

export const SAMPLE_VIDEO_ID = "SAMPLE_NOT_CONTENT";
export const SAMPLE_EXPERIMENT_ID = "sample-experiment";
export const SAMPLE_EXAM_ID = "sample-exam";
export const SAMPLE_ATTEMPT_ID = "SAMPLE_NOT_CONTENT";
