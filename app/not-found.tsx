import Link from "next/link";
import { Compass } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-md space-y-4 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="size-6" />
        </span>
        <h1 className="text-xl font-bold">الصفحة غير موجودة</h1>
        <p className="text-sm text-muted-foreground">الرابط الذي فتحته غير صحيح أو أن المحتوى لم يُنشأ بعد.</p>
        <Button asChild>
          <Link href="/student">العودة إلى لوحة الطالب</Link>
        </Button>
      </div>
    </main>
  );
}
