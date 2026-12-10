import { existsSync, readdirSync, readFileSync } from "node:fs";
import { composeBoardTimeline } from "@/lib/whiteboard/compose";
import path from "node:path";

import type { Experiment, ResearchActivity } from "@/lib/experiments/types";
import type { TimelineEvent, WhiteboardTimeline } from "@/lib/whiteboard/types";
import {
  adaptAudioManifest,
  adaptExams,
  adaptExperiments,
  adaptFigures,
  adaptLessons,
  adaptQuestions,
  adaptReviewCards,
  adaptTimelines,
  adaptUnits,
  attachSectionDetails,
  attachSectionFigures,
  enrichTimelines,
} from "./adapters";
import type {
  AudioFile,
  Exam,
  ExperimentReviewCard,
  Figure,
  Lesson,
  Question,
  Section,
  Unit,
} from "./types";

/**
 * Server-only content loader.
 *
 * Reads exactly the package layout in `content/` (documented in
 * `content/SCHEMA.md`) and maps it through `lib/content/adapters.ts`. Nothing
 * here rewrites content: files stay the single source of truth.
 *
 * Every read is defensive. A missing file, malformed JSON, or a row without an
 * id yields an empty list plus a warning, so pages render an Arabic empty
 * state instead of failing.
 */

/**
 * Some figure SVGs are a numbered text list rather than a drawing. Mark them so
 * the board draws a flow from their own numbered lines instead of showing the list.
 */
function attachListFigures(timelines: { figure?: { svg: string | null; listLabels?: string[] } | null }[]): void {
  for (const timeline of timelines) {
    const svg = timeline.figure?.svg;
    if (!svg || !timeline.figure) continue;
    const relative = svg.slice(svg.indexOf("/figures/") + "/figures/".length);
    const file = path.join(FIGURES_ROOT, relative);
    if (!existsSync(file)) continue;
    const raw = readFileSync(file, "utf8");
    const texts = Array.from(raw.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)).map((match) =>
      match[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(),
    );
    const numbered: string[] = [];
    for (let index = 0; index < texts.length; index += 1) {
      const value = texts[index];
      const inline = /^(\d+)\s*(.+)$/.exec(value);
      if (inline && inline[2].trim().length > 2) {
        numbered.push(inline[2].trim());
        continue;
      }
      // Some SVGs put the number and its label in two separate <text> nodes.
      if (/^\d+$/.test(value)) {
        const next = texts[index + 1]?.trim() ?? "";
        if (next && !/^\d+$/.test(next)) {
          numbered.push(next);
          index += 1;
        }
      }
    }
    const clean = Array.from(new Set(numbered))
      .map((value) => value.replace(/^[\s،.:-]+|[\s،.:-]+$/g, ""))
      .filter((value) => value.length >= 4 && value.length <= 34 && !/[،.]/.test(value));
    if (clean.length >= 2) timeline.figure.listLabels = clean.slice(0, 3);
  }
}

export const CONTENT_ROOT = path.join(process.cwd(), "content");
export const AUDIO_ROOT = path.join(process.cwd(), "public", "audio");
export const FIGURES_ROOT = path.join(process.cwd(), "public", "figures");

export interface ContentWarning {
  file: string;
  message: string;
}

export interface ContentBundle {
  units: Unit[];
  lessons: Lesson[];
  sections: Section[];
  experiments: Experiment[];
  researchActivities: ResearchActivity[];
  questions: Question[];
  exams: Exam[];
  timelines: WhiteboardTimeline[];
  audioFiles: AudioFile[];
  figures: Figure[];
  reviewCards: ExperimentReviewCard[];
  warnings: ContentWarning[];
  counts: {
    units: number;
    lessons: number;
    sections: number;
    experiments: number;
    researchActivities: number;
    questions: number;
    exams: number;
    timelines: number;
    audioFiles: number;
    figures: number;
    reviewCards: number;
  };
}

function rel(file: string): string {
  return path.relative(process.cwd(), file) || file;
}

