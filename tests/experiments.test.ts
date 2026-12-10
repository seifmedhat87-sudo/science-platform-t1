import { describe, expect, it } from "vitest";

import { SAMPLE_EXPERIMENT } from "@/lib/content/data/experiments";
import { normalizeArabic, scoreAttempt, scoreExperiment, scoreObservation, scoreStepOrder, scoreToolSelection } from "@/lib/experiments/scoring";
import { getExperimentReadiness, validateAttempt, validateObservation, validateAttemptAgainstExperiment } from "@/lib/experiments/validation";

describe("scoreStepOrder", () => {
  it("scores exact orders", () => {
    expect(scoreStepOrder(["a", "b", "c"], ["a", "b", "c"])).toMatchObject({ correctPositions: 3, ratio: 1, exact: true });
  });

  it("reports the first mistake and misplaced ids", () => {
    const result = scoreStepOrder(["a", "b", "c"], ["a", "c", "b"]);
    expect(result.correctPositions).toBe(1);
    expect(result.firstMistakeIndex).toBe(1);
    expect(result.misplacedIds).toEqual(["c", "b"]);
    expect(result.exact).toBe(false);
  });

  it("handles empty input", () => {
    expect(scoreStepOrder([], [])).toMatchObject({ total: 0, ratio: 0, exact: false });
  });
});

describe("scoreToolSelection", () => {
  it("is exact when the sets match", () => {
    expect(scoreToolSelection(["a", "b"], ["b", "a"])).toMatchObject({ ratio: 1, exact: true, missing: [], extra: [] });
  });

  it("lists missing and extra tools", () => {
    const result = scoreToolSelection(["a", "b"], ["b", "c"]);
    expect(result.missing).toEqual(["a"]);
    expect(result.extra).toEqual(["c"]);
    expect(result.ratio).toBe(0.5);
  });

  it("ignores duplicates", () => {
    expect(scoreToolSelection(["a"], ["a", "a"]).exact).toBe(true);
  });
});

describe("scoreObservation", () => {
  it("normalizes Arabic letters and diacritics", () => {
    expect(normalizeArabic("التمثيل الضوئيّ")).toBe(normalizeArabic("التمثيل الضويي"));
    expect(normalizeArabic("مُحَلَّل")).toBe("محلل");
  });

  it("flags an empty observation", () => {
    const score = scoreObservation("SAMPLE_NOT_CONTENT", "   ");
    expect(score.verdict).toBe("empty");
    expect(score.ratio).toBe(0);
  });

  it("matches a full answer", () => {
    const score = scoreObservation("لون المحلول تغير", "لون المحلول تغير");
    expect(score.ratio).toBe(1);
    expect(score.verdict).toBe("matches");
  });

  it("accepts keywords as alternatives", () => {
    const score = scoreObservation("لون المحلول تغير", "تغير اللون", ["تغير"]);
    expect(score.ratio).toBeGreaterThan(0);
    expect(score.matchedKeywords).toContain("تغير");
  });

  it("asks for more detail on a weak answer", () => {
    const score = scoreObservation("لون المحلول تغير بعد التسخين", "لا اعرف");
    expect(score.verdict).toBe("needs_more_detail");
  });
});

describe("scoreExperiment", () => {
  it("weights the three parts and passes at 60%", () => {
    const breakdown = scoreExperiment({ stepScore: 1, toolScore: 1, observationScore: 1 });
    expect(breakdown.totalPercent).toBe(100);
    expect(breakdown.passed).toBe(true);

    const low = scoreExperiment({ stepScore: 0, toolScore: 0, observationScore: 0 });
    expect(low.passed).toBe(false);
  });

  it("scores a full attempt", () => {
    const submission = {
      selectedToolIds: SAMPLE_EXPERIMENT.steps.flatMap((step) => step.requiredToolIds),
      stepOrder: [...SAMPLE_EXPERIMENT.steps].sort((a, b) => a.order - b.order).map((step) => step.id),
      observation: SAMPLE_EXPERIMENT.expectedObservation,
    };
    const scored = scoreAttempt(SAMPLE_EXPERIMENT, submission);
    expect(scored.step.exact).toBe(true);
    expect(scored.tools.exact).toBe(true);
    expect(scored.breakdown.totalPercent).toBe(100);
    expect(scored.breakdown.passed).toBe(true);
  });
});

describe("validation", () => {
  it("rejects a short observation", () => {
    expect(validateObservation("قصير").ok).toBe(false);
    expect(validateObservation(SAMPLE_EXPERIMENT.expectedObservation).ok).toBe(true);
  });

  it("rejects an incomplete attempt payload", () => {
    const result = validateAttempt({ selectedToolIds: [], stepOrder: [], observation: "" });
    expect(result.ok).toBe(false);
    expect(Object.keys(result.errors).length).toBeGreaterThan(0);
  });

  it("accepts a complete payload", () => {
    const result = validateAttempt({
      selectedToolIds: ["tool-1"],
      stepOrder: ["step-1"],
      observation: "SAMPLE_NOT_CONTENT",
    });
    expect(result.ok).toBe(true);
  });

  it("detects unknown ids and wrong step counts", () => {
    const issues = validateAttemptAgainstExperiment(SAMPLE_EXPERIMENT, {
      selectedToolIds: ["tool-1", "nope"],
      stepOrder: ["step-1"],
      observation: "x",
    });
    expect(issues.some((issue) => issue.includes("أداة غير معروفة"))).toBe(true);
    expect(issues.some((issue) => issue.includes("عدد الخطوات"))).toBe(true);
  });

  it("reports readiness gaps for the sample experiment", () => {
    const pending = getExperimentReadiness(SAMPLE_EXPERIMENT);
    expect(pending.some((field) => field.path === "status")).toBe(true);
    expect(pending.some((field) => field.path === "source")).toBe(true);
  });
});
