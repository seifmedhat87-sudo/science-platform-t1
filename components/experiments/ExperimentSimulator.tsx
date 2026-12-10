"use client";

import * as React from "react";
import { ArrowLeft, Check, FlaskConical, ListOrdered, NotebookPen, Trophy } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn, uid } from "@/lib/utils";
import {
  scoreAttempt,
  scoreStepOrder,
  scoreToolSelection,
  toAttemptRecord,
  type ObservationScore,
  type StepOrderScore,
  type ToolSelectionScore,
} from "@/lib/experiments/scoring";
import { validateObservation } from "@/lib/experiments/validation";
import { useExperimentHydrated, useExperimentStore } from "@/lib/session/experiment-store";
import type { Experiment } from "@/lib/experiments/types";
import { LabToolsPanel } from "./LabToolsPanel";
import { ExperimentStep } from "./ExperimentStep";
import { ObservationInput } from "./ObservationInput";
import { ConclusionReveal, type ExperimentResult } from "./ConclusionReveal";

const PHASES = ["tools", "order", "observe", "result"] as const;
type Phase = (typeof PHASES)[number];

const phaseMeta: Record<Phase, { title: string; icon: React.ComponentType<{ className?: string }> }> = {
  tools: { title: "الأدوات", icon: FlaskConical },
  order: { title: "ترتيب الخطوات", icon: ListOrdered },
  observe: { title: "الملاحظة", icon: NotebookPen },
  result: { title: "النتيجة", icon: Trophy },
};

