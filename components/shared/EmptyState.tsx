import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-10 text-center", className)}>
      <span className="grid size-11 place-items-center rounded-2xl bg-background text-muted-foreground shadow-sm">
        {icon ?? <Inbox className="size-5" />}
      </span>
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-bold">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export default EmptyState;
