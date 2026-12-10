"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Flag, ListChecks, TriangleAlert, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn, formatClock, uid } from "@/lib/utils";
import { calculateScore } from "@/lib/learning/scoring";
import { normalizeArabic } from "@/lib/experiments/scoring";
import { useAttemptStore } from "@/lib/session/attempt-store";
import type { Exam, Question } from "@/lib/content/types";

interface QuizRunnerProps {
  exam: Exam;
  questions: Question[];
  studentId?: string;
}

type AnswerValue = string | number | string[] | null;

function isTextType(type: Question["type"]) {
  return type === "fill_blank" || type === "short_answer" || type === "calculation";
}

function orderedItems(question: Question): string[] {
  return Array.isArray(question.correctAnswer) ? question.correctAnswer : [];
}

export function QuizRunner({ exam, questions, studentId = "demo-student-1" }: QuizRunnerProps) {
  const router = useRouter();
  const saveAttempt = useAttemptStore((state) => state.save);
  const [answers, setAnswers] = React.useState<Record<string, AnswerValue>>({});
  const [checked, setChecked] = React.useState<Record<string, boolean>>({});
  const [current, setCurrent] = React.useState(0);
  const [secondsLeft, setSecondsLeft] = React.useState(Math.max(0, exam.durationMinutes * 60));
  const [startedAt] = React.useState(() => new Date().toISOString());
  const [submitting, setSubmitting] = React.useState(false);

  const answeredCount = questions.filter((question) => {
    const value = answers[question.id];
    if (Array.isArray(value)) return value.length > 0;
    return value !== null && value !== undefined && String(value).trim() !== "";
  }).length;

  const submit = React.useCallback(() => {
    if (submitting) return;
    setSubmitting(true);
    const payload = questions.map((question) => ({
      questionId: question.id,
      value: answers[question.id] ?? null,
      timeSpentSeconds: 0,
    }));
    const result = calculateScore(payload, questions, exam.passingPercent);
    const id = uid("attempt");
    saveAttempt({
      id,
      examId: exam.id,
      examTitle: exam.title,
      studentId,
      startedAt,
      submittedAt: new Date().toISOString(),
      answers: result.perQuestion.map((row) => ({
        questionId: row.questionId,
        value: answers[row.questionId] ?? null,
        isCorrect: row.correct,
        pointsAwarded: row.pointsAwarded,
        timeSpentSeconds: 0,
      })),
      score: result.score,
      maxScore: result.maxScore,
      percent: result.percent,
    });
    router.push(`/student/results?attempt=${encodeURIComponent(id)}`);
  }, [answers, exam, questions, router, saveAttempt, startedAt, studentId, submitting]);

  React.useEffect(() => {
    if (exam.durationMinutes <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          submit();
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [exam.durationMinutes, submit]);

  if (questions.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">لا توجد أسئلة في هذا الاختبار بعد.</CardContent>
      </Card>
    );
  }

  const question = questions[Math.min(current, questions.length - 1)];
  const progress = (answeredCount / questions.length) * 100;
  const value = answers[question.id] ?? null;
  const isChecked = Boolean(checked[question.id]);
  const choices = question.choices;
  const items = orderedItems(question);
  const chosenOrder = Array.isArray(value) ? value : [];

  const isCorrectNow = (() => {
    if (value === null) return false;
    if (question.type === "mcq" || question.type === "true_false") {
      if (typeof question.correctAnswer === "number") return value === question.correctAnswer;
      return normalizeArabic(String(value)) === normalizeArabic(String(question.correctAnswer));
    }
    if (Array.isArray(question.correctAnswer)) {
      const expected = question.correctAnswer as string[];
      return chosenOrder.length === expected.length && chosenOrder.every((item, index) => item === expected[index]);
    }
    return normalizeArabic(String(value)) === normalizeArabic(String(question.correctAnswer));
  })();

  return (
    <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 border-b">
          <CardTitle className="text-sm">
            سؤال {current + 1} من {questions.length}
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <Badge variant={secondsLeft < 60 ? "destructive" : "outline"} className="num gap-1">
              <Clock3 className="size-3" />
              {formatClock(secondsLeft)}
            </Badge>
            <Badge variant="secondary" className="num">
              {question.points} نقطة
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <Progress value={progress} />
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="num text-[10px]">
              ص {question.pageRef ?? "—"}
            </Badge>
            {question.skill ? <Badge variant="secondary" className="text-[10px]">{question.skill}</Badge> : null}
            <Badge variant="outline" className="text-[10px]">{question.difficulty}</Badge>
            {question.needsTeacherReview ? (
              <Badge variant="warning" className="gap-1 text-[10px]">
                <TriangleAlert className="size-3" />
                يحتاج مراجعة المعلم
              </Badge>
            ) : null}
          </div>
          <p className="text-base font-bold leading-relaxed">{question.prompt}</p>

          {question.type === "mcq" || question.type === "true_false" ? (
            <div className="grid gap-2">
              {choices.map((choice, index) => {
                const selected = value === index;
                const showCorrect = isChecked && question.correctAnswer === index;
                return (
                  <button
                    key={index}
                    type="button"
                    disabled={isChecked}
                    onClick={() => {
                      setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: index }));
                      setChecked((currentChecked) => ({ ...currentChecked, [question.id]: true }));
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-start text-sm transition-colors",
                      !isChecked && (selected ? "border-primary bg-primary/5" : "hover:border-primary/40"),
                      showCorrect && "border-success/60 bg-success/10",
                      selected && isChecked && !showCorrect && "border-destructive/60 bg-destructive/10",
                    )}
                    aria-pressed={selected}
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                        selected ? "bg-primary text-primary-foreground" : "bg-muted",
                      )}
                    >
                      {index + 1}
                    </span>
                    <span className="flex-1">{choice}</span>
                    {showCorrect ? <CheckCircle2 className="size-4 text-success" /> : null}
                    {selected && isChecked && !showCorrect ? <XCircle className="size-4 text-destructive" /> : null}
                  </button>
                );
              })}
            </div>
          ) : question.type === "ordering" && items.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[11px] text-muted-foreground">اضغط العناصر بالترتيب الصحيح، ثم تحقق.</p>
              <div className="flex flex-wrap gap-1.5">
                {items.map((item) => {
                  const position = chosenOrder.indexOf(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={isChecked}
                      onClick={() =>
                        setAnswers((currentAnswers) => ({
                          ...currentAnswers,
                          [question.id]: position >= 0 ? chosenOrder.filter((row) => row !== item) : [...chosenOrder, item],
                        }))
                      }
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-xs",
                        position >= 0 ? "border-primary bg-primary/10 font-semibold" : "hover:border-primary/40",
                      )}
                    >
                      {position >= 0 ? `${position + 1}. ` : ""}
                      {item}
                    </button>
                  );
                })}
              </div>
              <Button size="sm" variant="outline" onClick={() => setChecked((currentChecked) => ({ ...currentChecked, [question.id]: true }))} disabled={chosenOrder.length === 0 || isChecked}>
                تحقق من الترتيب
              </Button>
            </div>
          ) : isTextType(question.type) || choices.length === 0 ? (
            <div className="flex gap-2">
              <Input
                value={typeof value === "string" ? value : ""}
                onChange={(event) => setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: event.target.value }))}
                onKeyDown={(event) => {
                  if (event.key === "Enter") setChecked((currentChecked) => ({ ...currentChecked, [question.id]: true }));
                }}
                placeholder={question.type === "calculation" ? "اكتب الناتج مع الوحدة" : "اكتب إجابتك"}
                disabled={isChecked}
              />
              <Button size="sm" variant="outline" onClick={() => setChecked((currentChecked) => ({ ...currentChecked, [question.id]: true }))} disabled={isChecked || String(value ?? "").trim() === ""}>
                تحقق
              </Button>
            </div>
          ) : null}

          {isChecked ? (
            <div
              className={cn(
                "rounded-xl border p-3 text-[12px] leading-relaxed",
                isCorrectNow ? "border-success/50 bg-success/5" : "border-destructive/40 bg-destructive/5",
              )}
            >
              <p className="flex items-center gap-1.5 font-semibold">
                {isCorrectNow ? <CheckCircle2 className="size-4 text-success" /> : <XCircle className="size-4 text-destructive" />}
                {isCorrectNow ? "إجابة صحيحة" : "تحتاج مراجعة"}
                <span className="num text-[10px] font-normal text-muted-foreground">ص {question.pageRef ?? "—"}</span>
              </p>
              <p className="mt-1 text-muted-foreground">
                {isCorrectNow ? question.feedbackCorrect || question.explanation : question.feedbackWrong || "راجع الصفحة المطبوعة ثم أعد المحاولة."}
              </p>
              {question.explanation ? <p className="mt-1 text-muted-foreground">{question.explanation}</p> : null}
              {Array.isArray(question.correctAnswer) ? (
                <p className="mt-1 text-muted-foreground">الترتيب: {question.correctAnswer.join(" ← ")}</p>
              ) : question.type !== "mcq" && question.type !== "true_false" && question.correctAnswer !== "" ? (
                <p className="mt-1 text-muted-foreground">الإجابة: {String(question.correctAnswer)}</p>
              ) : null}
              <p className="mt-1 text-[10px] text-muted-foreground">الكتاب المطبوع لا يتضمن مفتاح إجابة؛ هذا شرح مشتق من الصفحة المذكورة.</p>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setCurrent((index) => Math.max(0, index - 1))} disabled={current === 0}>
              <ArrowRight className="size-4" />
              السابق
            </Button>
            <div className="flex gap-2">
              {current < questions.length - 1 ? (
                <Button size="sm" onClick={() => setCurrent((index) => Math.min(questions.length - 1, index + 1))}>
                  التالي
                  <ArrowLeft className="size-4" />
                </Button>
              ) : null}
              <Button size="sm" variant={current === questions.length - 1 ? "default" : "secondary"} onClick={submit} disabled={submitting}>
                <Flag className="size-4" />
                إنهاء الاختبار
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <ListChecks className="size-4 text-primary" />
              خريطة الأسئلة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((item, index) => {
                const itemValue = answers[item.id];
                const answered = Array.isArray(itemValue) ? itemValue.length > 0 : itemValue !== undefined && itemValue !== null && String(itemValue).trim() !== "";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrent(index)}
                    className={cn(
                      "num grid h-9 place-items-center rounded-md border text-xs font-bold",
                      index === current && "border-primary bg-primary text-primary-foreground",
                      index !== current && answered && "border-success/50 bg-success/10 text-success",
                      index !== current && !answered && "text-muted-foreground",
                    )}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              أجبت على {answeredCount} من {questions.length}.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">تعليمات</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-[11px] text-muted-foreground">
            <p>المدة: {exam.durationMinutes} دقيقة · النجاح: {exam.passingPercent}%.</p>
            <p>{exam.description}</p>
            <p>تصحيح فوري بعد كل سؤال، مع رقم الصفحة المطبوعة.</p>
            <p>النتيجة تُحفظ محليًا حتى ربط Supabase.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default QuizRunner;
