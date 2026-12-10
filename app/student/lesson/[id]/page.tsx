import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, Film, GraduationCap, TriangleAlert } from "lucide-react";

import { LessonTabs } from "@/components/lesson/LessonTabs";
import { ContentPending } from "@/components/shared/ContentPending";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  examsForLesson,
  findLessonIn,
  findUnitIn,
  loadContent,
  questionsForLesson,
  sectionsForLesson,
} from "@/lib/content/load";

export const dynamicParams = false;

export function generateStaticParams() {
  const content = loadContent();
  return content.lessons.map((lesson) => ({ id: lesson.id }));
}

export const metadata: Metadata = {
  title: "الدرس",
};

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = loadContent();
  const lesson = findLessonIn(content, decodeURIComponent(id));

  if (!lesson) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student">
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        <ContentPending
          title="الدرس غير موجود"
          description={`لا يوجد درس بالمعرّف "${id}". الدروس تُقرأ من content/lessons/*.json.`}
          expected={[{ path: "content/lessons/lesson-XX.json", shape: "lessonId, title, sections[], pageRange" }]}
        />
      </div>
    );
  }

  const sections = sectionsForLesson(content, lesson.id);
  const experiments = content.experiments.filter((experiment) => lesson.experimentIds.includes(experiment.id));
  const questions = questionsForLesson(content, lesson.id);
  const exams = examsForLesson(content, lesson.id);
  const unit = findUnitIn(content, lesson.unitId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={unit ? `/student/unit/${unit.id}` : "/student"}>
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-1.5">
          {lesson.pageRange ? (
            <Badge variant="outline" className="num">
              ص {lesson.pageRange.from ?? "—"}–{lesson.pageRange.to ?? "—"}
            </Badge>
          ) : null}
          <Badge variant="outline" className="num">
            <Clock3 className="size-3" />
            {lesson.estimatedMinutes} د
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader className="gap-2">
          <p className="text-xs text-muted-foreground">{unit?.title ?? "الوحدة"}</p>
          <CardTitle className="text-xl">{lesson.title}</CardTitle>
          {lesson.learningGoals.length > 0 ? (
            <ul className="mt-1 space-y-1 text-[12px] text-muted-foreground">
              {lesson.learningGoals.map((goal, index) => (
                <li key={index} className="flex gap-1.5">
                  <GraduationCap className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  {goal}
                </li>
              ))}
            </ul>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          {lesson.teacherReview.length > 0 ? (
            <div className="rounded-xl border border-warning/40 bg-warning/5 p-3 text-[12px]">
              <p className="flex items-center gap-1.5 font-semibold">
                <TriangleAlert className="size-3.5 text-warning" />
                نقاط مطبوعة تحتاج مراجعة المعلم ({lesson.teacherReview.length})
              </p>
              <ul className="mt-1 list-disc space-y-1 ps-5 text-muted-foreground">
                {lesson.teacherReview.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {lesson.keyTerms.length > 0 ? (
            <div>
              <p className="mb-1 text-xs font-semibold">مصطلحات الدرس</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {lesson.keyTerms.map((term) => (
                  <div key={term.term} className="rounded-lg border p-2 text-[12px]">
                    <p className="font-semibold">
                      {term.term}
                      {term.pageRef ? <span className="num ms-1 text-[10px] font-normal text-muted-foreground">ص {term.pageRef}</span> : null}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">{term.definition}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <LessonTabs
            lesson={lesson}
            sections={sections}
            experiments={experiments}
            questions={questions}
            exams={exams}
            figures={content.figures}
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href={`/student/flashcards/${lesson.id}`}>
            <BookOpen className="size-4" />
            بطاقات المراجعة ({lesson.flashcards.length})
          </Link>
        </Button>
        {sections.find((section) => section.videoId) ? (
          <Button asChild variant="outline">
            <Link href={`/student/whiteboard/${sections.find((section) => section.videoId)?.videoId}`}>
              <Film className="size-4" />
              لوحة الشرح
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
