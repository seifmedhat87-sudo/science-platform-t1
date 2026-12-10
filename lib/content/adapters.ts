/**
 * Adapters: the content package's own field names → the platform's types.
 *
 * The files under `content/` are the single source of truth and are never
 * rewritten. This module only reads them. Every function is defensive: a
 * missing field, a null, or a wrong type yields an empty value instead of an
 * exception, so a page can still render and show its Arabic empty state.
 *
 * The shapes are documented in `content/SCHEMA.md`.
 */
import type {
  CommonError,
  ContentStatus,
  Difficulty,
  Exam,
  ExamKind,
  ExperimentReviewCard,
  Figure,
  Flashcard,
  KeyTerm,
  Lesson,
  LessonStep,
  PageRange,
  Question,
  QuestionType,
  Section,
  SectionDiagram,
  SectionExample,
  SectionKind,
  SourceRef,
  TeacherReviewItem,
  Unit,
} from "./types";
import { PENDING_SOURCE } from "./types";
import type {
  Experiment,
  ExperimentStep,
  ExperimentTool,
  ResearchActivity,
  SafetyLevel,
} from "@/lib/experiments/types";
import type { BoardStyle, TimelineEvent, WhiteboardTimeline } from "@/lib/whiteboard/types";

/** Prefix for public asset URLs when the site is built under a base path (static export). */
const ASSET_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function publicAsset(pathOrUrl: string, folder: string): string {
  const raw = pathOrUrl.startsWith("/") ? pathOrUrl : `/${folder}/${pathOrUrl.replace(/^\.?\//, "")}`;
  return ASSET_BASE && !raw.startsWith(ASSET_BASE) ? `${ASSET_BASE}${raw}` : raw;
}


/* ---------- primitives ---------- */

export function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

export function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

export function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function asStringArray(value: unknown): string[] {
  return asArray(value)
    .map((item) => (typeof item === "string" ? item : asRecord(item) ? asString((item as Record<string, unknown>).text) : ""))
    .filter((item) => item !== "");
}

/** First array found under one of `keys`, or the value itself when it is one. */
export function pickArray(raw: unknown, keys: string[]): unknown[] {
  if (Array.isArray(raw)) return raw;
  const record = asRecord(raw);
  if (!record) return [];
  for (const key of keys) if (Array.isArray(record[key])) return record[key] as unknown[];
  return [];
}

/** Rows of a single object, or of `raw[key]`, or of an array. */
export function pickRows(raw: unknown, keys: string[]): Record<string, unknown>[] {
  const list = Array.isArray(raw) ? raw : pickArray(raw, keys);
  return list.map(asRecord).filter((row): row is Record<string, unknown> => row !== null);
}

export function pageRefOf(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  return null;
}

export function normalizeStatus(raw: unknown): ContentStatus {
  return raw === "published" || raw === "in_review" || raw === "draft" ? raw : "pending_book";
}

/** SourceRef from the content's own `source` field (string or object). */
export function normalizeSource(raw: unknown, pageRef?: string | null): SourceRef {
  const record = asRecord(raw);
  if (record) {
    return {
      page: typeof record.page === "number" ? record.page : pageRef ? asNumber(pageRef, 0) || null : null,
      locator: typeof record.locator === "string" ? record.locator : null,
      edition: typeof record.edition === "string" ? record.edition : null,
      verification: record.verification === "verified" ? "verified" : "pending_book",
      verifiedBy: typeof record.verifiedBy === "string" ? record.verifiedBy : null,
      verifiedAt: typeof record.verifiedAt === "string" ? record.verifiedAt : null,
    };
  }
  const page = pageRef ? Number.parseInt(pageRef, 10) : Number.NaN;
  return {
    ...PENDING_SOURCE,
    page: Number.isFinite(page) ? page : null,
    locator: typeof raw === "string" && raw.trim() !== "" ? raw.trim() : null,
  };
}

const EPOCH = new Date(0).toISOString();

function meta(raw: Record<string, unknown>, pageRef?: string | null) {
  return {
    status: normalizeStatus(raw.status),
    source: normalizeSource(raw.source, pageRef),
    updatedAt: asString(raw.updatedAt, EPOCH),
  };
}

function uniqueById<T extends { id: string }>(rows: T[]): T[] {
  const map = new Map<string, T>();
  for (const row of rows) if (!map.has(row.id)) map.set(row.id, row);
  return Array.from(map.values());
}

/* ---------- units ---------- */

export function adaptUnits(raw: unknown): Unit[] {
  return pickRows(raw, ["units", "items"])
    .map((row, index) => ({
      id: asString(row.id ?? row.unitId, `unit-${index + 1}`),
      title: asString(row.title),
      description: asString(row.description),
      order: asNumber(row.order, index + 1),
      grade: asString(row.grade),
      term: asString(row.term) === "second" ? ("second" as const) : ("first" as const),
      lessonIds: asArray(row.lessons).length > 0 ? asStringArray(asArray(row.lessons).map((item) => (asRecord(item) ? (item as Record<string, unknown>).id : item))) : asStringArray(row.lessonIds),
      ...meta(row),
    }))
    .filter((unit) => unit.id !== "");
}