function readJson(file: string, warnings: ContentWarning[]): unknown {
  if (!existsSync(file)) {
    warnings.push({ file: rel(file), message: "الملف غير موجود" });
    return null;
  }
  try {
    return JSON.parse(readFileSync(file, "utf8")) as unknown;
  } catch (error) {
    warnings.push({
      file: rel(file),
      message: error instanceof Error ? `JSON غير صالح: ${error.message}` : "تعذر قراءة الملف",
    });
    return null;
  }
}

function jsonFilesIn(dir: string, warnings: ContentWarning[]): string[] {
  if (!existsSync(dir)) {
    warnings.push({ file: rel(dir), message: "المجلد غير موجود" });
    return [];
  }
  try {
    return readdirSync(dir)
      .filter((name) => name.endsWith(".json") && name !== "index.json")
      .sort()
      .map((name) => path.join(dir, name));
  } catch (error) {
    warnings.push({ file: rel(dir), message: error instanceof Error ? error.message : "تعذر قراءة المجلد" });
    return [];
  }
}

function uniqueById<T extends { id: string }>(rows: T[]): T[] {
  const map = new Map<string, T>();
  for (const row of rows) if (!map.has(row.id)) map.set(row.id, row);
  return Array.from(map.values());
}

function uniqueBy<T>(rows: T[], key: (row: T) => string): T[] {
  const map = new Map<string, T>();
  for (const row of rows) if (!map.has(key(row))) map.set(key(row), row);
  return Array.from(map.values());
}

/**
 * The content package names experiments by lesson file (`lesson-02`) while a
 * lesson's own id is the printed number (`2-1`). This maps one to the other.
 */
function lessonIdFromFileRef(ref: string, lessons: Lesson[]): string {
  const match = /^lesson-0*(\d+)$/.exec(ref);
  if (!match) return ref;
  const order = Number(match[1]);
  return lessons.find((lesson) => lesson.order === order)?.id ?? ref;
}

