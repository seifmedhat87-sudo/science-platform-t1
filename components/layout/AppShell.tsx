"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FlaskConical, LogOut, Menu, ShieldAlert, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { roleHome, roleLabel, useSession, useSessionReady, type Role } from "@/lib/session/store";
import { findNavTitle, navByRole, type NavItem } from "./nav";
import { ThemeToggle } from "./ThemeToggle";

interface AppShellProps {
  role: Role;
  children: React.ReactNode;
}

export function AppShell({ role, children }: AppShellProps) {
  const ready = useSessionReady();
  const session = useSession((state) => state.session);
  const signOut = useSession((state) => state.signOut);
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  if (!ready) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[1500px]">
        <div className="hidden w-64 shrink-0 border-e p-4 md:block">
          <Skeleton className="h-9 w-40" />
          <div className="mt-6 space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        </div>
        <div className="flex-1 p-4 sm:p-6">
          <Skeleton className="h-8 w-52" />
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return <SignInPrompt role={role} />;
  }

  if (session.role !== role) {
    return <WrongRole currentRole={session.role} targetRole={role} onSignOut={signOut} />;
  }

  const items = navByRole[role];
  const title = findNavTitle(role, pathname);

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1500px]">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e bg-card/40 md:flex">
          <Brand />
          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {items.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </nav>
          <div className="border-t p-3">
            <div className="rounded-lg bg-muted/60 p-2.5">
              <p className="text-[11px] font-semibold">حالة المحتوى</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                الوحدة الأولى بانتظار كتاب المصدر. المنصة تعرض حالة فارغة واضحة.
              </p>
            </div>
            <p className="num mt-2 px-1 text-[10px] text-muted-foreground">v0.1.0 — pre-content</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur sm:px-5">
            <Button
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="القائمة"
            >
              <Menu className="size-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{title}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {roleLabel[role]} · {session.fullName}
              </p>
            </div>
            <ThemeToggle />
            <div className="hidden items-center gap-2 sm:flex">
              <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {session.fullName.slice(0, 1)}
              </span>
              <Button variant="ghost" size="icon-sm" onClick={signOut} aria-label="تسجيل الخروج">
                <LogOut className="size-4" />
              </Button>
            </div>
          </header>

          <main className="flex-1 p-3 sm:p-5 lg:p-6">{children}</main>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-[11px] text-muted-foreground">
            <span>منصة العلوم — نسخة ما قبل المحتوى. لا يوجد محتوى علمي في هذه النسخة.</span>
            <span className="num">Next.js · RTL · v0.1.0</span>
          </footer>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen ? (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.button
              type="button"
              aria-label="إغلاق القائمة"
              className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="absolute inset-y-0 start-0 flex w-72 max-w-[85%] flex-col border-s bg-card shadow-2xl"
            >
              <div className="flex items-center justify-between border-b p-3">
                <Brand compact />
                <Button variant="ghost" size="icon-sm" onClick={() => setMenuOpen(false)} aria-label="إغلاق">
                  <X className="size-4" />
                </Button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto p-3">
                {items.map((item) => (
                  <NavLink key={item.href} item={item} pathname={pathname} onNavigate={() => setMenuOpen(false)} />
                ))}
              </nav>
              <div className="border-t p-3">
                <Button variant="outline" className="w-full" onClick={signOut}>
                  <LogOut className="size-4" />
                  تسجيل الخروج
                </Button>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/login" className={cn("flex items-center gap-2 p-4", compact && "p-0")}>
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <FlaskConical className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-extrabold">منصة العلوم</span>
        <span className="block truncate text-[10px] text-muted-foreground">نسخة ما قبل المحتوى</span>
      </span>
    </Link>
  );
}

function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const Icon = item.icon;
  const active = pathname === item.href || (item.href !== "/student" && pathname.startsWith(item.href));
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
        active ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {active ? <span className="size-1.5 rounded-full bg-primary" /> : null}
    </Link>
  );
}

function SignInPrompt({ role }: { role: Role }) {
  const pathname = usePathname();
  return (
    <div className="grid min-h-dvh place-items-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <FlaskConical className="size-6" />
        </span>
        <h1 className="mt-3 text-lg font-extrabold">تسجيل الدخول مطلوب</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          هذه واجهة تجريبية قبل ربط Supabase. اختر دورك من صفحة الدخول للمتابعة.
        </p>
        <Button asChild className="mt-4 w-full">
          <Link href={`/login?role=${role}&next=${encodeURIComponent(pathname)}`}>الذهاب إلى تسجيل الدخول</Link>
        </Button>
        <p className="mt-2 text-[11px] text-muted-foreground">لا تُستخدم كلمات مرور في هذه النسخة.</p>
      </div>
    </div>
  );
}

function WrongRole({ currentRole, targetRole, onSignOut }: { currentRole: Role; targetRole: Role; onSignOut: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-warning/15 text-warning">
          <ShieldAlert className="size-6" />
        </span>
        <h1 className="mt-3 text-lg font-extrabold">دور غير مطابق</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          أنت مسجّل كـ <Badge>{roleLabel[currentRole]}</Badge> وهذه الصفحة لـ{" "}
          <Badge variant="secondary">{roleLabel[targetRole]}</Badge>.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Button asChild>
            <Link href={roleHome[currentRole]}>العودة إلى واجهتي</Link>
          </Button>
          <Button variant="outline" onClick={onSignOut}>
            تسجيل الخروج
          </Button>
        </div>
      </div>
    </div>
  );
}

export default AppShell;
