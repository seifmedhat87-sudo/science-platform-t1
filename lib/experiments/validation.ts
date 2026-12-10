import { z } from "zod";

import type { Experiment, ExperimentAttempt, PendingField } from "./types";

export const experimentToolSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  icon: z.string().optional(),
  safetyNote: z.string().optional(),
});

export const experimentStepSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative(),
  title: z.string().min(1),
  instruction: z.string().min(1),
  requiredToolIds: z.array(z.string().min(1)),
  expectedObservation: z.string().min(1),
  hint: z.string().optional(),
  safetyNotes: z.array(z.string()),
});

export const experimentSchema = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  title: z.string().min(1),
  goal: z.string().min(1),
  safetyLevel: z.enum(["low", "medium", "high"]),
  safetyNotes: z.array(z.string()),
  tools: z.array(experimentToolSchema).min(1),
  steps: z.array(experimentStepSchema).min(1),
  expectedObservation: z.string().min(1),
  conclusion: z.string().min(1),
  observationKeywords: z.array(z.string()),
  videoId: z.string().nullable(),
  status: z.enum(["pending_book", "draft", "in_review", "published"]),
  source: z.object({
    page: z.number().int().positive().nullable(),
    locator: z.string().nullable(),
    edition: z.string().nullable(),
    verification: z.enum(["pending_book", "verified"]),
    verifiedBy: z.string().nullable().optional(),
    verifiedAt: z.string().nullable().optional(),
  }),
  updatedAt: z.string(),
});

export const observationSubmissionSchema = z.object({
  observation: z
    .string()
    .trim()
    .min(10, "اكتب ملاحظة أطول قليلًا (10 أحرف على الأقل).")
    .max(600, "الملاحظة طويلة جدًا."),
});

export const attemptSubmissionSchema = z.object({
  selectedToolIds: z.array(z.string()).min(1, "اختر أداة واحدة على الأقل."),
  stepOrder: z.array(z.string()).min(1, "رتّب خطوات التجربة."),
  observation: observationSubmissionSchema.shape.observation,
});

export type AttemptSubmission = z.infer<typeof attemptSubmissionSchema>;

export function validateObservation(observation: string) {
  const result = observationSubmissionSchema.safeParse({ observation });
  if (result.success) return { ok: true as const, value: result.data.observation, errors: [] as string[] };
  return {
    ok: false as const,
    value: observation,
    errors: result.error.issues.map((issue) => issue.message),
  };
}

export function validateAttempt(submission: unknown): {
  ok: boolean;
  data: AttemptSubmission | null;
  errors: Record<string, string[]>;
} {
  const result = attemptSubmissionSchema.safeParse(submission);
  if (result.success) return { ok: true, data: result.data, errors: {} };
  const errors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "form";
    errors[key] = [...(errors[key] ?? []), issue.message];
  }
  return { ok: false, data: null, errors };
}

/** True when the student picked exactly the tools the experiment needs. */
export function hasRequiredTools(experiment: Experiment, selectedToolIds: string[]): boolean {
  const required = new Set(experiment.steps.flatMap((step) => step.requiredToolIds));
  return Array.from(required).every((id) => selectedToolIds.includes(id));
}

/** Checks an attempt against the experiment definition without scoring it. */
export function validateAttemptAgainstExperiment(
  experiment: Experiment,
  attempt: Pick<ExperimentAttempt, "selectedToolIds" | "stepOrder" | "observation">,
): string[] {
  const issues: string[] = [];
  const toolIds = new Set(experiment.tools.map((tool) => tool.id));
  const stepIds = new Set(experiment.steps.map((step) => step.id));

  for (const id of attempt.selectedToolIds) {
    if (!toolIds.has(id)) issues.push(`أداة غير معروفة: ${id}`);
  }
  for (const id of attempt.stepOrder) {
    if (!stepIds.has(id)) issues.push(`خطوة غير معروفة: ${id}`);
  }
  if (attempt.stepOrder.length !== experiment.steps.length) {
    issues.push("عدد الخطوات المرتبة لا يطابق التجربة.");
  }
  if (!attempt.observation.trim()) issues.push("الملاحظة فارغة.");
  return issues;
}

/**
 * Lists everything that still has to come from the source book before the
 * experiment can be shown to students. Used by the teacher review screen.
 */
export function getExperimentReadiness(experiment: Experiment): PendingField[] {
  const pending: PendingField[] = [];
  const push = (path: string, reason: string) => pending.push({ path, reason });

  if (experiment.status === "pending_book") push("status", "لم يُراجع بعد من كتاب المصدر");
  if (experiment.source.verification !== "verified") push("source", "مرجع الصفحة غير موثّق");
  if (experiment.steps.length === 0) push("steps", "لا توجد خطوات");
  if (experiment.tools.length === 0) push("tools", "لا توجد أدوات");
  if (!experiment.expectedObservation.trim()) push("expectedObservation", "الملاحظة المتوقعة فارغة");
  if (!experiment.conclusion.trim()) push("conclusion", "الاستنتاج فارغ");
  if (experiment.safetyLevel !== "low" && experiment.safetyNotes.length === 0) {
    push("safetyNotes", "تجربة بمستوى خطر يحتاج ملاحظات سلامة");
  }
  return pending;
}