export function loadContent(): ContentBundle {
  const warnings: ContentWarning[] = [];

  /* units */
  const units = adaptUnits(readJson(path.join(CONTENT_ROOT, "units.json"), warnings));

  /* lessons: index.json first, then one file per lesson */
  const lessonFiles = [...jsonFilesIn(path.join(CONTENT_ROOT, "lessons"), warnings), path.join(CONTENT_ROOT, "lessons", "index.json")];
  const lessonRows: Lesson[] = [];
  const sectionRows: Section[] = [];
  const lessonQuestions: Question[] = [];
  for (const file of lessonFiles) {
    if (!existsSync(file)) continue;
    const base = path.basename(file, ".json");
    const adapted = adaptLessons(readJson(file, warnings), base === "index" ? undefined : base);
    lessonRows.push(...adapted.lessons);
    sectionRows.push(...adapted.sections);
    lessonQuestions.push(...adapted.questions);
  }
  const lessons = uniqueById(lessonRows).sort((a, b) => a.order - b.order);
  const sections = uniqueById(sectionRows).sort((a, b) => a.order - b.order);

  /* question bank */
  const bank = adaptQuestions(readJson(path.join(CONTENT_ROOT, "questions.json"), warnings));
  const questions = uniqueById([...lessonQuestions, ...bank]);

  /* experiments + research activities */
  const { experiments, researchActivities } = adaptExperiments(
    readJson(path.join(CONTENT_ROOT, "experiments.json"), warnings),
  );

  /* exams (groups: section quizzes, lesson exams, unit exam, mock, gifted…) */
  const examBundle = adaptExams(readJson(path.join(CONTENT_ROOT, "exams.json"), warnings));
  const exams = examBundle.exams;
  const examQuestions = uniqueById([...questions, ...examBundle.questions]);

  /* whiteboard timelines */
  const timelineFiles = [
    ...jsonFilesIn(path.join(CONTENT_ROOT, "whiteboard-videos"), warnings),
    path.join(CONTENT_ROOT, "whiteboard-videos", "index.json"),
  ];
  const timelineRows: WhiteboardTimeline[] = [];
  for (const file of timelineFiles) {
    if (!existsSync(file)) continue;
    const base = path.basename(file, ".json");
    timelineRows.push(...adaptTimelines(readJson(file, warnings), base === "index" ? undefined : base));
  }
  // The package ships two files per section: a short player cut and the full
  // timeline with the richer event set. Keep the fuller one.
  const richestFirst = [...timelineRows].sort((a, b) => b.timeline.length - a.timeline.length);
  const timelines = enrichTimelines(uniqueBy(richestFirst, (row) => row.videoId), examQuestions);

  /* figures */
  const figures = adaptFigures(readJson(path.join(FIGURES_ROOT, "figures.json"), warnings));
  attachSectionFigures(timelines, figures);
  attachListFigures(timelines);
  attachSectionDetails(timelines, sections);
  const scriptedTimelines = timelines.map((timeline) => composeBoardTimeline(timeline));

  /* review cards kept outside experiments.json */
  const reviewCards = adaptReviewCards(readJson(path.join(CONTENT_ROOT, "_review", "experiment-cards.json"), warnings));

  /* audio manifest written by the TTS pipeline */
  const audioFiles = adaptAudioManifest(readJson(path.join(AUDIO_ROOT, "audio-manifest.json"), warnings));

  /* ---------- cross-links ---------- */

  const lessonsById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const experimentBySection = new Map<string, Experiment>();
  for (const experiment of experiments) {
    if (experiment.sectionId && !experimentBySection.has(experiment.sectionId)) {
      experimentBySection.set(experiment.sectionId, experiment);
    }
  }
  const timelineBySection = new Map<string, WhiteboardTimeline>();
  for (const timeline of timelines) {
    if (timeline.sectionId && !timelineBySection.has(timeline.sectionId)) timelineBySection.set(timeline.sectionId, timeline);
  }

  const linkedLessons = lessons.map((lesson) => {
    const lessonExperiments = experiments.filter(
      (experiment) => lessonIdFromFileRef(experiment.lessonId, lessons) === lesson.id,
    );
    const lessonExams = exams.filter((exam) => exam.group === "lessonExams" && exam.title.includes(lesson.id));
    const unitId = lesson.unitId || (units.length === 1 ? units[0].id : "");
    return {
      ...lesson,
      unitId,
      experimentIds: Array.from(new Set([...lesson.experimentIds.map((id) => lessonIdFromFileRef(id, lessons)), ...lessonExperiments.map((experiment) => experiment.id)])),
      examId: lesson.examId ?? lessonExams[0]?.id ?? null,
    };
  });

  const linkedSections = sections.map((section) => {
    const timeline = timelineBySection.get(section.id);
    const experiment = experimentBySection.get(section.id);
    return {
      ...section,
      kind: experiment ? ("experiment" as const) : section.kind,
      videoId: section.videoId ?? timeline?.videoId ?? null,
      audioFileId: section.audioFileId ?? (timeline ? timeline.videoId : null),
    };
  });

  const linkedExperiments = experiments.map((experiment) => ({
    ...experiment,
    lessonId: lessonIdFromFileRef(experiment.lessonId, lessons),
    videoId: experiment.videoId ?? timelineBySection.get(experiment.sectionId ?? "")?.videoId ?? null,
  }));

  const linkedExams = exams.map((exam) => {
    const sectionIds = exam.sectionIds.length > 0 ? exam.sectionIds : Array.from(new Set(Array.from(exam.title.matchAll(/\d+-\d+-s\d+/g), (match) => match[0])));
    const lessonIds = exam.lessonIds.length > 0 ? exam.lessonIds : Array.from(new Set(Array.from(exam.title.matchAll(/(?:^|\s)(\d+-\d+)(?=\s|$)/g), (match) => match[1])));
    const missingQuestionIds = exam.questionIds.filter((id) => !examQuestions.some((question) => question.id === id));
    if (missingQuestionIds.length > 0) {
      warnings.push({
        file: `exams.json#${exam.id}`,
        message: `${missingQuestionIds.length} سؤالًا في الاختبار غير موجود في البنك`,
      });
    }
    return { ...exam, sectionIds, lessonIds };
  });

  const linkedUnits = units.map((unit) => {
    const unitLessons = linkedLessons.filter((lesson) => lesson.unitId === unit.id);
    return { ...unit, lessonIds: unit.lessonIds.length > 0 ? unit.lessonIds : unitLessons.map((lesson) => lesson.id) };
  });

  const bundle: ContentBundle = {
    units: linkedUnits,
    lessons: linkedLessons,
    sections: linkedSections,
    experiments: linkedExperiments,
    researchActivities,
    questions: examQuestions,
    exams: linkedExams,
    timelines: scriptedTimelines,
    audioFiles,
    figures,
    reviewCards,
    warnings,
    counts: {
      units: linkedUnits.length,
      lessons: linkedLessons.length,
      sections: linkedSections.length,
      experiments: linkedExperiments.length,
      researchActivities: researchActivities.length,
      questions: examQuestions.length,
      exams: linkedExams.length,
      timelines: timelines.length,
      audioFiles: audioFiles.length,
      figures: figures.length,
      reviewCards: reviewCards.length,
    },
  };
  return bundle;
}

