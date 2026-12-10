-- 0001: extensions and shared enum types.
-- Run order matters: this file must run before any table migration.

create extension if not exists "pgcrypto";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('student', 'teacher', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'content_status') then
    create type public.content_status as enum ('pending_book', 'draft', 'in_review', 'published');
  end if;
  if not exists (select 1 from pg_type where typname = 'verification_status') then
    create type public.verification_status as enum ('pending_book', 'verified');
  end if;
  if not exists (select 1 from pg_type where typname = 'section_kind') then
    create type public.section_kind as enum ('explanation', 'experiment', 'summary', 'exercise');
  end if;
  if not exists (select 1 from pg_type where typname = 'question_type') then
    create type public.question_type as enum ('mcq', 'true_false', 'short_answer', 'ordering', 'matching');
  end if;
  if not exists (select 1 from pg_type where typname = 'difficulty') then
    create type public.difficulty as enum ('easy', 'medium', 'hard');
  end if;
  if not exists (select 1 from pg_type where typname = 'exam_kind') then
    create type public.exam_kind as enum ('quiz', 'exam', 'practice');
  end if;
  if not exists (select 1 from pg_type where typname = 'attempt_status') then
    create type public.attempt_status as enum ('in_progress', 'submitted', 'graded');
  end if;
  if not exists (select 1 from pg_type where typname = 'safety_level') then
    create type public.safety_level as enum ('low', 'medium', 'high');
  end if;
end $$;

-- Shared updated_at trigger.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