/** Deterministic shuffle so server and client render the same starting order. */
function shuffleIds(ids: string[], seed: string): string[] {
  const result = [...ids];
  let hash = 0;
  for (const character of seed) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  for (let index = result.length - 1; index > 0; index -= 1) {
    hash = (hash * 1103515245 + 12345) >>> 0;
    const swap = hash % (index + 1);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

export function ExperimentSimulator({ experiment, studentId = "demo-student-1" }: { experiment: Experiment; studentId?: string }) {
  const hydrated = useExperimentHydrated();
  const record = useExperimentStore((state) => state.records[experiment.id]);
  const update = useExperimentStore((state) => state.update);
  const addAttempt = useExperimentStore((state) => state.addAttempt);
  const resetStore = useExperimentStore((state) => state.reset);

  const canonicalOrder = React.useMemo(
    () => [...experiment.steps].sort((a, b) => a.order - b.order).map((step) => step.id),
    [experiment.steps],
  );
  const requiredTools = React.useMemo(
    () => Array.from(new Set(experiment.steps.flatMap((step) => step.requiredToolIds))),
    [experiment.steps],
  );

  const [phase, setPhase] = React.useState<Phase>("tools");
  const [selectedTools, setSelectedTools] = React.useState<string[]>([]);
  const [stepOrder, setStepOrder] = React.useState<string[]>(() => shuffleIds(canonicalOrder, experiment.id));
  const [observation, setObservation] = React.useState("");
  const [toolFeedback, setToolFeedback] = React.useState<ToolSelectionScore | null>(null);
  const [orderFeedback, setOrderFeedback] = React.useState<StepOrderScore | null>(null);
  const [observationErrors, setObservationErrors] = React.useState<string[]>([]);
  const [observationFeedback, setObservationFeedback] = React.useState<ObservationScore | null>(null);
  const [result, setResult] = React.useState<ExperimentResult | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const loaded = React.useRef(false);

  React.useEffect(() => {
    if (!hydrated || loaded.current) return;
    loaded.current = true;
    if (!record) return;
    if (record.selectedToolIds.length > 0) setSelectedTools(record.selectedToolIds);
    if (record.stepOrder.length === canonicalOrder.length) setStepOrder(record.stepOrder);
    if (record.observation) setObservation(record.observation);
    const lastAttempt = record.attempts[record.attempts.length - 1];
    if (lastAttempt) {
      const scored = scoreAttempt(experiment, {
        selectedToolIds: lastAttempt.selectedToolIds,
        stepOrder: lastAttempt.stepOrder,
        observation: lastAttempt.observation,
      });
      setResult({ ...scored, attemptNumber: lastAttempt.attemptNumber });
      setObservationFeedback(scored.observation);
    }
  }, [hydrated, record, canonicalOrder.length, experiment]);

  const attempts = record?.attempts.length ?? 0;
  const phaseIndex = PHASES.indexOf(phase);

  const toggleTool = (toolId: string) => {
    setSelectedTools((current) => {
      const next = current.includes(toolId) ? current.filter((id) => id !== toolId) : [...current, toolId];
      update(experiment.id, { selectedToolIds: next });
      return next;
    });
    setToolFeedback(null);
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    setStepOrder((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      update(experiment.id, { stepOrder: next });
      return next;
    });
    setOrderFeedback(null);
  };

  const checkTools = () => {
    const score = scoreToolSelection(requiredTools, selectedTools);
    setToolFeedback(score);
    if (score.exact) {
      setNotice("اختيار الأدوات صحيح. رتّب الخطوات الآن.");
      setPhase("order");
    }
  };

  const checkOrder = () => {
    const score = scoreStepOrder(canonicalOrder, stepOrder);
    setOrderFeedback(score);
    if (score.exact) {
      setNotice("ترتيب الخطوات صحيح. سجّل ملاحظتك.");
      setPhase("observe");
    }
  };

  const submitObservation = () => {
    const validation = validateObservation(observation);
    setObservationErrors(validation.errors);
    if (!validation.ok) return;

    const scored = scoreAttempt(experiment, {
      selectedToolIds: selectedTools,
      stepOrder,
      observation,
    });
    const attemptNumber = attempts + 1;
    setResult({ ...scored, attemptNumber });
    setObservationFeedback(scored.observation);
    addAttempt(
      experiment.id,
      toAttemptRecord(
        experiment,
        { selectedToolIds: selectedTools, stepOrder, observation },
        scored,
        { id: uid("attempt"), studentId, attemptNumber },
      ),
    );
    setPhase("result");
  };

  const retry = () => {
    resetStore(experiment.id);
    setSelectedTools([]);
    setStepOrder(shuffleIds(canonicalOrder, `${experiment.id}-${Date.now()}`));
    setObservation("");
    setToolFeedback(null);
    setOrderFeedback(null);
    setObservationErrors([]);
    setObservationFeedback(null);
    setResult(null);
    setNotice(null);
    setPhase("tools");
  };

  const stepStatus = (stepId: string): "idle" | "correct" | "wrong" => {
    if (!orderFeedback) return "idle";
    const index = stepOrder.indexOf(stepId);
    return canonicalOrder[index] === stepId ? "correct" : "wrong";
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-1.5" aria-label="مراحل التجربة">
        {PHASES.map((item, index) => {
          const meta = phaseMeta[item];
          const Icon = meta.icon;
          const active = item === phase;
          const done = index < phaseIndex;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setPhase(item)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] font-medium transition-colors sm:flex-row sm:justify-center sm:text-xs",
                active && "border-primary bg-primary/10 text-primary",
                done && !active && "border-success/40 bg-success/5 text-success",
                !active && !done && "text-muted-foreground",
              )}
            >
              <span className={cn("grid size-6 place-items-center rounded-full", active ? "bg-primary text-primary-foreground" : "bg-muted")}>
                {done ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
              </span>
              <span>{meta.title}</span>
            </button>
          );
        })}
      </div>

      {notice ? (
        <Alert variant="success">
          <Check />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ) : null}

      {phase === "tools" ? (
        <Card>
          <CardContent className="space-y-4 pt-5">
            <LabToolsPanel tools={experiment.tools} selectedIds={selectedTools} onToggle={toggleTool} feedback={toolFeedback} />
            {toolFeedback && !toolFeedback.exact ? (
              <Alert variant="warning">
                <AlertTitle>راجع اختيارك</AlertTitle>
                <AlertDescription>
                  {toolFeedback.missing.length > 0 ? (
                    <p>أدوات ناقصة: {toolFeedback.missing.map((id) => experiment.tools.find((tool) => tool.id === id)?.name ?? id).join("، ")}</p>
                  ) : null}
                  {toolFeedback.extra.length > 0 ? (
                    <p>أدوات غير مطلوبة: {toolFeedback.extra.map((id) => experiment.tools.find((tool) => tool.id === id)?.name ?? id).join("، ")}</p>
                  ) : null}
                </AlertDescription>
              </Alert>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-muted-foreground">يُحفظ تقدمك تلقائيًا على هذا الجهاز.</p>
              <Button onClick={checkTools} disabled={selectedTools.length === 0}>
                تحقق من الأدوات
                <ArrowLeft className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {phase === "order" ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">رتّب خطوات التجربة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {stepOrder.map((stepId, index) => {
              const step = experiment.steps.find((item) => item.id === stepId);
              if (!step) return null;
              return (
                <ExperimentStep
                  key={stepId}
                  step={step}
                  index={index}
                  total={stepOrder.length}
                  status={stepStatus(stepId)}
                  onMoveUp={() => moveStep(index, -1)}
                  onMoveDown={() => moveStep(index, 1)}
                />
              );
            })}
            {orderFeedback && !orderFeedback.exact ? (
              <Alert variant="warning">
                <AlertTitle>الترتيب غير صحيح</AlertTitle>
                <AlertDescription>
                  المواضع الصحيحة: {orderFeedback.correctPositions} من {orderFeedback.total}. راجع الخطوات المظللة.
                </AlertDescription>
              </Alert>
            ) : null}
            <div className="flex items-center justify-between gap-2 pt-1">
              <Button variant="ghost" size="sm" onClick={() => setPhase("tools")}>
                السابق
              </Button>
              <Button onClick={checkOrder}>
                تحقق من الترتيب
                <ArrowLeft className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {phase === "observe" ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">ماذا لاحظت؟</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ObservationInput
              value={observation}
              onChange={(value) => {
                setObservation(value);
                update(experiment.id, { observation: value });
                setObservationErrors([]);
              }}
              errors={observationErrors}
              feedback={observationFeedback}
            />
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={() => setPhase("order")}>
                السابق
              </Button>
              <Button onClick={submitObservation}>
                إرسال المحاولة
                <ArrowLeft className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {phase === "result" ? (
        <div className="space-y-3">
          <ConclusionReveal conclusion={experiment.conclusion} result={result} attempts={attempts} onRetry={retry} />
          {!result ? (
            <Alert variant="muted">
              <NotebookPen />
              <AlertDescription>أرسل محاولة من خطوة الملاحظة لعرض النتيجة والاستنتاج.</AlertDescription>
            </Alert>
          ) : null}
          <Separator />
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <Badge variant="outline" className="num">
              محاولات: {attempts}
            </Badge>
            <Badge variant="outline" className="num">
              أدوات: {selectedTools.length}/{experiment.tools.length}
            </Badge>
            <span>نسبة النجاح المطلوبة 60%.</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default ExperimentSimulator;
