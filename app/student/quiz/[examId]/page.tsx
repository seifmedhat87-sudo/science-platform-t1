import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Clock3 } from "lucide-react";

import { QuizRunner } from "@/components/quiz/QuizRunner";
import { ContentPending } from "@/components/shared/ContentPending";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SAMPLE_EXAM, SAMPLE_EXAM_ID, SAMPLE_QUESTION } from "@/lib/content";
import { findExamIn, loadContent, questionsForExam } from "@/lib/content/load";

export const dynamicParams = false;

export function generateStaticParams() {
  const content = loadContent();
  return [...content.exams.map((exam) => ({ examId: exam.id })), { examId: SAMPLE_EXAM_ID }];
}

export const metadata: Metadata = {
  title: "اختبار",
};

export default async function QuizPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  const id = decodeURIComponent(examId);
  const content = loadContent();
  const isSample = id === SAMPLE_EXAM_ID;
  const exam = isSample ? SAMPLE_EXAM : findExamIn(content, id);
  const questions = isSample ? [SAMPLE_QUESTION] : exam ? questionsForExam(content, exam) : [];

  if (!exam) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student">
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        <ContentPending
          title="الاختبار غير موجود"
          description={`لا يوجد اختبار بالمعرّف "${id}". تُقرأ من content/exams.json.`}
          expected={[
            { path: "id / title", shape: "معرّف الاختبار وعنوانه" },
            { path: "questionIds[]", shape: "ترتيب الأسئلة" },
            { path: "durationMinutes / passingPercent", shape: "المدة وحد النجاح" },
            { path: "revealAnswers", shape: "إظهار الإجابات بعد التسليم" },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student">
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        <div className="flex items-center gap-1.5">
          {isSample ? <SampleBadge /> : null}
          <Badge variant="outline" className="num gap-1">
            <Clock3 className="size-3" />
            {exam.durationMinutes} د
          </Badge>
        </div>
      </div>

      <div>
        <h1 className="flex items-center gap-2 text-xl font-extrabold">
          <ClipboardList className="size-5 text-primary" />
          {exam.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {questions.length} سؤال · النجاح {exam.passingPercent}% · النوع {exam.kind}
        </p>
      </div>

      <QuizRunner exam={exam} questions={questions} />
    </div>
  );
}