/* ---------- lessons, sections, steps ---------- */

function adaptStep(raw: unknown, sectionId: string, index: number): LessonStep | null {
  const row = asRecord(raw);
  if (!row) return null;
  return {
    id: asString(row.id, `${sectionId}-st${index + 1}`),
    order: asNumber(row.order, index + 1),
    title: asString(row.title ?? row.name),
    body: asString(row.explain ?? row.body ?? row.text),
    pageRef: pageRefOf(row.pageRef),
  };
}

function adaptDiagram(raw: unknown): SectionDiagram | null {
  const row = asRecord(raw);
  if (!row) return null;
  const labels = asStringArray(row.labels);
  const description = asString(row.description);
  if (!asString(row.figureId) && !description && labels.length === 0) return null;
  return {
    figureId: pageRefOf(row.figureId),
    title: asString(row.title),
    description,
    labels,
    pageRef: pageRefOf(row.pageRef),
  };
}

function adaptCommonError(raw: unknown): CommonError | null {
  const row = asRecord(raw);
  if (!row) return null;
  const wrong = asString(row.wrong);
  const right = asString(row.right);
  if (!wrong && !right) return null;
  return { wrong, right, why: asString(row.why) };
}

function adaptSectionKind(raw: Record<string, unknown>, index: number): SectionKind {
  const kind = asString(raw.kind ?? raw.type);
  if (kind === "experiment" || kind === "summary" || kind === "exercise" || kind === "explanation") return kind;
  if (asRecord(raw.experimentCard)) return "experiment";
  if (index === 0) return "explanation";
  return "explanation";
}

function adaptSection(raw: unknown, lessonId: string, index: number): { section: Section; questions: Question[] } | null {
  const row = asRecord(raw);
  if (!row) return null;
  const id = asString(row.sectionId ?? row.id, `${lessonId}-s${index + 1}`);
  const pageRef = pageRefOf(row.pageRef);
  const steps = asArray(row.steps)
    .map((step, stepIndex) => adaptStep(step, id, stepIndex))
    .filter((step): step is LessonStep => step !== null);
  const examples: SectionExample[] = asArray(row.examples)
    .map((example) => asRecord(example))
    .filter((example): example is Record<string, unknown> => example !== null)
    .map((example) => ({ text: asString(example.text), pageRef: pageRefOf(example.pageRef) }));
  const questions = adaptQuestions(row.interactiveQuestions, { lessonId, sectionId: id, pageRef });
  const section: Section = {
    id,
    lessonId,
    title: asString(row.title),
    order: asNumber(row.order, index + 1),
    kind: adaptSectionKind(row, index),
    pageRef,
    durationMinutes: asNumber(row.durationMinutes),
    objective: asString(row.objective),
    opener: asString(row.opener),
    steps,
    examples,
    diagram: adaptDiagram(row.diagram),
    commonError: adaptCommonError(row.commonError),
    examPoint: asString(row.examPoint),
    videoId: asString(row.videoId) || null,
    audioFileId: asString(row.audioFileId) || null,
    ...meta(row, pageRef),
  };
  return { section, questions };
}

function adaptTeacherReview(raw: unknown, lessonId: string): TeacherReviewItem[] {
  return asArray(raw)
    .map((item, index): TeacherReviewItem | null => {
      const row = asRecord(item);
      if (row) {
        const text = asString(row.text ?? row.note ?? row.issue);
        if (!text) return null;
        return {
          id: asString(row.id, `${lessonId}-review-${index + 1}`),
          text,
          lessonId: asString(row.lessonId, lessonId),
          sectionId: asString(row.sectionId) || null,
          pageRef: pageRefOf(row.pageRef ?? row.page),
        } satisfies TeacherReviewItem;
      }
      const text = asString(item);
      return text
        ? { id: `${lessonId}-review-${index + 1}`, text, lessonId, sectionId: null, pageRef: null }
        : null;
    })
    .filter((item): item is TeacherReviewItem => item !== null);
}

function adaptKeyTerms(raw: unknown): KeyTerm[] {
  return asArray(raw)
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => item !== null)
    .map((item) => ({
      term: asString(item.term),
      definition: asString(item.definition),
      pageRef: pageRefOf(item.pageRef),
    }))
    .filter((item) => item.term !== "");
}

function adaptFlashcards(raw: unknown, lessonId: string): Flashcard[] {
  return asArray(raw)
    .map((item, index) => {
      const row = asRecord(item);
      if (!row) return null;
      const front = asString(row.front ?? row.question);
      const back = asString(row.back ?? row.answer);
      if (!front) return null;
      return {
        id: asString(row.id, `${lessonId}-card-${index + 1}`),
        front,
        back,
        pageRef: pageRefOf(row.pageRef),
      } satisfies Flashcard;
    })
    .filter((card): card is Flashcard => card !== null);
}

function adaptPageRange(raw: unknown): PageRange | null {
  const row = asRecord(raw);
  if (!row) {
    const single = asNumber(raw, 0);
    return single > 0 ? { from: single, to: single } : null;
  }
  const from = asNumber(row.from, 0) || null;
  const to = asNumber(row.to, 0) || null;
  return from === null && to === null ? null : { from, to };
}

