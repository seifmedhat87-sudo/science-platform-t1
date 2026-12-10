import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FlaskConical, ListOrdered, Table2, Target, TriangleAlert } from "lucide-react";

import { ExperimentQuiz } from "@/components/experiments/ExperimentQuiz";
import { ExperimentSimulator } from "@/components/experiments/ExperimentSimulator";
import { ExperimentWhiteboard } from "@/components/experiments/ExperimentWhiteboard";
import { SafetyNotice } from "@/components/experiments/SafetyNotice";
import { ContentPending } from "@/components/shared/ContentPending";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SAMPLE_EXPERIMENT, SAMPLE_EXPERIMENT_ID } from "@/lib/content";
import { findExperimentIn, findTimelineIn, loadContent } from "@/lib/content/load";

export const dynamicParams = false;

export function generateStaticParams() {
  const content = loadContent();
  return [...content.experiments.map((experiment) => ({ experimentId: experiment.id })), { experimentId: SAMPLE_EXPERIMENT_ID }];
}

export const metadata: Metadata = {
  title: "تجربة",
};

export default async function ExperimentPage({ params }: { params: Promise<{ experimentId: string }> }) {
  const { experimentId } = await params;
  const id = decodeURIComponent(experimentId);
  const content = loadContent();
  const isSample = id === SAMPLE_EXPERIMENT_ID;
  const experiment = isSample ? SAMPLE_EXPERIMENT : findExperimentIn(content, id);

  if (!experiment) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student/experiments">
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        <ContentPending
          title="التجربة غير موجودة"
          description={`لا توجد تجربة بالمعرّف "${id}". تُقرأ من content/experiments.json.`}
          expected={[
            { path: "id / lessonId", shape: "معرّف التجربة والدرس" },
            { path: "goal", shape: "هدف التجربة من الكتاب" },
            { path: "safetyLevel / safetyNotes[]", shape: "تعليمات السلامة" },
            { path: "tools[] / steps[]", shape: "الأدوات والخطوات المرتبة" },
            { path: "expectedObservation / conclusion", shape: "المقارنة والاستنتاج" },
          ]}
        />
      </div>
    );
  }

  const timeline = experiment.videoId ? findTimelineIn(content, experiment.videoId) : null;
  const quizQuestions = content.questions.filter((question) => question.lessonId === experiment.lessonId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student/experiments">
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        <div className="flex items-center gap-1.5">
          {isSample ? <SampleBadge /> : null}
          <Badge variant="outline" className="num">
            <ListOrdered className="size-3" />
            {experiment.steps.length} خطوات
          </Badge>
        </div>
      </div>

      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <FlaskConical className="size-3.5" />
          تجربة
        </p>
        <h1 className="mt-1 text-xl font-extrabold sm:text-2xl">{experiment.title}</h1>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
          <Target className="mt-0.5 size-4 shrink-0" />
          {experiment.goal}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="num text-[10px]">ص {experiment.pageRef ?? "—"}</Badge>
          {experiment.label ? <Badge variant="secondary" className="text-[10px]">{experiment.label}</Badge> : null}
          {experiment.sourceType ? <Badge variant="outline" className="text-[10px]">{experiment.sourceType}</Badge> : null}
          {experiment.expectedObservation.includes("يحتاج مراجعة المعلم") || experiment.conclusion.includes("يحتاج مراجعة المعلم") ? (
            <Badge variant="warning" className="gap-1 text-[10px]">
              <TriangleAlert className="size-3" />
              استنتاج مشتق يحتاج مراجعة المعلم
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <ExperimentSimulator experiment={experiment} />
          <ExperimentQuiz questions={quizQuestions} title="تحقق من فهم التجربة" />
        </div>

        <div className="space-y-4">
          <SafetyNotice level={experiment.safetyLevel} notes={experiment.safetyNotes} stated={experiment.safetyLevelStated} />

          {experiment.printedReference ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Table2 className="size-4 text-primary" />
                  جدول مطبوع للاطلاع
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-[11px] text-muted-foreground">
                  {experiment.printedReference.heading}
                  <span className="num"> — {experiment.printedReference.page}</span>
                </p>
                <div className="overflow-x-auto"><table className="w-full text-[11px]">
                  <tbody>
                    {experiment.printedReference.rows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-b last:border-0">
                        {row.map((cell, cellIndex) => (
                          <td key={cellIndex} className="px-1 py-1 align-top text-muted-foreground">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              </CardContent>
            </Card>
          ) : null}

          {experiment.whatIfQuestions.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">أسئلة «ماذا لو» المطبوعة ({experiment.whatIfQuestions.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {experiment.whatIfQuestions.map((item, index) => (
                  <details key={index} className="rounded-lg border p-2 text-[12px]">
                    <summary className="cursor-pointer font-semibold">{item.question}</summary>
                    <p className="mt-1 text-muted-foreground">{item.answer}</p>
                    {item.explanation ? <p className="mt-1 text-[11px] text-muted-foreground">{item.explanation}</p> : null}
                  </details>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">شرح اللوحة</CardTitle>
            </CardHeader>
            <CardContent>
              <ExperimentWhiteboard experiment={experiment} timeline={timeline} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">ما يُقيَّم</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground">
              <p>ترتيب الخطوات 40% · اختيار الأدوات 25% · الملاحظة 35%.</p>
              <p>الاستنتاج لا يظهر قبل إرسال محاولة. يمكن إعادة المحاولة بلا حد.</p>
              <p className="num">المصدر: ص {experiment.source.page ?? "—"} · {experiment.source.verification}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
