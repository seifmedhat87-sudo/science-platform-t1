import Link from "next/link";
import { ArrowLeft, ClipboardCheck, FlaskConical, ShieldAlert } from "lucide-react";

import { ContentPending } from "@/components/shared/ContentPending";
import { EmptyState } from "@/components/shared/EmptyState";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SAMPLE_EXPERIMENT } from "@/lib/content";
import { getExperimentReadiness } from "@/lib/experiments/validation";
import { loadContent } from "@/lib/content/load";

export const dynamic = "force-dynamic";

export default function TeacherExperimentsPage() {
  const content = loadContent();
  const samplePending = getExperimentReadiness(SAMPLE_EXPERIMENT);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold sm:text-2xl">مراجعة التجارب</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          لا تُنشر تجربة قبل مراجعة خطواتها وتعليمات السلامة وملاحظتها المتوقعة.
        </p>
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <FlaskConical className="size-4 text-primary" />
              التجارب ({content.experiments.length})
            </CardTitle>
            <CardDescription>من content/experiments.json</CardDescription>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/student/experiments">
              معاينة الطالب
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {content.experiments.length === 0 ? (
            <EmptyState
              icon={<FlaskConical className="size-5" />}
              title="لا توجد تجارب للمراجعة"
              description="ستظهر التجارب هنا فور إضافتها إلى content/experiments.json."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>التجربة</TableHead>
                  <TableHead>الخطوات</TableHead>
                  <TableHead>السلامة</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>ناقص</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {content.experiments.map((experiment) => {
                  const pending = getExperimentReadiness(experiment);
                  return (
                    <TableRow key={experiment.id}>
                      <TableCell className="font-medium">{experiment.title}</TableCell>
                      <TableCell className="num">{experiment.steps.length}</TableCell>
                      <TableCell>
                        <Badge variant={experiment.safetyLevel === "high" ? "destructive" : experiment.safetyLevel === "medium" ? "warning" : "success"}>
                          {experiment.safetyLevel}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={experiment.status === "published" ? "success" : "warning"}>{experiment.status}</Badge>
                      </TableCell>
                      <TableCell className="num text-xs text-muted-foreground">{pending.length}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="border-dashed">
        <CardHeader className="flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="size-4 text-primary" />
              نموذج مراجعة (SAMPLE)
            </CardTitle>
            <CardDescription>مثال على ما يمنع النشر.</CardDescription>
          </div>
          <SampleBadge />
        </CardHeader>
        <CardContent className="space-y-2">
          {samplePending.map((field) => (
            <div key={field.path} className="flex items-start gap-2 rounded-lg border p-2.5 text-xs">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
              <div>
                <code className="num font-mono text-[11px] text-primary">{field.path}</code>
                <p className="text-muted-foreground">{field.reason}</p>
              </div>
            </div>
          ))}
          <p className="text-[11px] text-muted-foreground">
            هذه التجربة عينة وليست محتوى. المراجعة البشرية تبدأ عند وصول التجارب الحقيقية.
          </p>
        </CardContent>
      </Card>

      <ContentPending
        title="لا تجارب حقيقية بعد"
        description="التجارب تُكتب من كتاب المصدر فقط، مع خطوات مرتبة وأدوات وملاحظة متوقعة واستنتاج."
        expected={[
          { path: "content/experiments.json", shape: "Experiment[]" },
          { path: "safetyNotes[]", shape: "تعليمات سلامة لكل خطوة" },
          { path: "expectedObservation", shape: "لمقارنة ملاحظة الطالب" },
          { path: "conclusion", shape: "لا يُعرض قبل المحاولة" },
        ]}
      />
    </div>
  );
}