export function adaptLessons(
  raw: unknown,
  fileBase?: string,
): { lessons: Lesson[]; sections: Section[]; questions: Question[] } {
  const rows = Array.isArray(raw)
    ? pickRows(raw, [])
    : (() => {
        const record = asRecord(raw);
        if (!record) return [];
        if (Array.isArray(record.lessons)) return pickRows(record.lessons, []);
        if (Array.isArray(record.sections) || record.lessonId || record.title) return [record];
        return Object.values(record)
          .map(asRecord)
          .filter((item): item is Record<string, unknown> => item !== null && Boolean(item.title));
      })();

  const lessons: Lesson[] = [];
  const sections: Section[] = [];
  const questions: Question[] = [];

  rows.forEach((row, index) => {
    const id = asString(row.lessonId ?? row.id, fileBase ?? `lesson-${index + 1}`);
    if (!id) return;
    const sectionRows = asArray(row.sections);
    const adaptedSections = sectionRows
      .map((section, sectionIndex) => adaptSection(section, id, sectionIndex))
      .filter((entry): entry is { section: Section; questions: Question[] } => entry !== null);
    const sectionList = adaptedSections.map((entry) => entry.section);
    const sectionQuestions = adaptedSections.flatMap((entry) => entry.questions);
    const ownQuestions = adaptQuestions(row.questions, { lessonId: id });
    const summary = asRecord(row.summary);
    const learningGoals = asArray(row.learningObjectives).length > 0 ? asStringArray(row.learningObjectives) : asStringArray(row.learningGoals);

    lessons.push({
      id,
      unitId: asString(row.unitId ?? row.unit),
      title: asString(row.title),
      summary: asString(row.description ?? row.summaryText),
      order: asNumber(row.order, index + 1),
      estimatedMinutes: asNumber(row.estimatedMinutes),
      pageRange: adaptPageRange(row.pageRange),
      learningGoals,
      keyTerms: adaptKeyTerms(row.keyTerms),
      summaryMustMemorize: asStringArray(summary?.mustMemorize),
      summaryMustUnderstand: asStringArray(summary?.mustUnderstand),
      flashcards: adaptFlashcards(row.flashcards, id),
      teacherReview: adaptTeacherReview(row.teacherReview, id),
      sectionIds: sectionList.map((section) => section.id),
      experimentIds: asStringArray(asArray(row.experiments).map((item) => (asRecord(item) ? (item as Record<string, unknown>).id : item))).concat(asStringArray(row.experimentIds)),
      examId: asString(row.examId) || null,
      ...meta(row),
    });
    sections.push(...sectionList);
    questions.push(...sectionQuestions, ...ownQuestions);
  });

  return { lessons: uniqueById(lessons), sections: uniqueById(sections), questions: uniqueById(questions) };
}

/* ---------- questions ---------- */

const TRUE_FALSE_CHOICES = ["صح", "خطأ"];

function adaptQuestionType(raw: unknown): QuestionType {
  const type = asString(raw, "mcq");
  if (
    type === "true_false" ||
    type === "fill_blank" ||
    type === "short_answer" ||
    type === "calculation" ||
    type === "ordering" ||
    type === "matching"
  ) {
    return type;
  }
  return "mcq";
}

function adaptDifficulty(raw: unknown): Difficulty {
  const value = asString(raw, "easy");
  return value === "hard" || value === "medium" ? value : "easy";
}

/** "التبخر ← التكثف ← الترسيب" → ["التبخر", "التكثف", "الترسيب"] */
function splitOrderedAnswer(answer: string): string[] {
  return answer
    .split(/←|->|→|\|/)
    .map((part) => part.trim())
    .filter((part) => part !== "");
}

function adaptCorrectAnswer(
  type: QuestionType,
  rawAnswer: unknown,
  choices: string[],
): string | number | string[] {
  const text = asString(rawAnswer).trim();
  if (type === "mcq") {
    const index = choices.findIndex((choice) => choice.trim() === text);
    return index >= 0 ? index : text;
  }
  if (type === "true_false") {
    const normalized = text.replace(/[أإآ]/g, "ا");
    if (normalized.startsWith("صح") || normalized === "true" || text === "1") return 0;
    if (normalized.startsWith("خط") || normalized === "false" || text === "0") return 1;
    return text;
  }
  if (type === "ordering" || type === "matching") {
    const parts = splitOrderedAnswer(text);
    return parts.length > 1 ? parts : text;
  }
  return text;
}

function adaptChoices(raw: unknown, type: QuestionType): string[] {
  const list = asArray(raw)
    .map((item) => {
      if (typeof item === "string") return item;
      const row = asRecord(item);
      return row ? asString(row.text ?? row.label ?? row.value ?? row.option) : "";
    })
    .filter((item) => item !== "");
  if (list.length > 0) return list;
  if (type === "true_false") return TRUE_FALSE_CHOICES;
  return [];
}

