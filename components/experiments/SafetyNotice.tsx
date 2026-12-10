"use client";

import { AlertTriangle, ShieldCheck, ShieldAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import type { SafetyLevel } from "@/lib/experiments/types";

const levelLabel: Record<SafetyLevel, string> = {
  low: "خطر منخفض",
  medium: "خطر متوسط",
  high: "خطر مرتفع",
};

const levelVariant: Record<SafetyLevel, "success" | "warning" | "destructive"> = {
  low: "success",
  medium: "warning",
  high: "destructive",
};

export function SafetyNotice({ level, notes, stated = true }: { level: SafetyLevel; notes: string[]; stated?: boolean }) {
  const Icon = level === "low" ? ShieldCheck : level === "medium" ? AlertTriangle : ShieldAlert;

  return (
    <Alert variant={level === "high" ? "destructive" : level === "medium" ? "warning" : "success"}>
      <Icon />
      <AlertTitle className="justify-between">
        <span>تعليمات السلامة</span>
        <Badge variant={levelVariant[level]}>{levelLabel[level]}</Badge>
      </AlertTitle>
      <AlertDescription>
        {notes.length > 0 ? (
          <ul className="mt-1 list-disc space-y-1 ps-5">
            {notes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        ) : (
          <p>لم تُضف ملاحظات سلامة بعد. تُكتب من كتاب المصدر قبل نشر التجربة.</p>
        )}
      </AlertDescription>
    </Alert>
  );
}

export default SafetyNotice;
