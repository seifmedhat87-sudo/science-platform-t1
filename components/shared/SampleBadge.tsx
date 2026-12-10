import { FlaskConical } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function SampleBadge({ className }: { className?: string }) {
  return (
    <Badge variant="warning" className={cn("gap-1", className)}>
      <FlaskConical className="size-3" />
      SAMPLE_NOT_CONTENT
    </Badge>
  );
}

export default SampleBadge;