export function adaptQuestions(
  raw: unknown,
  context: { lessonId?: string; sectionId?: string | null; pageRef?: string | null } = {},
): Question[] {
  const rows = Array.isArray(raw)
    ? pickRows(raw, [])
    : (() => {
        const record = asRecord(raw);
        if (!record) return [];
        if (Array.isArray(record.questions)) return pickRows(record.questions, []);
        if (record.question || record.prompt) return [record];
        return [];
      })();

  return rows
    .map((row, index): Question | null => {
      const type = adaptQuestionType(row.type);
      const choices = adaptChoices(row.options ?? row.choices, type);
      const id = asString(row.id ?? row.questionId, `${context.lessonId ?? "q"}-q${index + 1}`);
      const prompt = asString(row.question ?? row.prompt ?? row.text);
      if (!id) return null;
      const pageRef = pageRefOf(row.pageRef) ?? context.pageRef ?? null;
      const answerText = asString(row.answer ?? row.correctAnswer);
      const derived = /يحتاج مراجعة المعلم/.test(`${answerText} ${asString(row.explanation)}`);
      return {
        id,
        lessonId: asString(row.lessonId, context.lessonId ?? ""),
        sectionId: asString(row.sectionId) || context.sectionId || null,
        type,
        prompt,
        choices,
        correctAnswer: adaptCorrectAnswer(type, row.answer ?? row.correctAnswer, choices),
        explanation: asString(row.explanation),
        difficulty: adaptDifficulty(row.difficulty),
        points: asNumber(row.points ?? row.marks, 1) || 1,
        tags: asStringArray(row.tags),
        pageRef,
        skill: asString(row.skill) || null,
        feedbackCorrect: asString(row.feedbackCorrect),
        feedbackWrong: asString(row.feedbackWrong),
        examImportance: asString(row.examImportance) || null,
        index: asNumber(row.index, index + 1),
        sourceLabel: asString(row.source),
        needsTeacherReview: derived,
        ...meta(row, pageRef),
      } satisfies Question;
    })
    .filter((question): question is Question => question !== null && question.prompt !== "");
}

/* ---------- experiments ---------- */

function adaptTool(raw: unknown, index: number): ExperimentTool | null {
  const row = asRecord(raw);
  if (row) {
    const id = asString(row.id, `tool-${index + 1}`);
    return {
      id,
      name: asString(row.name, id),
      description: asString(row.description),
      icon: asString(row.icon) || undefined,
      safetyNote: asString(row.safetyNote) || undefined,
    };
  }
  const name = asString(raw);
  if (!name) return null;
  return { id: `tool-${index + 1}`, name, description: "" };
}

function adaptExperimentStep(raw: unknown, index: number): ExperimentStep | null {
  const row = asRecord(raw);
  if (!row) return null;
  const id = asString(row.id, `step-${index + 1}`);
  const expectedAction = asString(row.expectedAction);
  return {
    id,
    order: asNumber(row.order, index + 1),
    title: asString(row.title ?? row.name, id),
    instruction: asString(row.instruction ?? row.description ?? row.action),
    expectedAction,
    feedbackCorrect: asString(row.feedbackCorrect) || undefined,
    feedbackWrong: asString(row.feedbackWrong) || undefined,
    requiredToolIds: asStringArray(row.requiredToolIds),
    expectedObservation: asString(row.expectedObservation ?? expectedAction),
    hint: asString(row.hint) || undefined,
    safetyNotes: asStringArray(row.safetyNotes),
  };
}

function adaptSafetyLevel(raw: unknown): { level: SafetyLevel; stated: boolean } {
  const value = asString(raw);
  if (value === "high" || value === "medium" || value === "low") return { level: value, stated: true };
  return { level: "medium", stated: false };
}

export function adaptExperiments(raw: unknown): {
  experiments: Experiment[];
  researchActivities: ResearchActivity[];
} {
  const root = asRecord(raw);
  const rows = pickRows(raw, ["experiments", "items", "activities"]);
  const experiments = rows
    .map((row): Experiment | null => {
      const id = asString(row.id ?? row.experimentId);
      if (!id) return null;
      const pageRef = pageRefOf(row.pageRef);
      const safety = adaptSafetyLevel(row.safetyLevel ?? row.riskLevel);
      const expectedObservation = asString(row.expectedObservation ?? row.expectedResult);
      const conclusion = asString(row.conclusion ?? row.result);
      const printed = asRecord(row.printedReference);
      return {
        id,
        lessonId: asString(row.lessonId ?? row.lesson),
        sectionId: asString(row.sectionId ?? row.section) || null,
        title: asString(row.title ?? row.name),
        label: asString(row.label),
        goal: asString(row.goal ?? row.objective ?? row.purpose),
        pageRef,
        sourceType: asString(row.sourceType),
        safetyLevel: safety.level,
        safetyLevelStated: safety.stated,
        safetyNotes: asStringArray(row.safetyNotes ?? row.safety),
        tools: asArray(row.tools ?? row.materials)
          .map((tool, index) => adaptTool(tool, index))
          .filter((tool): tool is ExperimentTool => tool !== null),
        steps: asArray(row.steps ?? row.procedure)
          .map((step, index) => adaptExperimentStep(step, index))
          .filter((step): step is ExperimentStep => step !== null),
        expectedObservation,
        conclusion,
        observationKeywords: asStringArray(row.observationKeywords ?? row.keywords),
        videoId: asString(row.videoId) || null,
        printedMaterials: asStringArray(row.printedMaterials),
        whatIfQuestions: asArray(row.whatIfQuestions)
          .map((item) => asRecord(item))
          .filter((item): item is Record<string, unknown> => item !== null)
          .map((item) => ({
            question: asString(item.question),
            answer: asString(item.answer),
            explanation: asString(item.explanation),
          })),
        printedReference: printed
          ? {
              page: asString(printed.page),
              heading: asString(printed.heading),
              rows: asArray(printed.rows).map((line) => asStringArray(line)),
            }
          : null,
        ...meta(row, pageRef),
      } satisfies Experiment;
    })
    .filter((experiment): experiment is Experiment => experiment !== null);

  const researchActivities = asArray(root?.researchActivities)
    .map((item, index): ResearchActivity | null => {
      const row = asRecord(item);
      if (!row) return null;
      const id = asString(row.id, `research-${index + 1}`);
      const pageRef = pageRefOf(row.pageRef);
      return {
        id,
        lessonId: asString(row.lessonId),
        sectionId: asString(row.sectionId) || null,
        title: asString(row.title),
        pageRef,
        type: asString(row.type),
        printedTask: asString(row.printedTask),
        deliverable: asString(row.deliverable),
        teacherNote: asString(row.teacherNote),
        ...meta(row, pageRef),
      } satisfies ResearchActivity;
    })
    .filter((activity): activity is ResearchActivity => activity !== null);

  return { experiments: uniqueById(experiments), researchActivities: uniqueById(researchActivities) };
}

