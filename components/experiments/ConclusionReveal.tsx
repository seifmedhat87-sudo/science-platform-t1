"use client";

import { Award, Eye, FlaskConical, Lock, RefreshCw, Target } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { ObservationScore, StepOrderScore, ToolSelectionScore } from "@/lib/experiments/scoring";
import type { ExperimentScoreBreakdown } from "@/lib/experiments/types";

export interface ExperimentResult {
  breakdown: ExperimentScoreBreakdown;
  step: StepOrderScore;
  tools: ToolSelectionScore;
  observation: ObservationScore;
  attemptNumber: number;
}

interface ConclusionRevealProps {
  conclusion: string;
  result: ExperimentResult | null;
  attempts: number;
  onRetry: () => void;
  className?: string;
}

function Metric({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="num text-muted-foreground">{Math.round(value * 100)}%</span>
      </div>
      <Progress value={value * 100} />
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}

export function ConclusionReveal({ conclusion, result, attempts, onRetry, className }: ConclusionRevealProps) {
  if (!result) {
    return (
      <Card className={cn("border-dashed", className)}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-muted-foreground">
            <Lock className="size-4" />
            الاستنتاج مغلق
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            يُكشف الاستنتاج بعد إرسال محاولة واحدة على الأقل: أدوات، ترتيب خطوات، وملاحظة مكتوبة.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(result.breakdown.passed ? "border-success/40" : "border-warning/50", className)}>
      <CardHeader className="gap-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Award className="size-4 text-primary" />
            نتيجة المحاولة {result.attemptNumber}
          </CardTitle>
          <Badge variant={result.breakdown.passed ? "success" : "warning"} className="num">
            {result.breakdown.totalPercent}%
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {result.breakdown.passed ? "أتممت التجربة بنجاح." : "راجع الملاحظات وأعد المحاولة."} عدد المحاولات: {attempts}.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Metric
            label="ترتيب الخطوات"
            value={result.step.ratio}
            hint={`${result.step.correctPositions} من ${result.step.total} في مكانها`}
          />
          <Metric
            label="اختيار الأدوات"
            value={result.tools.ratio}
            hint={result.tools.missing.length === 0 ? "كل الأدوات المطلوبة" : `ناقص ${result.tools.missing.length}`}
          />
          <Metric
            label="الملاحظة"
            value={result.observation.ratio}
            hint={`${result.observation.matchedKeywords.length} عناصر متطابقة`}
          />
        </div>

        <Alert variant="success">
          <FlaskConical />
          <AlertTitle>الاستنتاج</AlertTitle>
          <AlertDescription>{conclusion}</AlertDescription>
        </Alert>

        {result.observation.missingKeywords.length > 0 ? (
          <Alert variant="muted">
            <Eye />
            <AlertTitle className="gap-1 text-xs">
              <Target className="size-3.5" />
              ما زال ينقص ملاحظتك
            </AlertTitle>
            <AlertDescription>
              <div className="flex flex-wrap gap-1">
                {result.observation.missingKeywords.slice(0, 8).map((keyword) => (
                  <span key={keyword} className="rounded bg-muted px-1.5 py-0.5 text-[11px]">
                    {keyword}
                  </span>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        ) : null}

        <Button variant="outline" onClick={onRetry} className="w-full sm:w-auto">
          <RefreshCw className="size-4" />
          أعد المحاولة
        </Button>
      </CardContent>
    </Card>
  );
}

export default ConclusionReveal;
