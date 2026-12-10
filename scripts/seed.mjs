#!/usr/bin/env node
/**
 * Seed skeleton. Reads content/ and upserts it into Supabase.
 *
 * It intentionally does nothing when content is empty, and it never invents
 * rows. The source book has not arrived yet.
 *
 * Run:
 *   node --env-file=.env.local scripts/seed.mjs --dry-run
 *   node --env-file=.env.local scripts/seed.mjs
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const contentRoot = path.join(root, "content");
const dryRun = process.argv.includes("--dry-run");

function readJson(file, fallback) {
  if (!existsSync(file)) return fallback;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    console.warn(`! ${path.relative(root, file)}: ${error.message}`);
    return fallback;
  }
}

function arrayOf(raw, keys) {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    for (const key of keys) if (Array.isArray(raw[key])) return raw[key];
  }
  return [];
}

const units = arrayOf(readJson(path.join(contentRoot, "units.json"), []), ["units", "items"]);
const experiments = arrayOf(readJson(path.join(contentRoot, "experiments.json"), []), ["experiments", "items"]);
const questions = arrayOf(readJson(path.join(contentRoot, "questions.json"), []), ["questions", "items"]);
const exams = arrayOf(readJson(path.join(contentRoot, "exams.json"), []), ["exams", "items"]);

const lessonsDir = path.join(contentRoot, "lessons");
const lessonFiles = existsSync(lessonsDir)
  ? [path.join(lessonsDir, "index.json"), ...readdirSync(lessonsDir).filter((name) => name.endsWith(".json") && name !== "index.json").map((name) => path.join(lessonsDir, name))]
  : [];
const lessons = lessonFiles.flatMap((file) => arrayOf(readJson(file, []), ["lessons", "items"]));
const sections = lessons.flatMap((lesson) => (Array.isArray(lesson.sections) ? lesson.sections : []));

const total = units.length + lessons.length + questions.length + exams.length + experiments.length;

if (total === 0) {
  console.log("content/ فارغ. لا يوجد ما يُزرع — بانتظار كتاب المصدر.");
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("مطلوب NEXT_PUBLIC_SUPABASE_URL وSUPABASE_SERVICE_ROLE_KEY. استخدم --dry-run للمعاينة.");
  process.exit(1);
}

const { createClient } = await import("@supabase/supabase-js");
const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

/** Maps a lesson JSON row to the `lessons` table. */
function toLessonRow(lesson) {
  return {
    id: lesson.id,
    unit_id: lesson.unitId ?? lesson.unit_id ?? null,
    title: lesson.title ?? "",
    summary: lesson.summary ?? "",
    sort_order: lesson.order ?? 0,
    estimated_minutes: lesson.estimatedMinutes ?? 0,
    learning_goals: lesson.learningGoals ?? [],
    status: lesson.status ?? "draft",
    source_page: lesson.source?.page ?? null,
    source_locator: lesson.source?.locator ?? null,
    source_edition: lesson.source?.edition ?? null,
    source_verification: lesson.source?.verification ?? "pending_book",
  };
}

function toSectionRow(section, lessonId) {
  return {
    id: section.id,
    lesson_id: lessonId,
    title: section.title ?? "",
    sort_order: section.order ?? 0,
    kind: section.kind ?? "explanation",
    video_id: section.videoId ?? null,
    audio_file_id: section.audioFileId ?? null,
    status: section.status ?? "draft",
    source_page: section.source?.page ?? null,
    source_locator: section.source?.locator ?? null,
    source_edition: section.source?.edition ?? null,
    source_verification: section.source?.verification ?? "pending_book",
  };
}

function toQuestionRow(question) {
  return {
    id: question.id,
    lesson_id: question.lessonId ?? null,
    section_id: question.sectionId ?? null,
    type: question.type ?? "mcq",
    prompt: question.prompt ?? "",
    choices: question.choices ?? [],
    correct_answer: question.correctAnswer ?? null,
    explanation: question.explanation ?? "",
    difficulty: question.difficulty ?? "easy",
    points: question.points ?? 1,
    tags: question.tags ?? [],
    status: question.status ?? "draft",
    source_page: question.source?.page ?? null,
    source_verification: question.source?.verification ?? "pending_book",
  };
}

function toExamRow(exam) {
  return {
    id: exam.id,
    title: exam.title ?? "",
    kind: exam.kind ?? "quiz",
    lesson_ids: exam.lessonIds ?? [],
    duration_minutes: exam.durationMinutes ?? 0,
    total_points: exam.totalPoints ?? 0,
    passing_percent: exam.passingPercent ?? 50,
    reveal_answers: exam.revealAnswers ?? true,
    status: exam.status ?? "draft",
    source_verification: exam.source?.verification ?? "pending_book",
  };
}

function toExperimentRow(experiment) {
  return {
    id: experiment.id,
    lesson_id: experiment.lessonId ?? null,
    title: experiment.title ?? "",
    goal: experiment.goal ?? "",
    safety_level: experiment.safetyLevel ?? "low",
    safety_notes: experiment.safetyNotes ?? [],
    expected_observation: experiment.expectedObservation ?? "",
    conclusion: experiment.conclusion ?? "",
    observation_keywords: experiment.observationKeywords ?? [],
    video_id: experiment.videoId ?? null,
    status: experiment.status ?? "draft",
    source_page: experiment.source?.page ?? null,
    source_verification: experiment.source?.verification ?? "pending_book",
  };
}

const plan = [
  ["units", units.map((unit) => ({ id: unit.id, title: unit.title, description: unit.description ?? "", sort_order: unit.order ?? 0, grade: unit.grade ?? "", term: unit.term ?? "first", status: unit.status ?? "draft", source_page: unit.source?.page ?? null, source_verification: unit.source?.verification ?? "pending_book" }))],
  ["lessons", lessons.map(toLessonRow)],
  ["sections", sections.map((section) => toSectionRow(section, section.lessonId))],
  ["questions", questions.map(toQuestionRow)],
  ["exams", exams.map(toExamRow)],
  ["experiments", experiments.map(toExperimentRow)],
  // TODO: exam_questions, experiment_tools, experiment_steps, experiment_step_tools,
  // whiteboard_timelines and audio_files once their JSON shape is confirmed.
];

for (const [table, rows] of plan) {
  if (rows.length === 0) {
    console.log(`- ${table}: 0 صفوف`);
    continue;
  }
  if (dryRun) {
    console.log(`~ ${table}: ${rows.length} صفوف (dry-run)`);
    continue;
  }
  const { error } = await supabase.from(table).upsert(rows, { onConflict: "id" });
  if (error) {
    console.error(`! ${table}: ${error.message}`);
    process.exitCode = 1;
  } else {
    console.log(`+ ${table}: ${rows.length} صفوف`);
  }
}

console.log(dryRun ? "انتهت المعاينة." : "تم الزرع.");
