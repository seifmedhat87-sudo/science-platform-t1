-- 0003: curriculum content. Ids are text so they match the JSON files in content/.

create table if not exists public.units (
  id text primary key,
  title text not null default '',
  description text not null default '',
  sort_order integer not null default 0,
  grade text not null default '',
  term text not null default 'first' check (term in ('first', 'second')),
  status public.content_status not null default 'pending_book',
  source_page integer,
  source_locator text,
  source_edition text,
  source_verification public.verification_status not null default 'pending_book',
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id text primary key,
  unit_id text not null references public.units (id) on delete cascade,
  title text not null default '',
  summary text not null default '',
  sort_order integer not null default 0,
  estimated_minutes integer not null default 0,
  learning_goals text[] not null default '{}',
  status public.content_status not null default 'pending_book',
  source_page integer,
  source_locator text,
  source_edition text,
  source_verification public.verification_status not null default 'pending_book',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sections (
  id text primary key,
  lesson_id text not null references public.lessons (id) on delete cascade,
  title text not null default '',
  sort_order integer not null default 0,
  kind public.section_kind not null default 'explanation',
  video_id text,
  audio_file_id text,
  status public.content_status not null default 'pending_book',
  source_page integer,
  source_locator text,
  source_edition text,
  source_verification public.verification_status not null default 'pending_book',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audio_files (
  id text primary key,
  lesson_id text references public.lessons (id) on delete cascade,
  section_id text references public.sections (id) on delete cascade,
  file_name text not null,
  url text not null,
  duration_seconds numeric(8, 2) not null default 0,
  engine text not null default '',
  voice text not null default '',
  sample_rate integer not null default 0,
  checksum text,
  status public.content_status not null default 'pending_book',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.whiteboard_timelines (
  video_id text primary key,
  lesson_id text references public.lessons (id) on delete cascade,
  section_id text references public.sections (id) on delete cascade,
  title text not null default '',
  estimated_duration numeric(8, 2) not null default 0,
  audio_file text,
  learning_goal text not null default '',
  board_style text not null default 'paper' check (board_style in ('paper', 'grid', 'chalk', 'dark')),
  timeline jsonb not null default '[]'::jsonb,
  status public.content_status not null default 'pending_book',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sections
  drop constraint if exists sections_audio_file_id_fkey;
alter table public.sections
  add constraint sections_audio_file_id_fkey foreign key (audio_file_id) references public.audio_files (id) on delete set null;

create index if not exists lessons_unit_id_idx on public.lessons (unit_id, sort_order);
create index if not exists sections_lesson_id_idx on public.sections (lesson_id, sort_order);
create index if not exists audio_files_lesson_id_idx on public.audio_files (lesson_id);
create index if not exists whiteboard_timelines_lesson_id_idx on public.whiteboard_timelines (lesson_id);

drop trigger if exists units_set_updated_at on public.units;
create trigger units_set_updated_at before update on public.units for each row execute function public.set_updated_at();
drop trigger if exists lessons_set_updated_at on public.lessons;
create trigger lessons_set_updated_at before update on public.lessons for each row execute function public.set_updated_at();
drop trigger if exists sections_set_updated_at on public.sections;
create trigger sections_set_updated_at before update on public.sections for each row execute function public.set_updated_at();
drop trigger if exists audio_files_set_updated_at on public.audio_files;
create trigger audio_files_set_updated_at before update on public.audio_files for each row execute function public.set_updated_at();
drop trigger if exists whiteboard_timelines_set_updated_at on public.whiteboard_timelines;
create trigger whiteboard_timelines_set_updated_at before update on public.whiteboard_timelines for each row execute function public.set_updated_at();
