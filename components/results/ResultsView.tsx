"use client";

import * as React from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft, Award, CheckCircle2, RotateCcw, Target, TrendingDown, XCircle } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { SAMPLE_ATTEMPT_ID, SAMPLE_EXAM, SAMPLE_QUESTION } from "@/lib/content";
import type { Question } from "@/lib/content/types";
import { calculateScore } from "@/lib/learning/scoring";
import { extractWeakPoints, recommendReview } from "@/lib/learning/progress";
import type { ReviewableLesson } from "@/lib/learning/types";
import { useAttemptsHydrated, useAttemptStore, type StoredAttempt } from "@/lib/session/attempt-store";
import { cn } from "@/lib/utils";

const sampleAttempt: StoredAttempt = {
  id: SAMPLE_ATTEMPT_ID,
  examId: SAMPLE_EXAM.id,
  examTitle: SAMPLE_EXAM.title,
  studentId: "sample-profile",
  startedAt: new Date(0).toISOString(),
  submittedAt: new Date(0).toISOString(),
  answers: [
    {
      questionId: SAMPLE_QUESTION.id,
      value: 2,
      isCorrect: false,
      pointsAwarded: 0,
      timeSpentSeconds: 0,
    },
  ],
  score: 0,
  maxScore: 1,
  percent: 0,
};

interface ResultsViewProps {
  attemptId: string;
  questions: Question[];
  lessons: ReviewableLesson[];
  fallbackTitle: string;
  passingPercent: number;
}

function ScoreRing({ percent, passed }: { percent: number; passed: boolean }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, percent)) / 100);
  return (
    <div className="relative grid size-36 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={passed ? "hsl(var(--success))" : "hsl(var(--warning))"}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="text-center">
        <p className="num text-3xl font-extrabold">{Math.round(percent)}%</p>
        <p className={cn("text-[11px] font-semibold", passed ? "text-success" : "text-warning")}>{passed ? "ناجح" : "يحتاج مراجعة"}</p>
      </div>
    </div>
  );
}

