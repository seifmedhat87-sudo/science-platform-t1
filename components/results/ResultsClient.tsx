"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";

import { ResultsView } from "@/components/results/ResultsView";
import type { Question } from "@/lib/content/types";
import type { ReviewableLesson } from "@/lib/learning/types";

interface ResultsClientProps {
  questions: Question[];
  lessons: ReviewableLesson[];
  fallbackTitle: string;
  passingPercent: number;
  sampleAttemptId: string;
  sampleQuestion: Question;
}

/**
 * Reads the attempt id from `?attempt=` so the results page stays a single
 * pre-rendered route (required by the static export used for hosting).
 */
export function ResultsClient({
  questions,
  lessons,
  fallbackTitle,
  passingPercent,
  sampleAttemptId,
  sampleQuestion,
}: ResultsClientProps) {
  const searchParams = useSearchParams();
  const attemptId = searchParams.get("attempt") ?? sampleAttemptId;
  const isSample = attemptId === sampleAttemptId;

  return (
    <ResultsView
      attemptId={attemptId}
      questions={isSample ? [sampleQuestion] : questions}
      lessons={lessons}
      fallbackTitle={fallbackTitle}
      passingPercent={passingPercent}
    />
  );
}
