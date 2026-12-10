import type { ContentMeta, ID, SourceRef } from "@/lib/content/types";

export { PENDING_SOURCE, SAMPLE_MARKER, type ContentMeta, type SampleRow } from "@/lib/content/types";

export type SafetyLevel = "low" | "medium" | "high";

export interface ExperimentTool {
  id: ID;
  name: string;
  description: string;
  /** Lucide icon name; the UI falls back to a generic beaker. */
  icon?: string;
  safetyNote?: string;
}

export interface ExperimentStep {
  id: ID;
  order: number;
  title: string;
  instruction: string;
  /** What the student is expected to do at this step, as the content states it. */
  expectedAction?: string;
  feedbackCorrect?: string;
  feedbackWrong?: string;
  /** Tool ids the student must have picked before this step is valid. */
  requiredToolIds: ID[];
  /** What the student should notice. Compared against their observation. */
  expectedObservation: string;
  hint?: string;
  safetyNotes: string[];
}

export interface Experiment extends ContentMeta {
  id: ID;
  lessonId: ID;
  sectionId: ID | null;
  title: string;
  /** Label the book uses, e.g. "نشاط". */
  label: string;
  goal: string;
  pageRef: string | null;
  sourceType: string;
  safetyLevel: SafetyLevel;
  /** False when the content did not state a level, so the UI does not imply one. */
  safetyLevelStated?: boolean;
  safetyNotes: string[];
  tools: ExperimentTool[];
  steps: ExperimentStep[];
  /** The observation a correct run produces. */
  expectedObservation: string;
  /** Revealed only after the student submits an attempt. */
  conclusion: string;
  /** Keywords accepted as equivalent to the expected observation. */
  observationKeywords: string[];
  videoId: ID | null;
  printedMaterials: string[];
  whatIfQuestions: { question: string; answer: string; explanation: string }[];
  printedReference: { page: string; heading: string; rows: string[][] } | null;
}

/** A printed research task: it is not a hands-on experiment and has no answer key. */
export interface ResearchActivity extends ContentMeta {
  id: ID;
  lessonId: ID;
  sectionId: ID | null;
  title: string;
  pageRef: string | null;
  type: string;
  printedTask: string;
  deliverable: string;
  teacherNote: string;
}

export interface ExperimentAttempt {
  id: ID;
  experimentId: ID;
  studentId: ID;
  selectedToolIds: ID[];
  /** Step ids in the order the student arranged them. */
  stepOrder: ID[];
  observation: string;
  stepScore: number;
  toolScore: number;
  observationScore: number;
  totalPercent: number;
  attemptNumber: number;
  submittedAt: string;
}

export type ExperimentProgressStatus = "not_started" | "in_progress" | "attempted" | "completed";

export interface ExperimentProgress {
  experimentId: ID;
  studentId: ID;
  status: ExperimentProgressStatus;
  selectedToolIds: ID[];
  stepOrder: ID[];
  observationDraft: string;
  attempts: ExperimentAttempt[];
  bestPercent: number;
  updatedAt: string;
}

export interface ExperimentScoreBreakdown {
  stepScore: number;
  toolScore: number;
  observationScore: number;
  totalPercent: number;
  passed: boolean;
  weights: { steps: number; tools: number; observation: number };
}

export interface PendingField {
  path: string;
  reason: string;
}

export interface ExperimentReadiness {
  ready: boolean;
  pending: PendingField[];
  source: SourceRef | null;
}
