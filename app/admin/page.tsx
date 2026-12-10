import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  FileJson,
  KeyRound,
  ServerCog,
  ShieldCheck,
  Volume2,
} from "lucide-react";

import { ContentPending } from "@/components/shared/ContentPending";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { loadContent } from "@/lib/content/load";

export const dynamic = "force-dynamic";

const migrations = [
  "0001_extensions_and_types.sql",
  "0002_profiles_and_classes.sql",
  "0003_curriculum.sql",
  "0004_assessment.sql",
  "0005_engagement.sql",
  "0006_experiments.sql",
  "0007_rls_policies.sql",
];

export default function AdminPage() {
  const content = loadContent();
  const env = {
    supabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    anonKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    serviceKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
  };

  const envRows = [
    { key: "NEXT_PUBLIC_SUPABASE_URL", ok: env.supabaseUrl, hint: "مشروع Supabase" },
    { key: "NEXT_PUBLIC_SUPABASE_ANON_KEY", ok: env.anonKey, hint: "مفتاح عام للمتصفح" },
    { key: "SUPABASE_SERVICE_ROLE_KEY", ok: env.serviceKey, hint: "للخادم فقط — لا يوضع في المتصفح" },
  ];

  const tables = [
    { name: "units", rows: content.counts.units },
    { name: "lessons", rows: content.counts.lessons },
    { name: "sections", rows: content.counts.sections },
    { name: "audio_files", rows: content.counts.audioFiles },
    { name: "questions", rows: content.counts.questions },
    { name: "exams", rows: content.counts.exams },
    { name: "experiments", rows: content.counts.experiments },
    { name: "whiteboard_timelines", rows: content.counts.timelines },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold sm:text-2xl">لوحة المسؤول</h1>
        <p className="mt-1 text-sm text-muted-foreground">حالة المنصة، الاتصالات، والمحتوى قبل النشر.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="حالة البناء" value="جاهز" hint="npm run build" icon={<Activity className="size-4" />} />
        <StatCard label="Supabase" value={env.supabaseUrl ? "مضبوط" : "غير مضبوط"} hint="متغيرات البيئة" icon={<Database className="size-4" />} />
        <StatCard label="صفوف المحتوى" value={String(tables.reduce((sum, row) => sum + row.rows, 0))} hint="كل الجداول" icon={<FileJson className="size-4" />} />
        <StatCard label="تحذيرات القراءة" value={String(content.warnings.length)} hint="ملفات ناقصة أو تالفة" icon={<AlertTriangle className="size-4" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="size-4 text-primary" />
              متغيرات البيئة
            </CardTitle>
            <CardDescription>لا تُطبع القيم، فقط وجودها.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {envRows.map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-2 rounded-lg border p-2.5">
                <div className="min-w-0">
                  <code className="num block truncate font-mono text-[11px]">{row.key}</code>
                  <p className="text-[10px] text-muted-foreground">{row.hint}</p>
                </div>
                <Badge variant={row.ok ? "success" : "warning"} className="gap-1">
                  {row.ok ? <CheckCircle2 className="size-3" /> : <AlertTriangle className="size-3" />}
                  {row.ok ? "موجود" : "ناقص"}
                </Badge>
              </div>
            ))}
            <p className="text-[11px] text-muted-foreground">انسخ .env.example إلى .env.local ثم أضف القيم.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-primary" />
              ترحيلات قاعدة البيانات
            </CardTitle>
            <CardDescription>ملفات SQL جاهزة في supabase/migrations.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {migrations.map((migration) => (
              <div key={migration} className="flex items-center justify-between rounded-md bg-muted/50 px-2.5 py-1.5">
                <code className="num font-mono text-[11px]">{migration}</code>
                <Badge variant="outline" className="text-[10px]">
                  جاهز
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Database className="size-4 text-primary" />
            صفوف المحتوى الحالية
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الجدول</TableHead>
                <TableHead>الصفوف</TableHead>
                <TableHead>الحالة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tables.map((table) => (
                <TableRow key={table.name}>
                  <TableCell className="num font-mono text-xs">{table.name}</TableCell>
                  <TableCell className="num">{table.rows}</TableCell>
                  <TableCell>
                    <Badge variant={table.rows > 0 ? "success" : "warning"}>{table.rows > 0 ? "فيه بيانات" : "فارغ"}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Volume2 className="size-4 text-primary" />
              خط إنتاج الصوت
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>
              الأداة: <code className="num">tools/tts/generate_audio.py</code> — تقرأ النصوص من{" "}
              <code className="num">content/audio-scripts</code> وتكتب MP3 والمانيفست في{" "}
              <code className="num">public/audio</code>.
            </p>
            <p className="num">ملفات صوتية حالية: {content.counts.audioFiles}</p>
            <Separator />
            <p>المقارنة بين Piper وXTTS وOpenVoice وغيرها في tools/tts/README.md.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ServerCog className="size-4 text-primary" />
              التشغيل والنشر
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>
              محليًا: <code className="num">npm run dev</code> ثم <code className="num">http://localhost:3000</code>.
            </p>
            <p>
              اختبارات: <code className="num">npm test</code> · بناء: <code className="num">npm run build</code>.
            </p>
            <p>النشر يحتاج خادم Node (next start) لأن قراءة المحتوى من القرص تحدث وقت الطلب.</p>
            <div className="flex gap-2 pt-1">
              <Button asChild size="sm" variant="outline">
                <Link href="/teacher">واجهة المعلّم</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/student">واجهة الطالب</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {content.warnings.length > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">تحذيرات قراءة المحتوى</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-[11px] text-muted-foreground">
            {content.warnings.slice(0, 20).map((warning, index) => (
              <p key={index} className="num">
                {warning.file}: {warning.message}
              </p>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <ContentPending
        title="النشر مربوط بكتاب المصدر"
        description="لا يمكن نشر الوحدة قبل وصول الكتاب ومراجعة الصفحات. هذه اللوحة تُظهر ما ينقص."
        expected={[
          { path: "content/units.json", shape: "وحدات + مرجع صفحة" },
          { path: "content/lessons/", shape: "دروس وأقسام" },
          { path: "public/audio/audio-manifest.json", shape: "ملفات MP3" },
          { path: "content/whiteboard-videos/", shape: "تايم لاينات" },
        ]}
      />
    </div>
  );
}
