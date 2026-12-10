import {
  BookOpenCheck,
  ClipboardList,
  Film,
  FlaskConical,
  LayoutDashboard,
  ShieldCheck,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { Role } from "@/lib/session/store";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description?: string;
}

export const navByRole: Record<Role, NavItem[]> = {
  student: [
    { href: "/student", label: "لوحتي", icon: LayoutDashboard, description: "ملخص التعلّم" },
    { href: "/student/experiments", label: "التجارب", icon: FlaskConical, description: "محاكي التجارب" },
    { href: "/student/exams", label: "الاختبارات", icon: ClipboardList, description: "الوحدة والتجريبي وتحدي المتفوقين" },
    { href: "/student/whiteboard", label: "لوحة الشرح", icon: Film, description: "لوحات الأقسام" },
    { href: "/student/review", label: "المراجعة", icon: BookOpenCheck, description: "نقاط الضعف" },
    { href: "/student/progress", label: "التقدّم", icon: TrendingUp, description: "الرسوم والشارات" },
  ],
  teacher: [
    { href: "/teacher", label: "نظرة عامة", icon: LayoutDashboard, description: "الفصول والمحتوى" },
    { href: "/teacher/experiments", label: "التجارب", icon: FlaskConical, description: "مراجعة التجارب" },
    { href: "/teacher/review", label: "قائمة المراجعة", icon: BookOpenCheck, description: "ما يحتاج قرار المعلم" },
  ],
  admin: [
    { href: "/admin", label: "نظرة عامة", icon: ShieldCheck, description: "حالة المنصة" },
    { href: "/teacher", label: "واجهة المعلّم", icon: Users, description: "معاينة" },
  ],
};

export function findNavTitle(role: Role, pathname: string): string {
  const items = navByRole[role];
  const exact = items.find((item) => item.href === pathname);
  if (exact) return exact.label;
  const nested = items
    .filter((item) => item.href !== "/" && pathname.startsWith(item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return nested?.label ?? "منصة العلوم";
}