/* ---------- exams ---------- */

const EXAM_GROUPS = [
  "sectionQuizzes",
  "lessonExams",
  "unitExam",
  "mockExam",
  "retryWrongOnly",
  "giftedChallenge",
  "exams",
] as const;

function examKindFor(group: string): ExamKind {
  if (group === "unitExam" || group === "mockExam") return "exam";
  if (group === "giftedChallenge" || group === "retryWrongOnly") return "practice";
  return "quiz";
}

export function adaptExams(raw: unknown): { exams: Exam[]; questions: Question[] } {
  const root = asRecord(raw);
  const exams: Exam[] = [];
  const questions: Question[] = [];
  if (!root) return { exams, questions };

  const groups = Array.isArray(raw)
    ? [["exams", raw] as const]
    : EXAM_GROUPS.filter((group) => root[group] !== undefined).map((group) => [group, root[group]] as const);

  for (const [group, value] of groups) {
    const items = Array.isArray(value) ? value : [value];
    items.forEach((item, index) => {
      const row = asRecord(item);
      if (!row) return;
      const title = asString(row.title);
      if (!title) return;
      const id = asString(row.id, `exam-${group}-${index + 1}`);
      const entries = asArray(row.questions);
      const inline = entries.map(asRecord).filter((entry): entry is Record<string, unknown> => entry !== null && Boolean(entry.question));
      const inlineQuestions = adaptQuestions(inline, {});
      const questionIds = entries
        .map((entry) => {
          const record = asRecord(entry);
          return record ? asString(record.questionId) : asString(entry);
        })
        .filter((questionId) => questionId !== "");
      const lessonIds = Array.from(
        new Set(entries.map((entry) => asString(asRecord(entry)?.lessonId)).filter((lessonId) => lessonId !== "")),
      );
      const sectionIds = Array.from(
        new Set(entries.map((entry) => asString(asRecord(entry)?.sectionId)).filter((sectionId) => sectionId !== "")),
      );
      const marks = entries.reduce<number>((total, entry) => total + asNumber(asRecord(entry)?.marks, 0), 0);
      // A mode description (e.g. "retry the questions you missed") is not a playable exam.
      if (entries.length === 0) return;
      questions.push(...inlineQuestions);
      exams.push({
        id,
        title,
        description: asString(row.description),
        kind: examKindFor(group),
        group,
        lessonIds,
        sectionIds,
        questionIds: questionIds.length > 0 ? questionIds : inlineQuestions.map((question) => question.id),
        durationMinutes: asNumber(row.durationMinutes),
        totalPoints: asNumber(row.totalMarks, marks),
        passingPercent: asNumber(row.passingPercent, 50),
        revealAnswers: asBoolean(row.revealAnswers, true),
        revealAnswersAfterSubmit: asBoolean(row.revealAnswersAfterSubmit, true),
        ...meta(row),
      });
    });
  }

  return { exams: uniqueById(exams), questions: uniqueById(questions) };
}

