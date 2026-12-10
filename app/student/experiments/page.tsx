import Link from "next/link";
import { ArrowLeft, FlaskConical, ShieldCheck } from "lucide-react";

import { ExperimentCard } from "@/components/experiments/ExperimentCard";
import { ContentPending } from "@/components/shared/ContentPending";
import { EmptyState } from "@/components/shared/EmptyState";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SAMPLE_EXPERIMENT, SAMPLE_EXPERIMENT_ID } from "@/lib/content";
import { loadContent } from "@/lib/content/load";

export const dynamic = "force-dynamic";

export default function ExperimentsPage() {
  const content = loadContent();
  const stated = content.experiments.filter((experiment) => experiment.safetyLevelStated);
  const bySafety = {
    low: stated.filter((experiment) => experiment.safetyLevel === "low").length,
    medium: stated.filter((experiment) => experiment.safetyLevel === "medium").length,
    high: stated.filter((experiment) => experiment.safetyLevel === "high").length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">التجارب</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            محاكي التجارب: اختيار الأدوات، ترتيب الخطوات، تسجيل الملاحظة، ثم كشف الاستنتاج بعد المحاولة.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="success">منخفض: {bySafety.low}</Badge>
          <Badge variant="warning">متوسط: {bySafety.medium}</Badge>
          <Badge variant="destructive">مرتفع: {bySafety.high}</Badge>
        </div>
      </div>

      {content.experiments.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="size-5" />}
          title="لا توجد تجارب بعد"
          description="كل تجربة تُقرأ من content/experiments.json مع أدواتها وخطواتها وملاحظتها المتوقعة واستنتاجها. لا تُخترع أي تجربة داخل الكود."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {content.experiments.map((experiment) => (
            <ExperimentCard key={experiment.id} experiment={experiment} />
          ))}
        </div>
      )}

      {content.researchActivities.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">أنشطة بحثية مطبوعة ({content.researchActivities.length})</CardTitle>
            <CardDescription>الكتاب يطلبها كبحث، وليست تجربة عملية ولا لها إجابة مطبوعة.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {content.researchActivities.map((activity) => (
              <div key={activity.id} className="rounded-lg border p-3 text-[12px]">
                <p className="font-semibold">
                  {activity.title}
                  <span className="num ms-1 text-[10px] font-normal text-muted-foreground">
                    ص {activity.pageRef ?? "—"} · {activity.lessonId} · {activity.type}
                  </span>
                </p>
                <p className="mt-1 leading-relaxed text-muted-foreground">{activity.printedTask}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">المطلوب: {activity.deliverable}</p>
                {activity.teacherNote ? <p className="mt-1 text-[11px] text-muted-foreground">ملاحظة: {activity.teacherNote}</p> : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {content.reviewCards.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">بطاقات أنشطة خارج ملف التجارب ({content.reviewCards.length})</CardTitle>
            <CardDescription>محفوظة في content/_review/experiment-cards.json وتظهر للمعلم في قائمة المراجعة.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {content.reviewCards.map((card) => (
              <div key={`${card.lessonId}-${card.sectionId}`} className="rounded-lg border p-3 text-[12px]">
                <p className="font-semibold">
                  {card.title}
                  <span className="num ms-1 text-[10px] font-normal text-muted-foreground">ص {card.pageRef ?? "—"}</span>
                </p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-muted-foreground">{card.body}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-dashed">
        <CardHeader className="flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-primary" />
              معاينة المحاكي
            </CardTitle>
            <CardDescription>تجربة وهمية بكل النصوص SAMPLE_NOT_CONTENT لفحص الواجهة فقط.</CardDescription>
          </div>
          <SampleBadge />
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
            <p>
              الخطوات: {SAMPLE_EXPERIMENT.steps.length} · الأدوات: {SAMPLE_EXPERIMENT.tools.length} · مستوى السلامة:{" "}
              {SAMPLE_EXPERIMENT.safetyLevel}
            </p>
          </div>
          <Button asChild>
            <Link href={`/student/experiments/${SAMPLE_EXPERIMENT_ID}`}>
              افتح التجربة التجريبية
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      <ContentPending
        title="مصدر التجارب"
        description="ملف واحد لكل الوحدة. كل تجربة تحتاج مرجع صفحة، وخطوات مرتبة، وأدوات، وملاحظة متوقعة، واستنتاجًا لا يظهر قبل المحاولة."
        expected={[
          { path: "content/experiments.json", shape: "مصفوفة Experiment" },
          { path: "tools[]", shape: "id, name, description, safetyNote" },
          { path: "steps[]", shape: "id, order, title, instruction, requiredToolIds[], expectedObservation" },
          { path: "expectedObservation / observationKeywords[]", shape: "لمقارنة ملاحظة الطالب" },
          { path: "conclusion", shape: "لا يُعرض قبل إرسال محاولة" },
          { path: "source", shape: "page, locator, verification" },
        ]}
      />
    </div>
  );
}
