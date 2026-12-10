"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

/**
 * The root sends visitors to the sign-in screen. A client redirect keeps this
 * page a plain static file, which the hosted static build requires.
 */
export default function HomePage() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace("/login");
  }, [router]);

  return <p className="p-6 text-sm text-muted-foreground">جارٍ التحويل إلى صفحة الدخول…</p>;
}
