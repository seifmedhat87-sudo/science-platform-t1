"use client";

import Link from "next/link";
import { ArrowLeft, Film } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { WhiteboardPlayer } from "@/components/whiteboard/WhiteboardPlayer";
import type { Experiment } from "@/lib/experiments/types";
import type { WhiteboardTimeline } from "@/lib/whiteboard/types";

interface ExperimentWhiteboardProps {
  experiment: Experiment;
  /** Loaded server-side from `content/whiteboard-videos/`; absent until the book arrives. */
  timeline?: WhiteboardTimeline | null;
}

export function ExperimentWhiteboard({ experiment, timeline }: ExperimentWhiteboardProps) {
  if (!timeline) {
    return (
      <Alert variant="muted">
        <Film />
        <AlertTitle>شرح اللوحة غير جاهز</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>
            لم يُنتج فيديو اللوحة لهذه التجربة بعد. يحتاج إلى نص التجربة من كتاب المصدر ثم تسجيل صوتي ثم تايم لاين.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/student/whiteboard/SAMPLE_NOT_CONTENT">
                معاينة المشغّل بالعينة
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
            <span className="self-center text-[11px]">
              المتوقع: <code className="num">experiment.videoId</code> يشير إلى <code className="num">whiteboardTimelines[].videoId</code>
            </span>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return <WhiteboardPlayer timeline={timeline} />;
}

export default ExperimentWhiteboard;
