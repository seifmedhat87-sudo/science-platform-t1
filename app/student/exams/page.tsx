import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Clock3, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { loadContent } from "@/lib/content/load";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "الاختبارات" };

const GROUPS: { key: string; title: string }[] = [
  { key: "unitExam", title: "اختبار الوحدة" },
  { key: "mockExam", title: "الاختبار التجريبي الشامل" },
  { key: "giftedChallenge", title: "تحدي المتفوقين" },
  { key: "lessonExams", title: "اختبارات الدروس" },
  { key: "sectionQuizzes", title: "اختبارات الأقسام" },
];

export default async function ExamsPage() {
  const content = loadContent();
  const byGroup = GROUPS.map((group) => ({
    ...group,
    exams: content.exams.filter((exam) => exam.group === group.key),
  })).filter((group) => group.exams.length > 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-extrabold">
          <ClipboardList className="size-5 text-primary" />
          الاختبارات
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {content.exams.length} اختبارًا من الحزمة المطبوعة: الوحدة، التجريبي، تحدي المتفوقين، ثم اختبار لكل درس وقسم.
        </p>
      </div>

      {content.exams.length === 0 ? (
        <EmptyState icon={<ClipboardList className="size-5" />} title="لا توجد اختبارات" description="تُقرأ من content/exams.json." />
      ) : (
        <div className="space-y-4">
          {byGroup.map((group) => (
            <Card key={group.key}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  {group.key === "giftedChallenge" ? <Trophy className="size-4 text-primary" /> : <ClipboardList className="size-4 text-primary" />}
                  {group.title}
                  <Badge variant="secondary" className="num text-[10px]">{group.exams.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2">
                {group.exams.map((exam) => (
                  <Link
                    key={exam.id}
                    href={`/student/quiz/${exam.id}`}
                    className="rounded-lg border px-3 py-2 text-xs transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <span className="block font-semibold">{exam.title}</span>
                    <span className="num mt-0.5 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="size-3" />
                        {exam.durationMinutes} د
                      </span>
                      <span>{exam.questionIds.length} سؤالًا</span>
                      <span>{exam.totalPoints} درجة</span>
                    </span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
