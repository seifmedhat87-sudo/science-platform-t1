"use client";

import Link from "next/link";
import { ArrowLeft, FlaskConical, ListOrdered, ShieldAlert, Wrench } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { Experiment } from "@/lib/experiments/types";

interface ExperimentCardProps {
  experiment: Experiment;
  href?: string;
  progressPercent?: number;
  className?: string;
}

export function ExperimentCard({ experiment, href, progressPercent = 0, className }: ExperimentCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader>
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
            <FlaskConical className="size-4" />
          </span>
          <Badge variant={experiment.safetyLevel === "high" ? "destructive" : experiment.safetyLevel === "medium" ? "warning" : "success"}>
            <ShieldAlert className="size-3" />
            {experiment.safetyLevel === "high" ? "خطر مرتفع" : experiment.safetyLevel === "medium" ? "خطر متوسط" : "خطر منخفض"}
          </Badge>
        </div>
        <CardTitle className="leading-relaxed">{experiment.title}</CardTitle>
        <CardDescription className="line-clamp-2">{experiment.goal}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto space-y-3">
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <ListOrdered className="size-3.5" />
            {experiment.steps.length} خطوات
          </span>
          <span className="inline-flex items-center gap-1">
            <Wrench className="size-3.5" />
            {experiment.tools.length} أدوات
          </span>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>تقدّمك</span>
            <span className="num">{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} />
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full" variant={progressPercent > 0 ? "default" : "outline"}>
          <Link href={href ?? `/student/experiments/${experiment.id}`}>
            {progressPercent > 0 ? "متابعة التجربة" : "ابدأ التجربة"}
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default ExperimentCard;
