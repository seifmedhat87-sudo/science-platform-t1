-- 0006: experiments, their tools and steps, and student attempts.

create table if not exists public.experiments (
  id text primary key,
  lesson_id text references public.lessons (id) on delete cascade,
  title text not null default '',
  goal text not null default '',
  safety_level public.safety_level not null default 'low',
  safety_notes text[] not null default '{}',
  expected_observation text not null default '',
  conclusion text not null default '',
  observation_keywords text[] not null default '{}',
  video_id text,
  status public.content_status not null default 'pending_book',
  source_page integer,
  source_locator text,
  source_edition text,
  source_verification public.verification_status not null default 'pending_book',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.experiment_tools (
  id text primary key,
  experiment_id text not null references public.experiments (id) on delete cascade,
  name text not null default '',
  description text not null default '',
  icon text,
  safety_note text
);

create table if not exists public.experiment_steps (
  id text primary key,
  experiment_id text not null references public.experiments (id) on delete cascade,
  sort_order integer not null default 0,
  title text not null default '',
  instruction text not null default '',
  expected_observation text not null default '',
  hint text,
  safety_notes text[] not null default '{}'
);

create table if not exists public.experiment_step_tools (
  step_id text not null references public.experiment_steps (id) on delete cascade,
  tool_id text not null references public.experiment_tools (id) on delete cascade,
  primary key (step_id, tool_id)
);

create table if not exists public.experiment_attempts (
  id uuid primary key default gen_random_uuid(),
  experiment_id text not null references public.experiments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  selected_tool_ids text[] not null default '{}',
  step_order text[] not null default '{}',
  observation text not null default '',
  step_score numeric(5, 3) not null default 0,
  tool_score numeric(5, 3) not null default 0,
  observation_score numeric(5, 3) not null default 0,
  total_percent numeric(5, 1) not null default 0,
  attempt_number integer not null default 1,
  submitted_at timestamptz not null default now()
);

create index if not exists experiment_tools_experiment_id_idx on public.experiment_tools (experiment_id);
create index if not exists experiment_steps_experiment_id_idx on public.experiment_steps (experiment_id, sort_order);
create index if not exists experiment_attempts_student_id_idx on public.experiment_attempts (student_id, submitted_at desc);

drop trigger if exists experiments_set_updated_at on public.experiments;
create trigger experiments_set_updated_at before update on public.experiments for each row execute function public.set_updated_at();
