import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

import { FlashcardDeck, type Flashcard } from "@/components/flashcards/FlashcardDeck";
import { ContentPending } from "@/components/shared/ContentPending";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SAMPLE_LESSON, SAMPLE_QUESTION } from "@/lib/content";
import { findLessonIn, loadContent } from "@/lib/content/load";

export const dynamicParams = false;

export function generateStaticParams() {
  const content = loadContent();
  return content.lessons.map((lesson) => ({ lessonId: lesson.id }));
}

export const metadata: Metadata = {
  title: "بطاقات المراجعة",
};

export default async function FlashcardsPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const id = decodeURIComponent(lessonId);
  const content = loadContent();
  const lesson = findLessonIn(content, id);
  const isSample = id === SAMPLE_LESSON.id;
  const questions = isSample
    ? [SAMPLE_QUESTION]
    : content.questions.filter((question) => question.lessonId === id);

  const printedCards: Flashcard[] = lesson
    ? lesson.flashcards.map((card) => ({
        id: card.id,
        front: card.front,
        back: card.back,
        hint: card.pageRef ? `ص ${card.pageRef}` : undefined,
      }))
    : [];

  const questionCards: Flashcard[] = questions.map((question) => ({
    id: question.id,
    front: question.prompt,
    back: Array.isArray(question.correctAnswer)
      ? question.correctAnswer.join(" ← ")
      : typeof question.correctAnswer === "number"
        ? (question.choices[question.correctAnswer] ?? String(question.correctAnswer))
        : String(question.correctAnswer),
    hint: question.pageRef ? `ص ${question.pageRef}` : question.explanation || undefined,
  }));

  const cards: Flashcard[] = printedCards.length > 0 ? printedCards : questionCards;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={lesson ? `/student/lesson/${lesson.id}` : "/student"}>
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        {isSample ? <SampleBadge /> : null}
      </div>

      <div>
        <h1 className="flex items-center gap-2 text-xl font-extrabold">
          <BookOpen className="size-5 text-primary" />
          بطاقات المراجعة
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {lesson ? lesson.title : isSample ? "درس تجريبي" : "درس غير موجود"}
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">البطاقات ({cards.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {cards.length > 0 ? (
            <FlashcardDeck cards={cards} />
          ) : (
            <ContentPending
              title="لا توجد بطاقات"
              description="البطاقات تُبنى من أسئلة الدرس في content/questions.json. لا تُكتب أسئلة من عندنا."
              expected={[
                { path: "questions[].lessonId", shape: "ربط السؤال بالدرس" },
                { path: "prompt / choices / correctAnswer", shape: "وجه البطاقة وظهرها" },
                { path: "explanation", shape: "تلميح اختياري" },
              ]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
