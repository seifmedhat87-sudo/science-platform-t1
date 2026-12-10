import type { Metadata } from "next";
import Link from "next/link";
import { Film, Volume2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatClock } from "@/lib/utils";
import { loadContent } from "@/lib/content/load";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "لوحات الشرح" };

export default async function WhiteboardIndexPage() {
  const content = loadContent();
  const byLesson = content.lessons.map((lesson) => ({
    lesson,
    timelines: content.timelines.filter((timeline) => timeline.lessonId === lesson.id),
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-extrabold">
          <Film className="size-5 text-primary" />
          لوحات الشرح
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{content.timelines.length} لوحة مرتبطة بأقسام الدروس.</p>
      </div>

      {content.timelines.length === 0 ? (
        <EmptyState icon={<Film className="size-5" />} title="لا توجد لوحات" description="تُقرأ من content/whiteboard-videos/." />
      ) : (
        <div className="space-y-4">
          {byLesson
            .filter((group) => group.timelines.length > 0)
            .map((group) => (
              <Card key={group.lesson.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{group.lesson.title}</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2 sm:grid-cols-2">
                  {group.timelines.map((timeline) => (
                    <Link
                      key={timeline.videoId}
                      href={`/student/whiteboard/${timeline.videoId}`}
                      className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors hover:border-primary/40 hover:bg-primary/5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{timeline.title}</span>
                        <span className="num text-[10px] text-muted-foreground">
                          {timeline.sectionId} · {formatClock(timeline.estimatedDuration)} · {timeline.timeline.length} حدثًا
                        </span>
                      </span>
                      <span className="flex items-center gap-1">
                        {timeline.audioFile ? <Volume2 className="size-3.5 text-muted-foreground" /> : null}
                        <Badge variant="outline" className="text-[10px]">{timeline.boardStyle}</Badge>
                      </span>
                    </Link>
                  ))}
                </CardContent>
              </Card>
            ))}
        </div>
      )}
    </div>
  );
}
