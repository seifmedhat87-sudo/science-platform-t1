import Link from "next/link";
import {
  ArrowLeft,
  BookOpenCheck,
  ClipboardList,
  Film,
  FlaskConical,
  GraduationCap,
  Layers,
  PlayCircle,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

import { Greeting } from "@/components/dashboard/Greeting";
import { ContentPending } from "@/components/shared/ContentPending";
import { EmptyState } from "@/components/shared/EmptyState";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SAMPLE_EXPERIMENT_ID, SAMPLE_EXAM_ID, SAMPLE_VIDEO_ID } from "@/lib/content";
import { loadContent } from "@/lib/content/load";
import { calculateProgress } from "@/lib/learning/progress";

export const dynamic = "force-dynamic";

export default function StudentHomePage() {
  const content = loadContent();
  const progress = calculateProgress(
    content.lessons.map((lesson) => ({
      lessonId: lesson.id,
      completedSections: 0,
      totalSections: lesson.sectionIds.length,
    })),
  );

  const nextLesson = content.lessons.find((lesson) => {
    const row = progress.lessons.find((item) => item.lessonId === lesson.id);
    return !row?.completed;
  });

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border bg-card p-5 sm:p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 end-0 w-1/2 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 70% 30%, hsl(var(--primary)) 0, transparent 55%), radial-gradient(circle at 30% 80%, hsl(var(--accent)) 0, transparent 50%)",
          }}
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <Badge variant="secondary" className="mb-2 gap-1">
              <Sparkles className="size-3" />
              الوحدة الأولى
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              <Greeting />، جاهز تبدأ؟
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {content.units[0]?.title ?? "الوحدة"} — {content.counts.lessons} دروس، {content.counts.sections} أقسام،{" "}
              {content.counts.timelines} لوحة شرح، {content.counts.questions} سؤالًا.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild>
                <Link href={`/student/lesson/${nextLesson?.id ?? content.lessons[0]?.id ?? ""}`}>
                  <PlayCircle className="size-4" />
                  ابدأ الدرس
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/student/experiments">
                  <FlaskConical className="size-4" />
                  التجارب
                </Link>
              </Button>
            </div>
          </div>

          <div className="w-full max-w-xs rounded-xl border bg-background/70 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">تقدّم الوحدة</span>
              <span className="num text-muted-foreground">{progress.percent}%</span>
            </div>
            <Progress value={progress.percent} className="mt-2" />
            <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-muted/60 p-2">
                <dt className="text-[10px] text-muted-foreground">دروس</dt>
                <dd className="num text-lg font-bold">{progress.totalLessons}</dd>
              </div>
              <div className="rounded-lg bg-muted/60 p-2">
                <dt className="text-[10px] text-muted-foreground">أقسام</dt>
                <dd className="num text-lg font-bold">{progress.totalSections}</dd>
              </div>
            </dl>
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              {content.lessons.length === 0 ? "لا توجد دروس بعد" : `${progress.completedLessons} درس مكتمل`}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="دروس مكتملة" value={String(progress.completedLessons)} hint={`من ${progress.totalLessons}`} icon={<GraduationCap className="size-4" />} />
        <StatCard label="متوسط الدرجات" value="—" hint="بعد أول اختبار" icon={<Target className="size-4" />} />
        <StatCard label="أيام متتالية" value="0" hint="ابدأ اليوم" icon={<TrendingUp className="size-4" />} />
        <StatCard label="شارات" value="0" hint="من 0 شارة معرّفة" icon={<Sparkles className="size-4" />} />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpenCheck className="size-4 text-primary" />
                أكمل من حيث توقفت
              </CardTitle>
              <CardDescription>الدروس تُقرأ من مجلد content/lessons تلقائيًا.</CardDescription>
            </div>
            <Badge variant="outline" className="num">
              {content.counts.lessons} درس
            </Badge>
          </CardHeader>
          <CardContent>
            {nextLesson ? (
              <div className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold">{nextLesson.title}</p>
                  <p className="text-xs text-muted-foreground">{nextLesson.summary}</p>
                </div>
                <Button asChild size="sm">
                  <Link href={`/student/lesson/${nextLesson.id}`}>
                    متابعة
                    <ArrowLeft className="size-4" />
                  </Link>
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={<Layers className="size-5" />}
                title="لا توجد دروس بعد"
                description="كل درس يصل كملف JSON في content/lessons مع أقسامه ومرجعه من الكتاب. حتى ذلك الحين تبقى هذه المساحة فارغة."
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/student/whiteboard/${SAMPLE_VIDEO_ID}`}>
                      <Film className="size-4" />
                      تجربة المشغّل بالعينة
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="size-4 text-primary" />
              مهام سريعة
            </CardTitle>
            <CardDescription>روابط مباشرة لأجزاء المنصة.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              content.experiments[0]
                ? { href: `/student/experiments/${content.experiments[0].id}`, label: "أول تجربة مطبوعة", icon: FlaskConical }
                : null,
              content.exams.find((exam) => exam.group === "unitExam")
                ? { href: `/student/quiz/${content.exams.find((exam) => exam.group === "unitExam")!.id}`, label: "اختبار الوحدة", icon: ClipboardList }
                : null,
              { href: "/student/whiteboard", label: "لوحات الشرح", icon: Film },
              { href: "/student/progress", label: "عرض التقدّم والرسوم", icon: TrendingUp },
            ].filter((item): item is { href: string; label: string; icon: typeof Film } => item !== null).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
                >
                  <Icon className="size-4 text-muted-foreground" />
                  <span className="flex-1">{item.label}</span>
                  <ArrowLeft className="size-3.5 text-muted-foreground" />
                </Link>
              );
            })}
            {content.units[0] ? (
              <Link
                href={`/student/unit/${content.units[0].id}`}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
              >
                <Layers className="size-4 text-muted-foreground" />
                <span className="flex-1">كل دروس الوحدة</span>
                <ArrowLeft className="size-3.5 text-muted-foreground" />
              </Link>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BookOpenCheck className="size-4 text-primary" />
              دروس الوحدة
            </CardTitle>
            <CardDescription>كل درس يفتح أقسامه وخطواته وشكله المطبوع ولوحته.</CardDescription>
          </div>
          <Badge variant="outline" className="num">{content.counts.lessons} درس</Badge>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {content.lessons.map((lesson) => (
            <Link
              key={lesson.id}
              href={`/student/lesson/${lesson.id}`}
              className="rounded-xl border p-3 transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <p className="text-sm font-semibold">
                <span className="num me-1 text-muted-foreground">{lesson.order}.</span>
                {lesson.title}
              </p>
              <p className="mt-1 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                <span className="num">ص {lesson.pageRange?.from ?? "—"}–{lesson.pageRange?.to ?? "—"}</span>
                <span className="num">{lesson.sectionIds.length} أقسام</span>
                <span className="num">{lesson.experimentIds.length} تجارب</span>
                <span className="num">{lesson.estimatedMinutes} د</span>
              </p>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