export function adaptAudioManifest(raw: unknown): {
  id: string;
  lessonId: string;
  sectionId: string;
  fileName: string;
  url: string;
  durationSeconds: number;
  engine: string;
  voice: string;
  sampleRate: number;
  checksum: string | null;
  status: ContentStatus;
  source: SourceRef;
  updatedAt: string;
}[] {
  const record = asRecord(raw);
  const rows =
    record && !Array.isArray(raw) && !Array.isArray(record.files) && !Array.isArray(record.audio) && !Array.isArray(record.items)
      ? Object.entries(record).map(([videoId, value]): Record<string, unknown> => ({ videoId, ...(asRecord(value) ?? {}) }))
      : pickRows(raw, ["files", "audio", "items"]);
  return rows
    .map((row) => {
      const rawPath = asString(row.file ?? row.fileName ?? row.mp3 ?? row.url);
      const fileName = rawPath.split("/").filter(Boolean).pop() ?? "";
      if (!fileName) return null;
      const lessonId = asString(row.lessonId);
      const sectionId = asString(row.sectionId);
      const url = asString(row.url ?? row.mp3, `/audio/${fileName}`);
      return {
        id: asString(row.id ?? row.videoId, `${lessonId}:${sectionId || fileName}`),
        lessonId,
        sectionId,
        fileName,
        url: publicAsset(url, "audio"),
        durationSeconds: asNumber(row.durationSeconds),
        engine: asString(row.engine),
        voice: asString(row.voice),
        sampleRate: asNumber(row.sampleRate),
        checksum: asString(row.checksum) || null,
        status: normalizeStatus(row.status),
        source: normalizeSource(row.source),
        updatedAt: asString(row.updatedAt ?? row.generatedAt, EPOCH),
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);
}

/* ---------- whiteboard timelines ---------- */

function adaptBoardStyle(raw: unknown): { style: BoardStyle; colors?: WhiteboardTimeline["boardColors"] } {
  const row = asRecord(raw);
  if (!row) {
    const value = asString(raw, "paper");
    return { style: value === "grid" || value === "chalk" || value === "dark" ? value : "paper" };
  }
  const background = asString(row.background, "white");
  const style: BoardStyle = /dark|black/i.test(background) ? "dark" : "paper";
  return {
    style,
    colors: {
      background,
      penColor: asString(row.penColor, "#1E40AF"),
      accentColor: asString(row.accentColor, "#F59E0B"),
      font: asString(row.font, "Cairo"),
    },
  };
}

/** The content packs a common-error dict inside `text` with single quotes. */
function parsePseudoObject(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  const pattern = /'([^']+)'\s*:\s*'([^']*)'/g;
  let match = pattern.exec(text);
  while (match) {
    result[match[1]] = match[2];
    match = pattern.exec(text);
  }
  return result;
}

function compareColumns(raw: Record<string, unknown>): {
  left: { title: string; items: string[] };
  right: { title: string; items: string[] };
} {
  const text = asString(raw.text);
  const parsed = text.trim().startsWith("{") ? parsePseudoObject(text) : {};
  const leftTitle = asString(raw.left, "الأول");
  const rightTitle = asString(raw.right, "الثاني");
  const leftItems = [parsed.wrong, parsed.why].filter((item): item is string => Boolean(item));
  const rightItems = [parsed.right].filter((item): item is string => Boolean(item));
  if (leftItems.length === 0 && rightItems.length === 0) {
    return { left: { title: leftTitle, items: [text] }, right: { title: rightTitle, items: [] } };
  }
  return { left: { title: leftTitle, items: leftItems }, right: { title: rightTitle, items: rightItems } };
}

function adaptEvent(raw: unknown, videoId: string, index: number, lastQuestionId: string | null): TimelineEvent[] {
  const row = asRecord(raw);
  if (!row) return [];
  const type = asString(row.type);
  const id = asString(row.id, `${videoId}-e${index + 1}`);
  const at = asNumber(row.time ?? row.at, 0);
  const duration = asNumber(row.duration, 0);
  const label = asString(row.label) || undefined;
  const position = asRecord(row.position);
  const x = asNumber(position?.x ?? row.x, 80);
  const y = asNumber(position?.y ?? row.y, 80);
  const size = asRecord(row.size);
  const text = asString(row.text);
  const base = { id, at, duration, label };

  switch (type) {
    case "write_text":
      return [
        {
          ...base,
          type: "write_text",
          text,
          x,
          y,
          size: typeof row.size === "number" ? asNumber(row.size, 34) : asNumber(row.fontSize, 34),
          color: asString(row.color) || undefined,
          align: row.align === "center" || row.align === "end" ? row.align : "start",
        },
      ];
    case "draw_shape": {
      const shapeRaw = asString(row.shape, "rect");
      const shape = shapeRaw === "circle" || shapeRaw === "triangle" || shapeRaw === "line" ? shapeRaw : "rect";
      const width = asNumber(size?.w ?? row.width, 120);
      const height = asNumber(size?.h ?? row.height, 120);
      const events: TimelineEvent[] = [
        {
          ...base,
          type: "draw_shape",
          shape,
          x,
          y,
          width,
          height,
          stroke: asString(row.color ?? row.stroke) || undefined,
          fill: asString(row.fill) || undefined,
          strokeWidth: asNumber(row.strokeWidth, 3),
          dashed: asBoolean(row.dashed, false),
        },
      ];
      const shapeLabel = asString(row.label);
      if (shapeLabel) {
        events.push({
          id: `${id}-label`,
          at,
          duration,
          type: "label",
          text: shapeLabel,
          x: x + Math.round(width / 2) - 40,
          y: y + Math.round(height / 2),
        });
      }
      return events;
    }
    case "draw_arrow": {
      const from = asRecord(row.from);
      const to = asRecord(row.to);
      const fromPoint = { x: asNumber(from?.x ?? x, x), y: asNumber(from?.y ?? y, y) };
      const toPoint = { x: asNumber(to?.x, fromPoint.x + 140), y: asNumber(to?.y, fromPoint.y) };
      const events: TimelineEvent[] = [
        {
          ...base,
          type: "draw_arrow",
          from: fromPoint,
          to: toPoint,
          color: asString(row.color) || undefined,
          width: asNumber(row.width, 4),
        },
      ];
      if (label) {
        events.push({
          id: `${id}-label`,
          at,
          duration,
          type: "label",
          text: label,
          x: Math.round((fromPoint.x + toPoint.x) / 2),
          y: Math.min(fromPoint.y, toPoint.y) - 24,
        });
      }
      return events;
    }
    case "highlight":
      return [
        {
          ...base,
          type: "highlight",
          targetText: asString(row.target ?? row.targetText) || undefined,
          targetId: asString(row.targetId) || undefined,
          x: asNumber(row.x, 0) || undefined,
          y: asNumber(row.y, 0) || undefined,
          width: asNumber(row.width, 0) || undefined,
          height: asNumber(row.height, 0) || undefined,
          color: asString(row.color) || undefined,
        },
      ];
    case "erase":
      return [{ ...base, type: "erase", targetId: asString(row.targetId ?? row.target) || undefined }];
    case "zoom": {
      const focus = asRecord(row.focus);
      return [
        {
          ...base,
          type: "zoom",
          scale: asNumber(row.scale, 1.12),
          focus: focus ? { x: asNumber(focus.x, 500), y: asNumber(focus.y, 300) } : undefined,
        },
      ];
    }
    case "show_image": {
      const src = asString(row.src);
      if (!src) return [{ ...base, type: "show_result", text, correct: true }];
      return [
        {
          ...base,
          type: "show_image",
          src,
          alt: asString(row.alt, text),
          x,
          y,
          width: asNumber(size?.w ?? row.width, 300),
          height: asNumber(size?.h ?? row.height, 180),
          caption: asString(row.caption) || undefined,
        },
      ];
    }
    case "show_experiment_step":
      return [
        {
          ...base,
          type: "show_experiment_step",
          stepNumber: asNumber(row.stepNumber, 1),
          title: asString(row.title, text),
          tools: asStringArray(row.tools),
          note: asString(row.note) || undefined,
        },
      ];
    case "show_question":
      return [
        {
          ...base,
          type: "show_question",
          questionId: asString(row.questionId),
          prompt: asString(row.prompt, text),
          choices: asStringArray(row.choices),
          correctIndex: typeof row.correctIndex === "number" ? row.correctIndex : undefined,
          pauseForAnswer: asBoolean(row.pauseForAnswer, true),
        },
      ];
    case "pause_for_thinking":
      return [
        {
          ...base,
          type: "pause_for_thinking",
          prompt: asString(row.prompt, text),
          seconds: asNumber(row.seconds, duration),
        },
      ];
    case "show_result":
      return [{ ...base, type: "show_result", text, correct: asBoolean(row.correct, true), x, y }];
    case "compare":
      return [{ ...base, type: "compare", ...compareColumns(row) }];
    case "label":
      return [{ ...base, type: "label", text, x, y, targetId: asString(row.targetId) || undefined }];
    case "reveal_answer":
      return [
        {
          ...base,
          type: "reveal_answer",
          questionId: asString(row.questionId, lastQuestionId ?? ""),
          answer: asString(row.answer, text),
          explanation: asString(row.explanation) || undefined,
        },
      ];
    case "draw_table": {
      const columns = asStringArray(row.columns);
      const rows = asArray(row.rows).map((line) => asStringArray(line));
      if (columns.length > 0 && rows.length > 0) {
        return [{ ...base, type: "draw_table", columns, rows, x, y, width: asNumber(row.width, 760) }];
      }
      return [{ ...base, type: "draw_table", columns: ["نص"], rows: [[text]], x, y, width: asNumber(row.width, 760) }];
    }
    default:
      return [];
  }
}

export function adaptTimelines(raw: unknown, fileBase?: string): WhiteboardTimeline[] {
  const single = asRecord(raw);
  const rows =
    single && !Array.isArray(raw) && (single.videoId || single.timeline)
      ? [single]
      : pickRows(raw, ["timelines", "videos", "items"]);
  const timelines: WhiteboardTimeline[] = [];
  for (const row of rows) {
    const videoId = asString(row.videoId, fileBase ?? "");
    if (!videoId) continue;
    const { style, colors } = adaptBoardStyle(row.boardStyle);
    const events: TimelineEvent[] = [];
    let lastQuestionId: string | null = null;
    asArray(row.timeline).forEach((event, index) => {
      for (const item of adaptEvent(event, videoId, index, lastQuestionId)) {
        if (item.type === "show_question" && item.questionId) lastQuestionId = item.questionId;
        events.push(item);
      }
    });
    const lastEnd = events.reduce((max, event) => Math.max(max, event.at + event.duration), 0);
    timelines.push({
      videoId,
      lessonId: asString(row.lessonId),
      sectionId: asString(row.sectionId),
      title: asString(row.title),
      estimatedDuration: Math.max(asNumber(row.estimatedDuration), lastEnd),
      audioFile: row.audioFile ? publicAsset(asString(row.audioFile), "audio") : null,
      learningGoal: asString(row.learningGoal),
      boardStyle: style,
      boardColors: colors,
      direction: asRecord(row.boardStyle)?.rtl === false ? "ltr" : "rtl",
      timeline: events,
    });
  }
  return timelines;
}

/** Fills interactive questions on the board from the question bank. */
export function enrichTimelines(timelines: WhiteboardTimeline[], questions: Question[]): WhiteboardTimeline[] {
  const byId = new Map(questions.map((question) => [question.id, question]));
  return timelines.map((timeline) => ({
    ...timeline,
    timeline: timeline.timeline.map((event) => {
      if (event.type !== "show_question") return event;
      const question = byId.get(event.questionId);
      if (!question) return event;
      return {
        ...event,
        prompt: event.prompt || question.prompt,
        choices: event.choices.length > 0 ? event.choices : question.choices,
        correctIndex:
          typeof event.correctIndex === "number"
            ? event.correctIndex
            : typeof question.correctAnswer === "number"
              ? question.correctAnswer
              : undefined,
      };
    }),
  }));
}

/**
 * Puts the section's book figure on its whiteboard timeline.
 *
 * The drawing, caption and printed page all come from `figures.json`; nothing
 * is redrawn or reworded here.
 */
export function attachSectionFigures(timelines: WhiteboardTimeline[], figures: Figure[]): void {
  const bySection = new Map<string, Figure>();
  for (const figure of figures) {
    if (!figure.sectionId) continue;
    const current = bySection.get(figure.sectionId);
    // Prefer a figure that actually has a drawing.
    if (!current || (!current.svg && figure.svg)) bySection.set(figure.sectionId, figure);
  }
  for (const timeline of timelines) {
    const figure = bySection.get(timeline.sectionId) ?? null;
    timeline.figure = figure
      ? {
          figureId: figure.figureId,
          bookLabel: figure.bookLabel,
          page: figure.page,
          caption: figure.caption,
          description: figure.description,
          svg: figure.svg,
          needsTeacherReview: figure.needsTeacherReview,
        }
      : null;
  }
}

/** Gives each timeline its section's printed page, steps and diagram brief. */
export function attachSectionDetails(timelines: WhiteboardTimeline[], sections: Section[]): void {
  const byId = new Map(sections.map((section) => [section.id, section]));
  for (const timeline of timelines) {
    const section = byId.get(timeline.sectionId) ?? null;
    timeline.section = section
      ? {
          pageRef: section.pageRef,
          objective: section.objective,
          steps: section.steps.map((step) => step.title).filter(Boolean),
          diagramTitle: section.diagram?.title ?? "",
          diagramDescription: section.diagram?.description ?? "",
          diagramLabels: section.diagram?.labels ?? [],
        }
      : null;
  }
}

/* ---------- figures, review cards ---------- */

export function adaptFigures(raw: unknown): Figure[] {
  return pickRows(raw, ["figures", "items"])
    .map((row): Figure | null => {
      const figureId = asString(row.figureId ?? row.id);
      if (!figureId) return null;
      const svg = asString(row.svg);
      const flag = row.needsTeacherReview;
      const reviewReason = typeof flag === "string" && flag.trim() !== "" ? flag.trim() : null;
      return {
        figureId,
        bookLabel: asString(row.bookLabel ?? row.label),
        page: pageRefOf(row.page),
        sectionId: asString(row.sectionId) || null,
        caption: asString(row.caption),
        description: asString(row.description),
        needsTeacherReview: Boolean(reviewReason) || asBoolean(flag, false),
        reviewReason,
        svg: svg ? publicAsset(svg, "figures") : null,
        note: asString(row.note) || null,
      };
    })
    .filter((figure): figure is Figure => figure !== null);
}

export function adaptReviewCards(raw: unknown): ExperimentReviewCard[] {
  return pickRows(raw, ["cards", "items"])
    .map((row): ExperimentReviewCard | null => {
      const lessonId = asString(row.lessonId);
      const card = asRecord(row.card);
      const title = asString(row.title ?? card?.title);
      if (!title) return null;
      const lines: string[] = [];
      if (card) {
        const goal = asString(card.goal);
        if (goal) lines.push(`الهدف: ${goal}`);
        const tools = asStringArray(card.tools);
        if (tools.length > 0) lines.push(`الأدوات: ${tools.join(" · ")}`);
        const steps = asArray(card.steps).map((step) => asString(asRecord(step)?.instruction ?? step));
        steps.filter((step) => step !== "").forEach((step, index) => lines.push(`${index + 1}. ${step}`));
        const safety = asStringArray(card.safetyNotes);
        if (safety.length > 0) lines.push(`السلامة: ${safety.join(" · ")}`);
      }
      return {
        lessonId,
        sectionId: asString(row.sectionId),
        title,
        pageRef: pageRefOf(row.pageRef ?? card?.pageRef),
        body: lines.join("\n"),
      };
    })
    .filter((card): card is ExperimentReviewCard => card !== null);
}
