import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpenCheck, FlaskConical, ImageIcon, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadContent } from "@/lib/content/load";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "قائمة المراجعة" };

const DERIVED = "يحتاج مراجعة المعلم";

export default async function TeacherReviewPage() {
  const content = loadContent();
  const lessonReviews = content.lessons.flatMap((lesson) =>
    lesson.teacherReview.map((item) => ({ ...item, lessonTitle: lesson.title })),
  );
  const figures = content.figures.filter((figure) => figure.needsTeacherReview);
  const derivedExperiments = content.experiments.filter(
    (experiment) => experiment.expectedObservation.includes(DERIVED) || experiment.conclusion.includes(DERIVED),
  );
  const derivedQuestions = content.questions.filter((question) => question.needsTeacherReview);
  const total = lessonReviews.length + figures.length + content.reviewCards.length + derivedExperiments.length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-extrabold">
          <TriangleAlert className="size-5 text-warning" />
          قائمة مراجعة المعلم
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          كل ما لم يُطبع صريحًا في الكتاب، أو ورد ناقصًا أو غير متطابق، مجموع هنا ليقرره المعلم قبل النشر. لا يُنسب أي
          حل إلى «مفتاح الكتاب» لأن الكتاب لا يطبع مفاتيح.
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge variant="warning" className="num">{lessonReviews.length} ملاحظة نصية</Badge>
          <Badge variant="warning" className="num">{figures.length} شكلًا</Badge>
          <Badge variant="warning" className="num">{content.reviewCards.length} بطاقة نشاط</Badge>
          <Badge variant="warning" className="num">{derivedExperiments.length} استنتاجًا مشتقًا</Badge>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <BookOpenCheck className="size-4 text-primary" />
            ملاحظات على النص المطبوع ({lessonReviews.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {lessonReviews.length === 0 ? (
            <p className="text-xs text-muted-foreground">لا توجد ملاحظات.</p>
          ) : (
            lessonReviews.map((item) => (
              <div key={item.id} className="rounded-lg border p-3 text-[12px]">
                <p className="font-semibold">
                  {item.lessonTitle}
                  {item.pageRef ? <span className="num ms-1 text-[10px] font-normal text-muted-foreground">ص {item.pageRef}</span> : null}
                </p>
                <p className="mt-1 leading-relaxed text-muted-foreground">{item.text}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <ImageIcon className="size-4 text-primary" />
            أشكال تحتاج مراجعة ({figures.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {figures.length === 0 ? (
            <p className="text-xs text-muted-foreground">لا توجد أشكال معلّمة.</p>
          ) : (
            figures.map((figure) => (
              <div key={figure.figureId} className="rounded-lg border p-2 text-[12px]">
                <p className="font-semibold">
                  {figure.bookLabel}
                  {figure.page ? <span className="num ms-1 text-[10px] font-normal text-muted-foreground">ص {figure.page}</span> : null}
                </p>
                <p className="mt-0.5 font-semibold text-foreground">{figure.reviewReason ?? "يحتاج مراجعة"}</p>
                <p className="mt-0.5 text-muted-foreground">{figure.caption || figure.description}</p>
                {figure.note ? <p className="mt-0.5 text-[11px] text-muted-foreground">{figure.note}</p> : null}
                {figure.svg ? <img src={figure.svg} alt={figure.bookLabel} className="mt-2 max-h-32 w-auto" /> : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FlaskConical className="size-4 text-primary" />
            أنشطة وبطاقات مطبوعة ({content.reviewCards.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {content.reviewCards.map((card) => (
            <div key={`${card.lessonId}-${card.sectionId}`} className="rounded-lg border p-3 text-[12px]">
              <p className="font-semibold">
                {card.title}
                <span className="num ms-1 text-[10px] font-normal text-muted-foreground">
                  {card.lessonId} · {card.sectionId} · ص {card.pageRef ?? "—"}
                </span>
              </p>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-muted-foreground">{card.body}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">استنتاجات مشتقة ({derivedExperiments.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {derivedExperiments.map((experiment) => (
            <div key={experiment.id} className="rounded-lg border p-3 text-[12px]">
              <p className="font-semibold">
                {experiment.title}
                <span className="num ms-1 text-[10px] font-normal text-muted-foreground">ص {experiment.pageRef ?? "—"}</span>
              </p>
              <p className="mt-1 leading-relaxed text-muted-foreground">{experiment.conclusion}</p>
              <Button asChild size="sm" variant="ghost" className="mt-1">
                <Link href={`/student/experiments/${experiment.id}`}>
                  افتح التجربة
                  <ArrowLeft className="size-3.5" />
                </Link>
              </Button>
            </div>
          ))}
          {derivedQuestions.length > 0 ? (
            <p className="text-[11px] text-muted-foreground">
              و{derivedQuestions.length} سؤالًا في البنك تحمل إجابتها وسم «{DERIVED}» وتظهر به داخل الاختبارات.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <p className="num text-[11px] text-muted-foreground">
        الإجمالي: {total} عنصرًا · المصدر content/lessons/*.json وpublic/figures/figures.json وcontent/_review/experiment-cards.json
      </p>
    </div>
  );
}
