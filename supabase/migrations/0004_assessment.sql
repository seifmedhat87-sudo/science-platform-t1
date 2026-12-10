-- 0004: question bank, exams, attempts, answers and lesson progress.

create table if not exists public.questions (
  id text primary key,
  lesson_id text not null references public.lessons (id) on delete cascade,
  section_id text references public.sections (id) on delete set null,
  type public.question_type not null default 'mcq',
  prompt text not null default '',
  choices jsonb not null default '[]'::jsonb,
  correct_answer jsonb,
  explanation text not null default '',
  difficulty public.difficulty not null default 'easy',
  points numeric(6, 2) not null default 1,
  tags text[] not null default '{}',
  status public.content_status not null default 'pending_book',
  source_page integer,
  source_locator text,
  source_edition text,
  source_verification public.verification_status not null default 'pending_book',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint questions_choices_is_array check (jsonb_typeof(choices) = 'array')
);

create table if not exists public.exams (
  id text primary key,
  title text not null default '',
  kind public.exam_kind not null default 'quiz',
  lesson_ids text[] not null default '{}',
  duration_minutes integer not null default 0,
  total_points numeric(8, 2) not null default 0,
  passing_percent numeric(5, 2) not null default 50,
  reveal_answers boolean not null default true,
  status public.content_status not null default 'pending_book',
  source_page integer,
  source_locator text,
  source_edition text,
  source_verification public.verification_status not null default 'pending_book',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_questions (
  exam_id text not null references public.exams (id) on delete cascade,
  question_id text not null references public.questions (id) on delete cascade,
  position integer not null default 0,
  primary key (exam_id, question_id)
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id text not null references public.exams (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  status public.attempt_status not null default 'in_progress',
  score numeric(8, 2) not null default 0,
  max_score numeric(8, 2) not null default 0,
  percent numeric(5, 2) not null default 0
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id text not null references public.questions (id) on delete cascade,
  value jsonb,
  is_correct boolean not null default false,
  points_awarded numeric(6, 2) not null default 0,
  time_spent_seconds integer not null default 0,
  unique (attempt_id, question_id)
);

create table if not exists public.progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  completed_section_ids text[] not null default '{}',
  total_sections integer not null default 0,
  percent numeric(5, 2) not null default 0,
  last_activity_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);

create index if not exists questions_lesson_id_idx on public.questions (lesson_id);
create index if not exists questions_tags_idx on public.questions using gin (tags);
create index if not exists attempts_student_id_idx on public.attempts (student_id, started_at desc);
create index if not exists attempts_exam_id_idx on public.attempts (exam_id);
create index if not exists answers_attempt_id_idx on public.answers (attempt_id);
create index if not exists progress_student_id_idx on public.progress (student_id);

drop trigger if exists questions_set_updated_at on public.questions;
create trigger questions_set_updated_at before update on public.questions for each row execute function public.set_updated_at();
drop trigger if exists exams_set_updated_at on public.exams;
create trigger exams_set_updated_at before update on public.exams for each row execute function public.set_updated_at();
