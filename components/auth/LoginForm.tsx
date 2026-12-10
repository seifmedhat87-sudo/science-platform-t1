"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ArrowLeft, BookOpen, FlaskConical, GraduationCap, ShieldCheck, Sparkles, Users } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { roleHome, roleLabel, useSession, type Role } from "@/lib/session/store";

const schema = z.object({
  fullName: z.string().trim().min(3, "اكتب اسمك (3 أحرف على الأقل).").max(60, "الاسم طويل جدًا."),
  role: z.enum(["student", "teacher", "admin"]),
  classCode: z.string().trim().max(24, "الرمز طويل جدًا.").optional(),
});

type FormValues = z.infer<typeof schema>;

const roles: { value: Role; label: string; description: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "student", label: "طالب", description: "الدروس، التجارب، الاختبارات", icon: GraduationCap },
  { value: "teacher", label: "معلّم", description: "الفصول ومراجعة التجارب", icon: Users },
  { value: "admin", label: "مسؤول", description: "حالة المنصة والمستخدمون", icon: ShieldCheck },
];

const features = [
  { icon: BookOpen, title: "مشغّل لوحة الشرح", text: "تايم لاين JSON مع صوت متزامن وتوقف عند الأسئلة." },
  { icon: FlaskConical, title: "محاكي التجارب", text: "اختيار الأدوات، ترتيب الخطوات، وملاحظة الطالب." },
  { icon: Sparkles, title: "متابعة التقدّم", text: "نتائج، نقاط ضعف، مراجعة مقترحة، وشارات." },
];

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const signIn = useSession((state) => state.signIn);
  const requestedRole = params.get("role");
  const initialRole: Role = requestedRole === "teacher" || requestedRole === "admin" ? requestedRole : "student";
  const next = params.get("next");

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "سيف", role: initialRole, classCode: "" },
  });

  const selectedRole = form.watch("role");
  const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

  const onSubmit = (values: FormValues) => {
    signIn({ fullName: values.fullName, role: values.role, classId: values.classCode || undefined });
    const target = next && next.startsWith("/") ? next : roleHome[values.role];
    router.push(target);
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, hsl(var(--accent)) 0, transparent 42%), radial-gradient(circle at 80% 70%, hsl(var(--primary-foreground)) 0, transparent 38%)",
          }}
        />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-semibold">
            <FlaskConical className="size-3.5" />
            منصة العلوم
          </span>
          <h1 className="mt-6 max-w-md text-3xl font-extrabold leading-tight">
            كل أدوات الحصة في مكان واحد، والوحدة الأولى كاملة بين يديك.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-primary-foreground/80">
            عشرة دروس و٥٣ قسمًا و٣٠٠ سؤال و٥٤ شكلًا، وكل قسم معه لوحة شرح بصوت متزامن. المحتوى منقول من كتاب المصدر بأرقام صفحاته، وبدون أي إضافة مُخترعة.
          </p>
        </div>

        <div className="relative grid gap-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="flex items-start gap-3 rounded-xl bg-primary-foreground/10 p-3 backdrop-blur-sm">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-foreground/15">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-bold">{feature.title}</p>
                  <p className="text-xs text-primary-foreground/75">{feature.text}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="relative text-[11px] text-primary-foreground/60">
          الوحدة الأولى جاهزة: ١٠ دروس · ٥٣ قسمًا · ٣٠٠ سؤال · ٥٤ شكلًا · ٥٣ ملف صوت.
        </p>
      </section>

      <section className="flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-5 flex items-center gap-2 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <FlaskConical className="size-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold">منصة العلوم</p>
              <p className="text-[11px] text-muted-foreground">الوحدة الأولى</p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">تسجيل الدخول</CardTitle>
              <CardDescription>اختر دورك واكتب اسمك. هذه جلسة تجريبية محلية قبل ربط Supabase.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="fullName">الاسم</Label>
                  <Input id="fullName" autoComplete="name" placeholder="اسمك كما يظهر للطلاب" {...form.register("fullName")} />
                  {form.formState.errors.fullName ? (
                    <p className="text-xs text-destructive">{form.formState.errors.fullName.message}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label>الدور</Label>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {roles.map((role) => {
                      const Icon = role.icon;
                      const active = selectedRole === role.value;
                      return (
                        <button
                          key={role.value}
                          type="button"
                          onClick={() => form.setValue("role", role.value, { shouldValidate: true })}
                          className={cn(
                            "rounded-lg border p-2.5 text-start transition-colors",
                            active ? "border-primary bg-primary/5" : "hover:border-primary/40",
                          )}
                          aria-pressed={active}
                        >
                          <Icon className={cn("mb-1 size-4", active ? "text-primary" : "text-muted-foreground")} />
                          <span className="block text-sm font-semibold">{role.label}</span>
                          <span className="block text-[10px] leading-tight text-muted-foreground">{role.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="classCode">
                    رمز الفصل <span className="font-normal text-muted-foreground">(اختياري)</span>
                  </Label>
                  <Input id="classCode" placeholder="مثال: 1A" {...form.register("classCode")} />
                  {form.formState.errors.classCode ? (
                    <p className="text-xs text-destructive">{form.formState.errors.classCode.message}</p>
                  ) : null}
                </div>

                <Button type="submit" className="w-full" size="lg">
                  الدخول كـ {roleLabel[selectedRole]}
                  <ArrowLeft className="size-4" />
                </Button>
              </form>

              <div className="mt-4 space-y-2">
                <Alert variant="muted">
                  <AlertTitle className="text-xs">تنبيه</AlertTitle>
                  <AlertDescription className="text-[11px]">
                    {supabaseConfigured
                      ? "تم العثور على إعدادات Supabase. المصادقة الحقيقية تُفعّل بعد تنفيذ ملفات الترحيل."
                      : "لم يتم ضبط Supabase بعد. الجلسة محلية فقط، وتُحفظ في هذا المتصفح."}
                  </AlertDescription>
                </Alert>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Badge variant="outline" className="text-[10px]">
                      RTL
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      عربي
                    </Badge>
                  </span>
                  <Link href="/student/whiteboard/SAMPLE_NOT_CONTENT" className="hover:text-foreground">
                    معاينة مشغّل اللوحة
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}

export default LoginForm;
