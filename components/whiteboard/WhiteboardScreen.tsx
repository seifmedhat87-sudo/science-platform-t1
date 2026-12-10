"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Clock3, Info, ListTree } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SampleBadge } from "@/components/shared/SampleBadge";
import { formatClock } from "@/lib/utils";
import { getTimelineDuration, sortTimeline } from "@/lib/whiteboard/timeline";
import type { WhiteboardTimeline } from "@/lib/whiteboard/types";
import { WhiteboardPlayer } from "./WhiteboardPlayer";
import { eventColor, eventLabel } from "./TimelineRenderer";

interface WhiteboardScreenProps {
  timeline: WhiteboardTimeline;
  isSample?: boolean;
}

export function WhiteboardScreen({ timeline, isSample }: WhiteboardScreenProps) {
  const params = useSearchParams();
  const initialTime = Number(params.get("t") ?? "0");
  const autoPlay = params.get("autoplay") === "1";
  const duration = getTimelineDuration(timeline);
  const events = React.useMemo(() => sortTimeline(timeline.timeline), [timeline]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student">
            <ArrowRight className="size-4" />
            رجوع
          </Link>
        </Button>
        <div className="flex items-center gap-1.5">
          {isSample ? <SampleBadge /> : null}
          <Badge variant="outline" className="num gap-1">
            <Clock3 className="size-3" />
            {formatClock(duration)}
          </Badge>
          <Badge variant="outline" className="num">
            {events.length} حدثًا
          </Badge>
        </div>
      </div>

      {isSample ? (
        <Alert variant="warning">
          <Info />
          <AlertTitle>عرض تجريبي</AlertTitle>
          <AlertDescription>
            هذه لوحة عينة تستخدم كل أنواع الأحداث الخمسة عشر. كل نص فيها هو علامة <code className="num">SAMPLE_NOT_CONTENT</code> وليس محتوى علميًا.
          </AlertDescription>
        </Alert>
      ) : null}

      <WhiteboardPlayer timeline={timeline} initialTime={Number.isFinite(initialTime) ? initialTime : 0} autoPlay={autoPlay} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListTree className="size-4 text-primary" />
              أحداث اللوحة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-1.5 sm:grid-cols-2">
              {events.map((event) => (
                <li key={event.id} className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs">
                  <span className={`size-2 shrink-0 rounded-sm ${eventColor[event.type]}`} />
                  <span className="num w-10 shrink-0 text-muted-foreground">{formatClock(event.at)}</span>
                  <span className="flex-1 truncate">{event.label ?? eventLabel[event.type]}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {eventLabel[event.type]}
                  </Badge>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>تفاصيل المشغّل</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">هدف التعلّم:</span> {timeline.learningGoal}
            </p>
            <p>
              <span className="font-semibold text-foreground">الصوت:</span>{" "}
              {timeline.audioFile ? <code className="num">{timeline.audioFile}</code> : "لا يوجد تسجيل بعد"}
            </p>
            <p>
              <span className="font-semibold text-foreground">نمط اللوحة:</span> {timeline.boardStyle}
            </p>
            <p>
              <span className="font-semibold text-foreground">الاتجاه:</span> {timeline.direction ?? "rtl"}
            </p>
            <p className="leading-relaxed">
              التشغيل يوقف الصوت عند <code className="num">show_question</code> أو <code className="num">pause_for_thinking</code>، ويكمل من نفس اللحظة بعد الإجابة.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default WhiteboardScreen;
