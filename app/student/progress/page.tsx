import Link from "next/link";
import { ArrowLeft, Award, BarChart3, CalendarCheck, TrendingUp } from "lucide-react";

import { ProgressCharts } from "@/components/progress/ProgressCharts";
import { EmptyState } from "@/components/shared/EmptyState";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { loadContent } from "@/lib/content/load";
import { calculateProgress } from "@/lib/learning/progress";

export const dynamic = "force-dynamic";

const demoSeries = [
  { label: "أسبوع 1", percent: 0 },
  { label: "أسبوع 2", percent: 0 },
  { label: "أسبوع 3", percent: 0 },
  { label: "أسبوع 4", percent: 0 },
];

const demoTags = [
  { tag: "SAMPLE_NOT_CONTENT", accuracy: 0 },
];

export default function ProgressPage() {
  const content = loadContent();
  const progress = calculateProgress(
    content.lessons.map((lesson) => ({
      lessonId: lesson.id,
      completedSections: 0,
      totalSections: lesson.sectionIds.length,
    })),
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold sm:text-2xl">التقدّم</h1>
        <p className="mt-1 text-sm text-muted-foreground">نسبة الإنجاز، الشارات، وسجل الدروس.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="نسبة الإنجاز" value={`${progress.percent}%`} icon={<TrendingUp className="size-4" />} />
        <StatCard label="دروس مكتملة" value={String(progress.completedLessons)} hint={`من ${progress.totalLessons}`} icon={<CalendarCheck className="size-4" />} />
        <StatCard label="أقسام مكتملة" value={String(progress.completedSections)} hint={`من ${progress.totalSections}`} icon={<BarChart3 className="size-4" />} />
        <StatCard label="شارات" value="0" hint="لا شارات بعد" icon={<Award className="size-4" />} />
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="size-4 text-primary" />
              رسوم بيانية
            </CardTitle>
            <CardDescription>عندما تصل الدروس والنتائج تُرسم من بياناتك الحقيقية.</CardDescription>
          </div>
          <SampleBadge />
        </CardHeader>
        <CardContent>
          <ProgressCharts series={demoSeries} tags={demoTags} />
          <p className="mt-2 text-[11px] text-muted-foreground">
            البيانات أعلاه أصفار توضيحية (SAMPLE_NOT_CONTENT) وليست نتائج حقيقية.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">سجل الدروس</CardTitle>
        </CardHeader>
        <CardContent>
          {progress.lessons.length === 0 ? (
            <EmptyState
              title="لا يوجد سجل بعد"
              description="يبدأ السجل عند فتح أول درس. الدروس تُقرأ من content/lessons."
              action={
                <Button asChild size="sm" variant="outline">
                  <Link href="/student">العودة إلى لوحتي</Link>
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الدرس</TableHead>
                  <TableHead>الأقسام</TableHead>
                  <TableHead>النسبة</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {progress.lessons.map((row) => {
                  const lesson = content.lessons.find((item) => item.id === row.lessonId);
                  return (
                    <TableRow key={row.lessonId}>
                      <TableCell className="font-medium">{lesson?.title ?? row.lessonId}</TableCell>
                      <TableCell className="num">
                        {row.completedSections}/{row.totalSections}
                      </TableCell>
                      <TableCell className="min-w-32">
                        <Progress value={row.percent} />
                      </TableCell>
                      <TableCell>
                        <Button asChild size="sm" variant="ghost">
                          <Link href={`/student/lesson/${row.lessonId}`}>
                            فتح
                            <ArrowLeft className="size-3.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">الشارات والتحدي اليومي</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <EmptyState
            icon={<Award className="size-5" />}
            title="لا شارات بعد"
            description="الشارات تُمنح عبر awardBadges عند توفر الدروس والنتائج."
          />
          <EmptyState
            icon={<CalendarCheck className="size-5" />}
            title="لا يوجد تحدٍّ اليوم"
            description="التحدي اليومي يُقرأ من جدول daily_challenges."
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        <Badge variant="outline">الوحدة الأولى</Badge>
        <Badge variant="outline">الفصل الدراسي الأول</Badge>
      </div>
    </div>
  );
}
