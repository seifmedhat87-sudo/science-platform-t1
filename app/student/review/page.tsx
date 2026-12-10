import Link from "next/link";
import { ArrowLeft, BookOpenCheck, Brain, ListChecks, Sparkles, Target } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SAMPLE_LESSON, SAMPLE_QUESTION } from "@/lib/content";
import { extractWeakPoints, recommendReview } from "@/lib/learning/progress";

export const dynamic = "force-dynamic";

export default function ReviewPage() {
  const sampleAnswers = [{ questionId: SAMPLE_QUESTION.id, value: 2 }];
  const sampleWeak = extractWeakPoints(sampleAnswers, [SAMPLE_QUESTION]);
  const sampleRecommendations = recommendReview(sampleWeak, [
    { id: SAMPLE_LESSON.id, title: SAMPLE_LESSON.title, unitId: SAMPLE_LESSON.unitId, tags: ["SAMPLE_NOT_CONTENT"] },
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold sm:text-2xl">المراجعة</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          نقاط الضعف تُستخرج من إجاباتك، ثم تُحوَّل إلى قائمة مراجعة مرتبة بالأولوية.
        </p>
      </div>

      <EmptyState
        icon={<BookOpenCheck className="size-5" />}
        title="لا توجد بيانات مراجعة بعد"
        description="تحتاج أول اختبار لتظهر نقاط الضعف الحقيقية. حتى ذلك الحين، هذا مثال توضيحي بعلامة SAMPLE_NOT_CONTENT يشرح شكل الخطة."
        action={
          <Button asChild size="sm" variant="outline">
            <Link href="/student/quiz/sample-exam">
              ابدأ اختبارًا تجريبيًا
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="size-4 text-warning" />
                نقاط الضعف
              </CardTitle>
              <CardDescription>مثال توضيحي من سؤال العينة.</CardDescription>
            </div>
            <SampleBadge />
          </CardHeader>
          <CardContent className="space-y-3">
            {sampleWeak.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد نقاط ضعف في المثال.</p>
            ) : (
              sampleWeak.map((point) => (
                <div key={`${point.lessonId}-${point.tag}`} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{point.tag}</span>
                    <span className="num text-muted-foreground">{Math.round(point.accuracy * 100)}%</span>
                  </div>
                  <Progress value={point.accuracy * 100} indicatorClassName="bg-warning" />
                  <p className="num text-[10px] text-muted-foreground">
                    {point.correct}/{point.total} · أولوية {point.priority}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-primary" />
              خطة المراجعة
            </CardTitle>
            <CardDescription>مرتبة حسب الأولوية.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {sampleRecommendations.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توصيات في المثال.</p>
            ) : (
              sampleRecommendations.map((recommendation, index) => (
                <div key={recommendation.lessonId} className="flex items-center gap-2 rounded-lg border p-2.5">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{recommendation.lessonTitle}</p>
                    <p className="num text-[10px] text-muted-foreground">
                      دقة {Math.round(recommendation.accuracy * 100)}% · محاولات {recommendation.attempts}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {recommendation.reason === "low_accuracy" ? "دقة منخفضة" : "غير مُتقن"}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Brain className="size-4 text-primary" />
            كيف تُحسب؟
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
              <ListChecks className="size-3.5" />
              extractWeakPoints
            </p>
            تجميع الإجابات حسب الوسم، وإظهار ما دقته أقل من 60%.
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
              <Target className="size-3.5" />
              recommendReview
            </p>
            ترتيب الدروس حسب (1 − الدقة) × عدد المحاولات.
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
              <Sparkles className="size-3.5" />
              awardBadges
            </p>
            منح الشارات حسب المعايير في جدول badges.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