export function ResultsView({ attemptId, questions, lessons, fallbackTitle, passingPercent }: ResultsViewProps) {
  const hydrated = useAttemptsHydrated();
  const stored = useAttemptStore((state) => state.attempts[attemptId]);
  const isSample = attemptId === SAMPLE_ATTEMPT_ID;
  const attempt = stored ?? (isSample ? sampleAttempt : null);

  const result = React.useMemo(() => {
    if (!attempt) return null;
    return calculateScore(
      attempt.answers.map((answer) => ({ questionId: answer.questionId, value: answer.value })),
      questions,
      passingPercent,
    );
  }, [attempt, questions, passingPercent]);

  const weakPoints = React.useMemo(() => {
    if (!attempt) return [];
    return extractWeakPoints(
      attempt.answers.map((answer) => ({ questionId: answer.questionId, value: answer.value })),
      questions,
    );
  }, [attempt, questions]);

  const recommendations = React.useMemo(() => recommendReview(weakPoints, lessons, 3), [weakPoints, lessons]);

  if (!hydrated) {
    return (
      <div className="grid gap-3 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  if (!attempt || !result) {
    return (
      <EmptyState
        title="النتيجة غير موجودة"
        description="النتائج تُحفظ محليًا على هذا الجهاز حتى ربط Supabase. ابدأ اختبارًا جديدًا لعرض النتيجة."
        action={
          <Button asChild>
            <Link href="/student">
              العودة إلى لوحة الطالب
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
        }
      />
    );
  }

  const difficultyData = (["easy", "medium", "hard"] as const).map((key) => ({
    name: key === "easy" ? "سهل" : key === "medium" ? "متوسط" : "صعب",
    صحيح: result.byDifficulty[key].correct,
    خطأ: result.byDifficulty[key].total - result.byDifficulty[key].correct,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs text-muted-foreground">{attempt.examTitle || fallbackTitle}</p>
          <h1 className="text-xl font-extrabold">نتيجة الاختبار</h1>
        </div>
        {isSample ? <SampleBadge /> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-5">
            <ScoreRing percent={result.percent} passed={result.passed} />
            <p className="num text-xs text-muted-foreground">
              {result.score} / {result.maxScore} نقطة
            </p>
            <div className="flex gap-1.5">
              <Badge variant="success" className="num gap-1">
                <CheckCircle2 className="size-3" />
                {result.correctCount}
              </Badge>
              <Badge variant="destructive" className="num gap-1">
                <XCircle className="size-3" />
                {result.incorrectCount}
              </Badge>
              <Badge variant="secondary" className="num">
                بلا إجابة {result.unansweredCount}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Target className="size-4 text-primary" />
              الأداء حسب الصعوبة
            </CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={difficultyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                    direction: "rtl",
                  }}
                />
                <Bar dataKey="صحيح" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="خطأ" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]}>
                  {difficultyData.map((_, index) => (
                    <Cell key={index} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingDown className="size-4 text-warning" />
              نقاط الضعف
            </CardTitle>
            <CardDescription>مهارات تحت 60% في هذه المحاولة.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {weakPoints.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد نقاط ضعف في هذه المحاولة.</p>
            ) : (
              weakPoints.map((point) => (
                <div key={`${point.lessonId}-${point.tag}`} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{point.tag}</span>
                    <span className="num text-muted-foreground">{Math.round(point.accuracy * 100)}%</span>
                  </div>
                  <Progress value={point.accuracy * 100} indicatorClassName="bg-warning" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Award className="size-4 text-primary" />
              مراجعة مقترحة
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recommendations.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد توصيات بعد.</p>
            ) : (
              recommendations.map((recommendation) => (
                <Link
                  key={recommendation.lessonId}
                  href={`/student/lesson/${recommendation.lessonId}`}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm hover:border-primary/40"
                >
                  <span className="truncate">{recommendation.lessonTitle || recommendation.lessonId}</span>
                  <Badge variant="outline" className="num">
                    {Math.round(recommendation.accuracy * 100)}%
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">أسئلة تحتاج مراجعة بصفحاتها</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(() => {
            const missed = result.perQuestion.filter((row) => !row.correct);
            const byId = new Map(questions.map((question) => [question.id, question]));
            const answerById = new Map(attempt.answers.map((answer) => [answer.questionId, answer.value]));
            if (missed.length === 0) {
              return <p className="text-xs text-muted-foreground">لا توجد أخطاء في هذه المحاولة.</p>;
            }
            return missed.map((row) => {
              const question = byId.get(row.questionId);
              const value = answerById.get(row.questionId);
              const given = Array.isArray(value) ? value.join(" ← ") : value === null || value === undefined ? "بلا إجابة" : String(value);
              return (
                <div key={row.questionId} className="rounded-lg border p-3 text-[12px]">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="num rounded bg-muted px-1.5 py-0.5 text-[10px]">ص {question?.pageRef ?? "—"}</span>
                    {question?.prompt ?? row.questionId}
                  </p>
                  <p className="mt-1 text-muted-foreground">إجابتك: {given}</p>
                  {question ? (
                    <p className="mt-0.5 text-muted-foreground">
                      الصواب:{" "}
                      {Array.isArray(question.correctAnswer)
                        ? question.correctAnswer.join(" ← ")
                        : typeof question.correctAnswer === "number"
                          ? (question.choices[question.correctAnswer] ?? String(question.correctAnswer))
                          : question.correctAnswer}
                    </p>
                  ) : null}
                </div>
              );
            });
          })()}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href={`/student/quiz/${attempt.examId}`}>
            <RotateCcw className="size-4" />
            إعادة الاختبار
          </Link>
        </Button>
        <Button asChild>
          <Link href="/student/review">
            خطة المراجعة
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/student">لوحة الطالب</Link>
        </Button>
      </div>
    </div>
  );
}

export default ResultsView;
