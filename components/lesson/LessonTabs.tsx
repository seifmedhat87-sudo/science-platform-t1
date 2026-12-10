"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Film,
  FlaskConical,
  ImageIcon,
  Info,
  ListChecks,
  NotebookText,
  TriangleAlert,
} from "lucide-react";

import { ExperimentCard } from "@/components/experiments/ExperimentCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Experiment } from "@/lib/experiments/types";
import type { Exam, Figure, Lesson, Question, Section } from "@/lib/content/types";

const kindLabel: Record<Section["kind"], string> = {
  explanation: "شرح",
  experiment: "تجربة",
  summary: "ملخص",
  exercise: "تمارين",
};

const kindIcon: Record<Section["kind"], React.ComponentType<{ className?: string }>> = {
  explanation: BookOpen,
  experiment: FlaskConical,
  summary: NotebookText,
  exercise: ListChecks,
};

interface LessonTabsProps {
  lesson: Lesson;
  sections: Section[];
  experiments: Experiment[];
  questions: Question[];
  exams: Exam[];
  figures: Figure[];
}

export function LessonTabs({ lesson, sections, experiments, questions, exams, figures }: LessonTabsProps) {
  const figureFor = (section: Section) =>
    figures.find(
      (figure) =>
        (section.diagram?.figureId && (figure.bookLabel.includes(section.diagram.figureId) || figure.figureId === section.diagram.figureId)) ||
        figure.sectionId === section.id,
    );

  const sectionExam = (section: Section) => exams.find((exam) => exam.sectionIds.includes(section.id));

  return (
    <Tabs defaultValue="sections">
      <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
        <TabsTrigger value="sections">الأقسام ({sections.length})</TabsTrigger>
        <TabsTrigger value="experiments">التجارب ({experiments.length})</TabsTrigger>
        <TabsTrigger value="questions">الأسئلة ({questions.length})</TabsTrigger>
        <TabsTrigger value="summary">الملخص</TabsTrigger>
      </TabsList>

      <TabsContent value="sections">
        {sections.length === 0 ? (
          <EmptyState title="لا توجد أقسام" description="أقسام الدرس تُقرأ من content/lessons." />
        ) : (
          <ol className="space-y-3">
            {sections.map((section, index) => {
              const Icon = kindIcon[section.kind];
              const figure = figureFor(section);
              return (
                <li key={section.id}>
                  <Card>
                    <CardContent className="space-y-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                              <Icon className="size-3.5 text-muted-foreground" />
                              {section.title}
                              <Badge variant="secondary" className="text-[10px]">
                                {kindLabel[section.kind]}
                              </Badge>
                            </p>
                            <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                              <span className="num">ص {section.pageRef ?? "—"}</span>
                              <span className="num">{section.durationMinutes} د</span>
                              <span className="num">{section.steps.length} خطوة</span>
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {section.videoId ? (
                            <Button asChild size="sm" variant="outline">
                              <Link href={`/student/whiteboard/${section.videoId}`}>
                                <Film className="size-4" />
                                شاهد اللوحة
                              </Link>
                            </Button>
                          ) : null}
                          {sectionExam(section) ? (
                            <Button asChild size="sm" variant="ghost">
                              <Link href={`/student/quiz/${sectionExam(section)!.id}`}>
                                <ClipboardList className="size-4" />
                                اختبار القسم
                              </Link>
                            </Button>
                          ) : null}
                        </div>
                      </div>

                      {section.objective ? (
                        <p className="rounded-lg bg-muted/50 p-2 text-[12px] leading-relaxed">
                          <span className="font-semibold">الهدف: </span>
                          {section.objective}
                        </p>
                      ) : null}

                      {section.steps.length > 0 ? (
                        <ol className="space-y-2">
                          {section.steps.map((step) => (
                            <li key={step.id} className="rounded-lg border-s-2 border-primary/30 ps-3">
                              <p className="text-[12px] font-semibold">
                                {step.title}
                                {step.pageRef ? <span className="num ms-1 text-[10px] font-normal text-muted-foreground">(ص {step.pageRef})</span> : null}
                              </p>
                              <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">{step.body}</p>
                            </li>
                          ))}
                        </ol>
                      ) : null}

                      {section.examples.length > 0 ? (
                        <div className="space-y-1">
                          <p className="text-[11px] font-semibold text-muted-foreground">أمثلة مطبوعة</p>
                          <ul className="list-disc space-y-1 ps-5 text-[12px] text-muted-foreground">
                            {section.examples.map((example, exampleIndex) => (
                              <li key={exampleIndex}>
                                {example.text}
                                {example.pageRef ? <span className="num"> (ص {example.pageRef})</span> : null}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {section.diagram ? (
                        <div className="rounded-xl border bg-muted/20 p-3">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold">
                            <ImageIcon className="size-3.5 text-primary" />
                            {figure?.bookLabel ?? "شكل مطبوع"}
                            {section.diagram.title ? ` — ${section.diagram.title}` : ""}
                            {section.diagram.pageRef ? <span className="num text-muted-foreground">(ص {section.diagram.pageRef})</span> : null}
                          </p>
                          {figure?.svg ? (
                            <img src={figure.svg} alt={section.diagram.title} className="mx-auto mt-2 max-h-56 w-auto" />
                          ) : null}
                          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                            {figure?.description || section.diagram.description}
                          </p>
                          {section.diagram.labels.length > 0 ? (
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              الوسوم: {section.diagram.labels.join(" · ")}
                            </p>
                          ) : null}
                          {figure?.needsTeacherReview ? (
                            <Badge variant="warning" className="mt-2 gap-1 text-[10px]">
                              <TriangleAlert className="size-3" />
                              يحتاج مراجعة المعلم
                            </Badge>
                          ) : null}
                        </div>
                      ) : null}

                      {section.commonError ? (
                        <div className="rounded-xl border border-warning/40 bg-warning/5 p-3 text-[12px]">
                          <p className="flex items-center gap-1.5 font-semibold">
                            <Info className="size-3.5 text-warning" />
                            خطأ شائع
                          </p>
                          <p className="mt-1 text-muted-foreground">
                            <span className="font-semibold">يظن الطالب: </span>
                            {section.commonError.wrong}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-semibold">الصواب: </span>
                            {section.commonError.right}
                          </p>
                          {section.commonError.why ? (
                            <p className="mt-1 text-[11px] text-muted-foreground">{section.commonError.why}</p>
                          ) : null}
                        </div>
                      ) : null}

                      {section.examPoint ? (
                        <p className="rounded-lg border-s-2 border-accent ps-3 text-[12px] leading-relaxed">
                          <span className="font-semibold">نقطة امتحان: </span>
                          {section.examPoint}
                        </p>
                      ) : null}
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ol>
        )}
      </TabsContent>

      <TabsContent value="experiments">
        {experiments.length === 0 ? (
          <EmptyState
            icon={<FlaskConical className="size-5" />}
            title="لا توجد تجارب مرتبطة بهذا الدرس"
            description="التجارب تُربط من content/experiments.json عبر lessonId."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {experiments.map((experiment) => (
              <ExperimentCard key={experiment.id} experiment={experiment} />
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="questions">
        {questions.length === 0 ? (
          <EmptyState icon={<ClipboardList className="size-5" />} title="لا توجد أسئلة" description="الأسئلة تُقرأ من content/questions.json." />
        ) : (
          <div className="space-y-3">
            {exams.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {exams.map((exam) => (
                  <Button key={exam.id} asChild size="sm" variant="outline">
                    <Link href={`/student/quiz/${exam.id}`}>
                      <ClipboardList className="size-4" />
                      {exam.title}
                      <ArrowLeft className="size-4" />
                    </Link>
                  </Button>
                ))}
              </div>
            ) : null}
            <ol className="space-y-2">
              {questions.slice(0, 30).map((question, index) => (
                <li key={question.id} className="rounded-lg border p-3 text-sm">
                  <p className="font-semibold">
                    {index + 1}. {question.prompt}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="num">ص {question.pageRef ?? "—"}</span>
                    <span>{question.type}</span>
                    {question.skill ? <span>{question.skill}</span> : null}
                    <span>{question.difficulty}</span>
                    {question.needsTeacherReview ? (
                      <Badge variant="warning" className="text-[10px]">
                        يحتاج مراجعة المعلم
                      </Badge>
                    ) : null}
                  </p>
                </li>
              ))}
            </ol>
            {questions.length > 30 ? (
              <p className="text-[11px] text-muted-foreground">تُعرض أول 30 سؤالًا من {questions.length}؛ الاختبارات تغطي الباقي.</p>
            ) : null}
          </div>
        )}
      </TabsContent>

      <TabsContent value="summary">
        <Card>
          <CardContent className="space-y-3 p-4 text-sm leading-relaxed">
            {lesson.summaryMustMemorize.length === 0 && lesson.summaryMustUnderstand.length === 0 ? (
              <span className="text-muted-foreground">لا يوجد ملخص مطبوع لهذا الدرس.</span>
            ) : (
              <>
                {lesson.summaryMustMemorize.length > 0 ? (
                  <div>
                    <p className="text-xs font-semibold text-primary">يُحفظ</p>
                    <ul className="mt-1 list-disc space-y-1 ps-5 text-[13px]">
                      {lesson.summaryMustMemorize.map((line, index) => (
                        <li key={index}>{line}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {lesson.summaryMustUnderstand.length > 0 ? (
                  <div>
                    <p className="text-xs font-semibold text-primary">يُفهم</p>
                    <ul className="mt-1 list-disc space-y-1 ps-5 text-[13px]">
                      {lesson.summaryMustUnderstand.map((line, index) => (
                        <li key={index}>{line}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

export default LessonTabs;
