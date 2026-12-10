-- 0005: badges, awarded badges and the daily challenge.

create table if not exists public.badges (
  id text primary key,
  code text not null unique,
  title text not null default '',
  description text not null default '',
  icon text not null default 'Award',
  criteria jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_id text not null references public.badges (id) on delete cascade,
  awarded_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

create table if not exists public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge_date date not null unique,
  title text not null default '',
  question_id text references public.questions (id) on delete set null,
  lesson_id text references public.lessons (id) on delete set null,
  points integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists user_badges_user_id_idx on public.user_badges (user_id);

drop trigger if exists badges_set_updated_at on public.badges;
create trigger badges_set_updated_at before update on public.badges for each row execute function public.set_updated_at();
drop trigger if exists daily_challenges_set_updated_at on public.daily_challenges;
create trigger daily_challenges_set_updated_at before update on public.daily_challenges for each row execute function public.set_updated_at();
