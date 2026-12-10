import { PENDING_SOURCE, SAMPLE_MARKER, type Experiment, type SampleRow } from "@/lib/experiments/types";

const at = "2026-01-01T00:00:00.000Z";

/** EMPTY ON PURPOSE: every experiment must be read from the source book. */

export const SAMPLE_EXPERIMENT: SampleRow<Experiment> = {
  _sample: SAMPLE_MARKER,
  id: "sample-experiment",
  lessonId: "sample-lesson",
  sectionId: null,
  title: "SAMPLE_NOT_CONTENT",
  label: "SAMPLE_NOT_CONTENT",
  goal: "SAMPLE_NOT_CONTENT",
  pageRef: null,
  sourceType: "SAMPLE_NOT_CONTENT",
  safetyLevel: "low",
  safetyNotes: [],
  tools: [
    { id: "tool-1", name: "SAMPLE_NOT_CONTENT 1", description: "SAMPLE_NOT_CONTENT" },
    { id: "tool-2", name: "SAMPLE_NOT_CONTENT 2", description: "SAMPLE_NOT_CONTENT" },
    { id: "tool-3", name: "SAMPLE_NOT_CONTENT 3", description: "SAMPLE_NOT_CONTENT" },
  ],
  steps: [
    {
      id: "step-1",
      order: 1,
      title: "SAMPLE_NOT_CONTENT",
      instruction: "SAMPLE_NOT_CONTENT",
      requiredToolIds: ["tool-1"],
      expectedObservation: "SAMPLE_NOT_CONTENT",
      hint: "SAMPLE_NOT_CONTENT",
      safetyNotes: [],
    },
    {
      id: "step-2",
      order: 2,
      title: "SAMPLE_NOT_CONTENT",
      instruction: "SAMPLE_NOT_CONTENT",
      requiredToolIds: ["tool-2"],
      expectedObservation: "SAMPLE_NOT_CONTENT",
      hint: "SAMPLE_NOT_CONTENT",
      safetyNotes: [],
    },
    {
      id: "step-3",
      order: 3,
      title: "SAMPLE_NOT_CONTENT",
      instruction: "SAMPLE_NOT_CONTENT",
      requiredToolIds: ["tool-1", "tool-3"],
      expectedObservation: "SAMPLE_NOT_CONTENT",
      hint: "SAMPLE_NOT_CONTENT",
      safetyNotes: [],
    },
  ],
  expectedObservation: "SAMPLE_NOT_CONTENT",
  conclusion: "SAMPLE_NOT_CONTENT",
  observationKeywords: ["SAMPLE_NOT_CONTENT"],
  videoId: null,
  printedMaterials: [],
  whatIfQuestions: [],
  printedReference: null,
  status: "pending_book",
  source: PENDING_SOURCE,
  updatedAt: at,
};