/* ---------- lookups ---------- */

export function findLessonIn(bundle: ContentBundle, lessonId: string): Lesson | undefined {
  return bundle.lessons.find((lesson) => lesson.id === lessonId);
}

export function findTimelineIn(bundle: ContentBundle, videoId: string): WhiteboardTimeline | undefined {
  return bundle.timelines.find((timeline) => timeline.videoId === videoId);
}

export function findExperimentIn(bundle: ContentBundle, experimentId: string): Experiment | undefined {
  return bundle.experiments.find((experiment) => experiment.id === experimentId);
}

export function findExamIn(bundle: ContentBundle, examId: string): Exam | undefined {
  return bundle.exams.find((exam) => exam.id === examId);
}

export function findUnitIn(bundle: ContentBundle, unitId: string): Unit | undefined {
  return bundle.units.find((unit) => unit.id === unitId);
}

export function sectionsForLesson(bundle: ContentBundle, lessonId: string): Section[] {
  return bundle.sections.filter((section) => section.lessonId === lessonId).sort((a, b) => a.order - b.order);
}

export function timelinesForLesson(bundle: ContentBundle, lessonId: string): WhiteboardTimeline[] {
  return bundle.timelines.filter((timeline) => timeline.lessonId === lessonId);
}

export function examsForLesson(bundle: ContentBundle, lessonId: string): Exam[] {
  return bundle.exams.filter((exam) => exam.lessonIds.includes(lessonId));
}

export function questionsForExam(bundle: ContentBundle, exam: Exam): Question[] {
  const map = new Map(bundle.questions.map((question) => [question.id, question]));
  return exam.questionIds.map((id) => map.get(id)).filter((question): question is Question => Boolean(question));
}

export function questionsForLesson(bundle: ContentBundle, lessonId: string): Question[] {
  return bundle.questions.filter((question) => question.lessonId === lessonId);
}

export function figureForSection(bundle: ContentBundle, section: Section): Figure | undefined {
  const diagram = section.diagram;
  if (!diagram) return undefined;
  const byFigureId = bundle.figures.find(
    (figure) =>
      figure.figureId === diagram.figureId ||
      figure.bookLabel.includes(diagram.figureId ?? "___") ||
      figure.sectionId === section.id,
  );
  return byFigureId ?? bundle.figures.find((figure) => figure.sectionId === section.id);
}

export function figuresForSection(bundle: ContentBundle, sectionId: string): Figure[] {
  return bundle.figures.filter((figure) => figure.sectionId === sectionId);
}

export function contentIsEmpty(bundle: ContentBundle): boolean {
  return bundle.lessons.length === 0 && bundle.experiments.length === 0 && bundle.questions.length === 0;
}

/** Every printed question the board shows, so the player can label the pause. */
export function timelineEvents(bundle: ContentBundle, videoId: string): TimelineEvent[] {
  return findTimelineIn(bundle, videoId)?.timeline ?? [];
}
