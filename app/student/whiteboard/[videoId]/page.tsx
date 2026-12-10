import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Film } from "lucide-react";

import { ContentPending } from "@/components/shared/ContentPending";
import { WhiteboardScreen } from "@/components/whiteboard/WhiteboardScreen";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SAMPLE_NOT_CONTENT_TIMELINE, SAMPLE_VIDEO_ID } from "@/lib/content";
import { findTimelineIn, loadContent } from "@/lib/content/load";

export const dynamicParams = false;

export function generateStaticParams() {
  const content = loadContent();
  return [...content.timelines.map((timeline) => ({ videoId: timeline.videoId })), { videoId: SAMPLE_VIDEO_ID }];
}

export const metadata: Metadata = {
  title: "لوحة الشرح",
};

export default async function WhiteboardPage({ params }: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await params;
  const decoded = decodeURIComponent(videoId);
  const isSample = decoded === SAMPLE_VIDEO_ID;
  const content = loadContent();
  const timeline = isSample ? SAMPLE_NOT_CONTENT_TIMELINE : findTimelineIn(content, decoded);

  if (!timeline) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student">
            <ArrowLeft className="size-4" />
            رجوع
          </Link>
        </Button>
        <ContentPending
          title="فيديو اللوحة غير موجود"
          description={`لا يوجد تايم لاين بالمعرّف "${decoded}". يُقرأ من content/whiteboard-videos/ تلقائيًا.`}
          expected={[
            { path: "videoId", shape: "معرّف الفيديو المطابق لـ Section.videoId" },
            { path: "lessonId / sectionId", shape: "ربط الدرس والقسم" },
            { path: "title / learningGoal", shape: "عنوان اللوحة وهدف التعلّم من الكتاب" },
            { path: "estimatedDuration", shape: "المدة بالثواني" },
            { path: "audioFile", shape: "مسار MP3 في /public/audio" },
            { path: "boardStyle", shape: "paper | grid | chalk | dark" },
            { path: "timeline[]", shape: "أحداث: write_text, draw_shape, draw_arrow, highlight, erase, zoom, show_image, show_experiment_step, show_question, pause_for_thinking, show_result, compare, label, draw_table, reveal_answer" },
          ]}
        />
        <Button asChild variant="outline">
          <Link href={`/student/whiteboard/${SAMPLE_VIDEO_ID}`}>
            <Film className="size-4" />
            معاينة المشغّل بالعينة
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <WhiteboardScreen timeline={timeline} isSample={isSample} />
    </Suspense>
  );
}
