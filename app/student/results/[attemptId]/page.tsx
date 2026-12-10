import type { Metadata } from "next";
import { ResultsView } from "@/components/results/ResultsView";
import { SAMPLE_ATTEMPT_ID, SAMPLE_EXAM, SAMPLE_QUESTION } from "@/lib/content";
import { loadContent } from "@/lib/content/load";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "النتيجة",
};

export default async function ResultsPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const id = decodeURIComponent(attemptId);
  const content = loadContent();
  const lessons = content.lessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    unitId: lesson.unitId,
    tags: [],
  }));

  return (
    <ResultsView
      attemptId={id}
      questions={id === SAMPLE_ATTEMPT_ID ? [SAMPLE_QUESTION] : content.questions}
      lessons={lessons}
      fallbackTitle={SAMPLE_EXAM.title}
      passingPercent={SAMPLE_EXAM.passingPercent}
    />
  );
}
