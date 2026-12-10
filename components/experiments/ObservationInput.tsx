"use client";

import * as React from "react";
import { Eye, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ObservationScore } from "@/lib/experiments/scoring";

interface ObservationInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  disabled?: boolean;
  errors?: string[];
  feedback?: ObservationScore | null;
  minLength?: number;
  className?: string;
}

export function ObservationInput({
  value,
  onChange,
  onSubmit,
  disabled,
  errors = [],
  feedback,
  minLength = 10,
  className,
}: ObservationInputProps) {
  const id = React.useId();
  const remaining = Math.max(0, minLength - value.trim().length);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="flex items-center gap-2 text-sm font-bold">
          <Eye className="size-4 text-primary" />
          سجّل ملاحظتك
        </Label>
        <span className="num text-[11px] text-muted-foreground">{value.trim().length}/600</span>
      </div>
      <Textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value.slice(0, 600))}
        disabled={disabled}
        placeholder="اكتب ما لاحظته أثناء التجربة بكلماتك."
        aria-invalid={errors.length > 0}
        className={cn(errors.length > 0 && "border-destructive focus-visible:ring-destructive")}
      />
      {remaining > 0 ? (
        <p className="text-[11px] text-muted-foreground">اكتب {remaining} حرفًا على الأقل.</p>
      ) : null}
      {errors.length > 0 ? (
        <p className="text-xs text-destructive" role="alert">
          {errors[0]}
        </p>
      ) : null}

      {feedback ? (
        <div
          className={cn(
            "rounded-lg border p-2.5 text-xs",
            feedback.verdict === "matches" && "border-success/40 bg-success/5",
            feedback.verdict === "close" && "border-warning/50 bg-warning/10",
            (feedback.verdict === "needs_more_detail" || feedback.verdict === "empty") &&
              "border-destructive/40 bg-destructive/5",
          )}
        >
          <p className="font-semibold">
            {feedback.verdict === "matches"
              ? "ملاحظتك قريبة جدًا من المتوقع."
              : feedback.verdict === "close"
                ? "ملاحظتك قريبة، لكن ينقصها تفاصيل."
                : feedback.verdict === "empty"
                  ? "لم تكتب ملاحظة."
                  : "تحتاج ملاحظتك إلى تفاصيل أكثر."}
          </p>
          <p className="mt-1 text-muted-foreground">
            تطابق {Math.round(feedback.ratio * 100)}% من العناصر المتوقعة.
          </p>
        </div>
      ) : null}

      {onSubmit ? (
        <Button onClick={onSubmit} disabled={disabled} className="w-full sm:w-auto">
          <Send className="size-4" />
          إرسال المحاولة
        </Button>
      ) : null}
    </div>
  );
}

export default ObservationInput;
