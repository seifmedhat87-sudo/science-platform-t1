import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpenCheck, ClipboardList, FlaskConical, Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { findUnitIn, loadContent, sectionsForLesson, examsForLesson } from "@/lib/content/load";

export const dynamicParams = false;

export function generateStaticParams() {
  const content = loadContent();
  return content.units.map((unit) => ({ unitId: unit.id }));
}

export const metadata: Metadata = { title: "الوحدة" };

export default async function UnitPage({ params }: { params: Promise<{ unitId: string }> }) {
  const { unitId } = await params;
  const content = loadContent();
  const unit = findUnitIn(content, decodeURIComponent(unitId));

  if (!unit) {
    return (
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student">
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        <EmptyState icon={<Layers className="size-5" />} title="الوحدة غير موجودة" description="الوحدات تُقرأ من content/units.json." />
      </div>
    );
  }

  const lessons = content.lessons.filter((lesson) => lesson.unitId === unit.id);

  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="sm">
        <Link href="/student">
          <ArrowRight className="size-4" />
          رجوع
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-extrabold">{unit.title}</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{unit.description}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge variant="secondary" className="num">{lessons.length} دروس</Badge>
          <Badge variant="secondary" className="num">{content.counts.sections} أقسام</Badge>
          <Badge variant="secondary" className="num">{content.counts.questions} سؤالًا</Badge>
          <Badge variant="secondary" className="num">{content.counts.timelines} لوحة</Badge>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {lessons.map((lesson) => {
          const sections = sectionsForLesson(content, lesson.id);
          const exams = examsForLesson(content, lesson.id);
          return (
            <Card key={lesson.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  <span className="num me-1 text-muted-foreground">{lesson.order}.</span>
                  {lesson.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-[11px] text-muted-foreground">
                <p className="flex flex-wrap gap-2">
                  <span className="num">ص {lesson.pageRange?.from ?? "—"}–{lesson.pageRange?.to ?? "—"}</span>
                  <span className="num">{sections.length} أقسام</span>
                  <span className="num">{lesson.experimentIds.length} تجارب</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/student/lesson/${lesson.id}`}>
                      <BookOpenCheck className="size-3.5" />
                      الدرس
                    </Link>
                  </Button>
                  {lesson.experimentIds.length > 0 ? (
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/student/experiments/${lesson.experimentIds[0]}`}>
                        <FlaskConical className="size-3.5" />
                        تجربة
                      </Link>
                    </Button>
                  ) : null}
                  {exams[0] ? (
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/student/quiz/${exams[0].id}`}>
                        <ClipboardList className="size-3.5" />
                        اختبار
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Button asChild>
        <Link href={`/student/lesson/${lessons[0]?.id ?? ""}`}>
          ابدأ من الدرس الأول
          <ArrowLeft className="size-4" />
        </Link>
      </Button>
    </div>
  );
}
