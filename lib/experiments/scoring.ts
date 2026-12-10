import type {
  Experiment,
  ExperimentAttempt,
  ExperimentScoreBreakdown,
} from "./types";

export const DEFAULT_WEIGHTS = { steps: 0.4, tools: 0.25, observation: 0.35 } as const;

/** Normalizes Arabic text for comparison: strips diacritics/tatweel, unifies letter forms. */
export function normalizeArabic(input: string): string {
  return input
    .normalize("NFKC")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ئ/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function tokenizeArabic(input: string): string[] {
  const normalized = normalizeArabic(input);
  return normalized.length === 0 ? [] : normalized.split(" ");
}

export interface StepOrderScore {
  correctPositions: number;
  total: number;
  ratio: number;
  firstMistakeIndex: number | null;
  misplacedIds: string[];
  exact: boolean;
}

/** Compares the student's step order against the canonical order. */
export function scoreStepOrder(expectedIds: string[], submittedIds: string[]): StepOrderScore {
  const total = expectedIds.length;
  if (total === 0) {
    return { correctPositions: 0, total: 0, ratio: 0, firstMistakeIndex: null, misplacedIds: [], exact: false };
  }

  let correctPositions = 0;
  let firstMistakeIndex: number | null = null;
  const misplacedIds: string[] = [];

  for (let index = 0; index < total; index += 1) {
    const expected = expectedIds[index];
    const actual = submittedIds[index];
    if (actual === expected) {
      correctPositions += 1;
    } else {
      if (firstMistakeIndex === null) firstMistakeIndex = index;
      if (actual !== undefined) misplacedIds.push(actual);
    }
  }

  return {
    correctPositions,
    total,
    ratio: correctPositions / total,
    firstMistakeIndex,
    misplacedIds,
    exact: correctPositions === total && submittedIds.length === total,
  };
}

export interface ToolSelectionScore {
  required: string[];
  selected: string[];
  missing: string[];
  extra: string[];
  ratio: number;
  exact: boolean;
}

export function scoreToolSelection(requiredIds: string[], selectedIds: string[]): ToolSelectionScore {
  const required = Array.from(new Set(requiredIds));
  const selected = Array.from(new Set(selectedIds));
  const missing = required.filter((id) => !selected.includes(id));
  const extra = selected.filter((id) => !required.includes(id));
  const ratio = required.length === 0 ? (extra.length === 0 ? 1 : 0) : (required.length - missing.length) / required.length;
  return { required, selected, missing, extra, ratio, exact: missing.length === 0 && extra.length === 0 };
}

export type ObservationVerdict = "empty" | "needs_more_detail" | "close" | "matches";

export interface ObservationScore {
  ratio: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  verdict: ObservationVerdict;
  normalizedLength: number;
}

/**
 * Compares a free-text observation with the expected one.
 * Matching is token overlap over the expected sentence plus accepted keywords,
 * so a student does not have to reproduce the book wording exactly.
 */
export function scoreObservation(
  expected: string,
  actual: string,
  keywords: string[] = [],
  passRatio = 0.6,
): ObservationScore {
  const actualTokens = new Set(tokenizeArabic(actual));
  const expectedTokens = Array.from(new Set(tokenizeArabic(expected)));
  const keywordTokens = keywords.flatMap((keyword) => tokenizeArabic(keyword)).filter((token) => token.length > 1);
  const targets = Array.from(new Set([...expectedTokens, ...keywordTokens])).filter((token) => token.length > 1);

  if (actualTokens.size === 0) {
    return { ratio: 0, matchedKeywords: [], missingKeywords: targets, verdict: "empty", normalizedLength: 0 };
  }
  if (targets.length === 0) {
    return {
      ratio: actualTokens.size > 0 ? 1 : 0,
      matchedKeywords: [],
      missingKeywords: [],
      verdict: actualTokens.size > 0 ? "matches" : "empty",
      normalizedLength: actualTokens.size,
    };
  }

  const matchedKeywords = targets.filter((token) => actualTokens.has(token));
  const missingKeywords = targets.filter((token) => !actualTokens.has(token));
  const ratio = matchedKeywords.length / targets.length;

  let verdict: ObservationVerdict;
  if (ratio >= 0.85) verdict = "matches";
  else if (ratio >= passRatio) verdict = "close";
  else verdict = "needs_more_detail";

  return { ratio, matchedKeywords, missingKeywords, verdict, normalizedLength: actualTokens.size };
}

export function scoreExperiment(
  input: { stepScore: number; toolScore: number; observationScore: number },
  weights = DEFAULT_WEIGHTS,
  passPercent = 60,
): ExperimentScoreBreakdown {
  const total =
    input.stepScore * weights.steps + input.toolScore * weights.tools + input.observationScore * weights.observation;
  const totalPercent = Math.round(Math.min(1, Math.max(0, total)) * 1000) / 10;
  return {
    stepScore: Math.round(input.stepScore * 1000) / 1000,
    toolScore: Math.round(input.toolScore * 1000) / 1000,
    observationScore: Math.round(input.observationScore * 1000) / 1000,
    totalPercent,
    passed: totalPercent >= passPercent,
    weights: { ...weights },
  };
}

/** Scores a full attempt in one call. Used by the simulator and by tests. */
export function scoreAttempt(
  experiment: Pick<Experiment, "steps" | "tools" | "expectedObservation" | "observationKeywords">,
  submission: { selectedToolIds: string[]; stepOrder: string[]; observation: string },
  passPercent = 60,
): {
  breakdown: ExperimentScoreBreakdown;
  step: StepOrderScore;
  tools: ToolSelectionScore;
  observation: ObservationScore;
} {
  const expectedOrder = [...experiment.steps].sort((a, b) => a.order - b.order).map((step) => step.id);
  const requiredTools = Array.from(new Set(experiment.steps.flatMap((step) => step.requiredToolIds)));
  const step = scoreStepOrder(expectedOrder, submission.stepOrder);
  const tools = scoreToolSelection(requiredTools, submission.selectedToolIds);
  const observation = scoreObservation(experiment.expectedObservation, submission.observation, experiment.observationKeywords);
  const breakdown = scoreExperiment(
    { stepScore: step.ratio, toolScore: tools.ratio, observationScore: observation.ratio },
    DEFAULT_WEIGHTS,
    passPercent,
  );
  return { breakdown, step, tools, observation };
}

export function toAttemptRecord(
  experiment: Pick<Experiment, "id">,
  submission: { selectedToolIds: string[]; stepOrder: string[]; observation: string },
  scored: ReturnType<typeof scoreAttempt>,
  meta: { id: string; studentId: string; attemptNumber: number; submittedAt?: string },
): ExperimentAttempt {
  return {
    id: meta.id,
    experimentId: experiment.id,
    studentId: meta.studentId,
    selectedToolIds: submission.selectedToolIds,
    stepOrder: submission.stepOrder,
    observation: submission.observation,
    stepScore: scored.step.ratio,
    toolScore: scored.tools.ratio,
    observationScore: scored.observation.ratio,
    totalPercent: scored.breakdown.totalPercent,
    attemptNumber: meta.attemptNumber,
    submittedAt: meta.submittedAt ?? new Date().toISOString(),
  };
}
