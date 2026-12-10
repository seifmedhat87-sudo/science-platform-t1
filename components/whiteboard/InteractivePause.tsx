"use client";

import * as React from "react";
import { ArrowLeft, CheckCircle2, Lightbulb, Timer, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PausePoint } from "@/lib/whiteboard/types";

interface InteractivePauseProps {
  pause: PausePoint;
  answeredIndex: number | null;
  onAnswer: (index: number) => void;
  onResume: () => void;
}

export function InteractivePause({ pause, answeredIndex, onAnswer, onResume }: InteractivePauseProps) {
  const [secondsLeft, setSecondsLeft] = React.useState(pause.autoResumeSeconds ?? 0);

  React.useEffect(() => {
    setSecondsLeft(pause.autoResumeSeconds ?? 0);
  }, [pause.eventId, pause.autoResumeSeconds]);

  React.useEffect(() => {
    if (pause.kind !== "thinking") return;
    if (secondsLeft <= 0) {
      onResume();
      return;
    }
    const timer = window.setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [pause.kind, secondsLeft, onResume]);

  const answered = answeredIndex !== null;
  const isCorrect = answered && pause.correctIndex !== undefined && answeredIndex === pause.correctIndex;

  return (
    <div className="absolute inset-0 z-40 flex items-start justify-center overflow-y-auto bg-background/80 p-3 backdrop-blur-[3px] sm:items-center">
      <div className="my-auto w-full max-w-md rounded-2xl border bg-card p-4 shadow-xl sm:p-5" dir="rtl">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          {pause.kind === "question" ? (
            <>
              <Lightbulb className="size-4 text-warning" />
              توقف للسؤال — الصوت متوقف
            </>
          ) : (
            <>
              <Timer className="size-4 text-destructive" />
              توقف للتفكير {secondsLeft > 0 ? `— ${secondsLeft} ث` : ""}
            </>
          )}
        </div>

        <p className="text-base font-bold leading-relaxed">{pause.prompt}</p>

        {pause.kind === "question" && pause.choices ? (
          <div className="mt-3 grid gap-2">
            {pause.choices.map((choice, index) => {
              const chosen = answeredIndex === index;
              const showCorrect = answered && pause.correctIndex === index;
              return (
                <button
                  key={index}
                  type="button"
                  disabled={answered}
                  onClick={() => onAnswer(index)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-start text-sm transition-colors",
                    !answered && "hover:border-primary/60 hover:bg-primary/5",
                    showCorrect && "border-success/60 bg-success/10",
                    chosen && !isCorrect && "border-destructive/60 bg-destructive/10",
                    !chosen && !showCorrect && "border-border",
                  )}
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">
                    {index + 1}
                  </span>
                  <span className="flex-1">{choice}</span>
                  {showCorrect ? <CheckCircle2 className="size-4 text-success" /> : null}
                  {chosen && !isCorrect ? <XCircle className="size-4 text-destructive" /> : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {pause.kind === "thinking" ? (
          <p className="mt-2 text-sm text-muted-foreground">
            فكّر في السؤال قبل المتابعة. سيكمل الشرح تلقائيًا عند انتهاء العدّ.
          </p>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {answered
              ? isCorrect
                ? "إجابة صحيحة، تابع الشرح."
                : pause.correctIndex === undefined
                  ? "تم تسجيل إجابتك."
                  : "ليست الإجابة الصحيحة، ستظهر الإجابة في اللوحة."
              : "الإجابة توقف الصوت ثم تكمل من نفس اللحظة."}
          </span>
          <Button size="sm" onClick={onResume} disabled={pause.kind === "question" && !answered}>
            متابعة
            <ArrowLeft className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default InteractivePause;
