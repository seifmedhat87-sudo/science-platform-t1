"use client";

import { Check, Wrench } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ExperimentTool } from "@/lib/experiments/types";
import type { ToolSelectionScore } from "@/lib/experiments/scoring";

interface LabToolsPanelProps {
  tools: ExperimentTool[];
  selectedIds: string[];
  onToggle: (toolId: string) => void;
  feedback?: ToolSelectionScore | null;
  disabled?: boolean;
}

export function LabToolsPanel({ tools, selectedIds, onToggle, feedback, disabled }: LabToolsPanelProps) {
  const feedbackFor = (toolId: string) => {
    if (!feedback) return null;
    if (feedback.missing.includes(toolId)) return "missing";
    if (feedback.extra.includes(toolId)) return "extra";
    return "correct";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <Wrench className="size-4 text-primary" />
          اختر الأدوات
        </h3>
        <Badge variant="secondary" className="num">
          {selectedIds.length}/{tools.length}
        </Badge>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {tools.map((tool) => {
          const selected = selectedIds.includes(tool.id);
          const state = feedbackFor(tool.id);
          return (
            <button
              key={tool.id}
              type="button"
              disabled={disabled}
              onClick={() => onToggle(tool.id)}
              aria-pressed={selected}
              className={cn(
                "flex items-start gap-2 rounded-lg border p-3 text-start transition-colors",
                selected ? "border-primary/60 bg-primary/5" : "border-border hover:border-primary/40",
                state === "missing" && "border-warning/70 bg-warning/10",
                state === "extra" && "border-destructive/60 bg-destructive/5",
                disabled && "cursor-not-allowed opacity-70",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded border",
                  selected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                )}
              >
                {selected ? <Check className="size-3.5" strokeWidth={3} /> : null}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{tool.name}</span>
                <span className="block text-xs text-muted-foreground">{tool.description}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default LabToolsPanel;
