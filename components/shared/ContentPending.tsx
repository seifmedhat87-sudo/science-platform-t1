import { BookOpenCheck, FileWarning } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface ExpectedField {
  path: string;
  shape: string;
}

interface ContentPendingProps {
  title: string;
  description: string;
  expected: ExpectedField[];
  className?: string;
}

/**
 * Shown wherever a screen would render curriculum content. The list of expected
 * fields is the contract the source book has to fill.
 */
export function ContentPending({ title, description, expected, className }: ContentPendingProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <Alert variant="warning">
        <BookOpenCheck />
        <AlertTitle className="justify-between">
          <span>{title}</span>
          <Badge variant="warning">بانتظار كتاب المصدر</Badge>
        </AlertTitle>
        <AlertDescription>{description}</AlertDescription>
      </Alert>

      <div className="rounded-xl border bg-muted/30 p-3">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <FileWarning className="size-3.5" />
          الشكل المتوقع للبيانات
        </p>
        <ul className="space-y-1.5">
          {expected.map((field) => (
            <li key={field.path} className="flex flex-col gap-0.5 text-xs sm:flex-row sm:items-baseline sm:gap-2">
              <code className="num shrink-0 rounded bg-background px-1.5 py-0.5 font-mono text-[11px] text-primary">{field.path}</code>
              <span className="text-muted-foreground">{field.shape}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default ContentPending;
