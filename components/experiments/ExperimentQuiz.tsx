"use client";

import * as React from "react";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateScore } from "@/lib/learning/scoring";
import { cn } from "@/lib/utils";
import type { Question } from "@/lib/content/types";

interface ExperimentQuizProps {
  questions: Question[];
  title?: string;
}

export function ExperimentQuiz({ questions, title = "تحقق سريع" }: ExperimentQuizProps) {
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const [submitted, setSubmitted] = React.useState(false);
  const [result, setResult] = React.useState<ReturnType<typeof calculateScore> | null>(null);

  if (questions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-muted-foreground">
            <HelpCircle className="size-4" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">لا توجد أسئلة لهذه التجربة بعد. تُكتب من كتاب المصدر.</p>
        </CardContent>
      </Card>
    );
  }

  const submit = () => {
    const payload = questions.map((question) => ({
      questionId: question.id,
      value: answers[question.id] ?? null,
    }));
    setResult(calculateScore(payload, questions, 50));
    setSubmitted(true);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2">
          <HelpCircle className="size-4 text-primary" />
          {title}
        </CardTitle>
        {result ? <Badge variant={result.passed ? "success" : "warning"}>{result.percent}%</Badge> : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {questions.map((question, questionIndex) => {
          const perQuestion = result?.perQuestion.find((row) => row.questionId === question.id);
          return (
            <div key={question.id} className="space-y-2">
              <p className="text-sm font-semibold">
                {questionIndex + 1}. {question.prompt}
              </p>
              <div className="grid gap-1.5">
                {question.choices.map((choice, index) => {
                  const chosen = answers[question.id] === index;
                  const isCorrect = submitted && question.correctAnswer === index;
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((current) => ({ ...current, [question.id]: index }))}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 text-start text-sm",
                        chosen && !submitted && "border-primary/60 bg-primary/5",
                        isCorrect && "border-success/60 bg-success/10",
                        submitted && chosen && !isCorrect && "border-destructive/60 bg-destructive/5",
                      )}
                    >
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-bold">
                        {index + 1}
                      </span>
                      <span className="flex-1">{choice}</span>
                      {isCorrect ? <CheckCircle2 className="size-4 text-success" /> : null}
                      {submitted && chosen && !isCorrect ? <XCircle className="size-4 text-destructive" /> : null}
                    </button>
                  );
                })}
              </div>
              {submitted && perQuestion ? (
                <p className={cn("text-xs", perQuestion.correct ? "text-success" : "text-destructive")}>
                  {perQuestion.correct ? "إجابة صحيحة." : "إجابة غير صحيحة."}
                  {question.explanation ? ` ${question.explanation}` : ""}
                </p>
              ) : null}
            </div>
          );
        })}

        {submitted && result ? (
          <Alert variant={result.passed ? "success" : "warning"}>
            <CheckCircle2 />
            <AlertTitle>النتيجة</AlertTitle>
            <AlertDescription>
              {result.score} من {result.maxScore} نقطة ({result.percent}%).
            </AlertDescription>
          </Alert>
        ) : null}

        <Button onClick={submit} disabled={submitted || Object.keys(answers).length === 0}>
          صحّح الإجابات
        </Button>
      </CardContent>
    </Card>
  );
}

export default ExperimentQuiz;
