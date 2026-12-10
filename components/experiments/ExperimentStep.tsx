"use client";

import { ArrowDown, ArrowUp, GripVertical, Lightbulb } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ExperimentStep as ExperimentStepType } from "@/lib/experiments/types";

interface ExperimentStepProps {
  step: ExperimentStepType;
  index: number;
  total: number;
  status?: "idle" | "correct" | "wrong";
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  showHint?: boolean;
  onToggleHint?: () => void;
  readOnly?: boolean;
}

export function ExperimentStep({
  step,
  index,
  total,
  status = "idle",
  onMoveUp,
  onMoveDown,
  showHint,
  onToggleHint,
  readOnly,
}: ExperimentStepProps) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-3 transition-colors",
        status === "correct" && "border-success/50 bg-success/5",
        status === "wrong" && "border-destructive/50 bg-destructive/5",
      )}
    >
      <div className="flex items-start gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{step.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.instruction}</p>
          {step.requiredToolIds.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {step.requiredToolIds.map((toolId) => (
                <Badge key={toolId} variant="secondary" className="text-[10px]">
                  {toolId}
                </Badge>
              ))}
            </div>
          ) : null}
          {step.hint ? (
            <div className="mt-2">
              {showHint ? (
                <p className="rounded-md bg-warning/10 px-2 py-1.5 text-xs text-muted-foreground">{step.hint}</p>
              ) : (
                <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={onToggleHint}>
                  <Lightbulb className="size-3" />
                  تلميح
                </Button>
              )}
            </div>
          ) : null}
        </div>

        {!readOnly ? (
          <div className="flex flex-col gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onMoveUp}
              disabled={index === 0}
              aria-label="تحريك لأعلى"
            >
              <ArrowUp className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onMoveDown}
              disabled={index === total - 1}
              aria-label="تحريك لأسفل"
            >
              <ArrowDown className="size-3.5" />
            </Button>
          </div>
        ) : (
          <GripVertical className="size-4 text-muted-foreground" aria-hidden />
        )}
      </div>
    </div>
  );
}

export default ExperimentStep;
