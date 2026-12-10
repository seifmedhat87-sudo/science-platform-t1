import type { Metadata } from "next";
import { Suspense } from "react";

import { ResultsClient } from "@/components/results/ResultsClient";
import { SAMPLE_ATTEMPT_ID, SAMPLE_EXAM, SAMPLE_QUESTION } from "@/lib/content";
import { loadContent } from "@/lib/content/load";

export const metadata: Metadata = {
  title: "النتيجة",
};

export default function ResultsPage() {
  const content = loadContent();
  const lessons = content.lessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    unitId: lesson.unitId,
    tags: [],
  }));

  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">جارٍ تحميل النتيجة…</p>}>
      <ResultsClient
        questions={content.questions}
        lessons={lessons}
        fallbackTitle={SAMPLE_EXAM.title}
        passingPercent={SAMPLE_EXAM.passingPercent}
        sampleAttemptId={SAMPLE_ATTEMPT_ID}
        sampleQuestion={SAMPLE_QUESTION}
      />
    </Suspense>
  );
}
