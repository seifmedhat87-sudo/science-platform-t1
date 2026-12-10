import Link from "next/link";
import { ArrowLeft, BookOpenCheck, ClipboardCheck, FlaskConical, Layers, ShieldAlert, Users } from "lucide-react";

import { ContentPending } from "@/components/shared/ContentPending";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { loadContent } from "@/lib/content/load";

export const dynamic = "force-dynamic";

export default function TeacherHomePage() {
  const content = loadContent();
  const pendingReview = content.experiments.filter((experiment) => experiment.status !== "published").length;

  const rows = [
    { name: "الوحدات", count: content.counts.units, path: "content/units.json" },
    { name: "الدروس", count: content.counts.lessons, path: "content/lessons/" },
    { name: "الأقسام", count: content.counts.sections, path: "content/lessons/" },
    { name: "التجارب", count: content.counts.experiments, path: "content/experiments.json" },
    { name: "الأسئلة", count: content.counts.questions, path: "content/questions.json" },
    { name: "الاختبارات", count: content.counts.exams, path: "content/exams.json" },
    { name: "فيديوهات اللوحة", count: content.counts.timelines, path: "content/whiteboard-videos/" },
    { name: "ملفات الصوت", count: content.counts.audioFiles, path: "public/audio/audio-manifest.json" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">نظرة عامة للمعلّم</h1>
          <p className="mt-1 text-sm text-muted-foreground">حالة المحتوى والفصول قبل بداية الوحدة الأولى.</p>
        </div>
        <Button asChild>
          <Link href="/teacher/experiments">
            <FlaskConical className="size-4" />
            مراجعة التجارب
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="الفصول" value="0" hint="تُنشأ بعد ربط Supabase" icon={<Users className="size-4" />} />
        <StatCard label="الطلاب" value="0" hint="لا حسابات بعد" icon={<Users className="size-4" />} />
        <StatCard label="التجارب" value={String(content.counts.experiments)} hint={`${pendingReview} بانتظار المراجعة`} icon={<FlaskConical className="size-4" />} />
        <StatCard label="الدروس" value={String(content.counts.lessons)} hint="من كتاب المصدر" icon={<Layers className="size-4" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpenCheck className="size-4 text-primary" />
              جاهزية المحتوى
            </CardTitle>
            <CardDescription>كل صف يُقرأ من مجلد content تلقائيًا.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الجدول</TableHead>
                  <TableHead>الصفوف</TableHead>
                  <TableHead>المصدر</TableHead>
                  <TableHead>الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell className="num">{row.count}</TableCell>
                    <TableCell className="num text-[11px] text-muted-foreground">{row.path}</TableCell>
                    <TableCell>
                      <Badge variant={row.count > 0 ? "success" : "warning"}>{row.count > 0 ? "موجود" : "فارغ"}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardCheck className="size-4 text-primary" />
                ما يحتاج مراجعتك
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground">
              <p>1. مطابقة كل صف بصفحته في الكتاب.</p>
              <p>2. صياغة الأسئلة وربطها بالقسم.</p>
              <p>3. مراجعة تعليمات السلامة في التجارب.</p>
              <p>4. سماع التسجيل الصوتي قبل النشر.</p>
            </CardContent>
          </Card>

          <EmptyState
            icon={<Users className="size-5" />}
            title="لا فصول بعد"
            description="بعد تنفيذ ترحيلات Supabase وإنشاء الحسابات ستظهر الفصول والطلاب هنا."
          />
        </div>
      </div>

      {content.warnings.length > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="size-4 text-warning" />
              تحذيرات قراءة الملفات
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            {content.warnings.slice(0, 12).map((warning, index) => (
              <p key={index} className="num">
                {warning.file}: {warning.message}
              </p>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <ContentPending
        title="الوحدة الأولى غير مُدخلة"
        description="لا يكتب المعلّم أو الكود محتوى علميًا. عند وصول الكتاب تُضاف الملفات ويظهر كل شيء هنا."
        expected={[
          { path: "content/analysis.md", shape: "تحليل الوحدة وأرقام الصفحات" },
          { path: "content/lessons/*.json", shape: "درس + أقسام + مرجع صفحة" },
          { path: "content/experiments.json", shape: "تجارب بأدوات وخطوات واستنتاج" },
          { path: "content/questions.json", shape: "أسئلة بمرجع صفحة ووسوم" },
        ]}
      />
    </div>
  );
}
