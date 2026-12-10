-- 0002: users (profiles) and classes.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.user_role not null default 'student',
  email text not null default '',
  class_id uuid,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.role is
  'Role is set by an admin. The signup trigger always creates students so a user cannot self-assign teacher/admin.';

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  grade text not null default '',
  teacher_id uuid not null references public.profiles (id) on delete restrict,
  academic_year text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  drop constraint if exists profiles_class_id_fkey;
alter table public.profiles
  add constraint profiles_class_id_fkey foreign key (class_id) references public.classes (id) on delete set null;

create index if not exists profiles_class_id_idx on public.profiles (class_id);
create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists classes_teacher_id_idx on public.classes (teacher_id);

-- Create a profile for every new auth user. Role is intentionally NOT read from
-- user metadata: that would let anyone sign up as an admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Role helpers used by triggers and RLS. security definer so a policy can read
-- the caller's profile without recursing into profiles RLS.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role in ('teacher', 'admin') from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.teaches_student(student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles s
    join public.classes c on c.id = s.class_id
    where s.id = student_id and c.teacher_id = auth.uid()
  );
$$;

-- A user must not be able to promote themselves by updating their own profile.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role <> old.role and not public.is_admin() then
    raise exception 'Only an admin can change a role';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
before update on public.profiles
for each row execute function public.prevent_role_escalation();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists classes_set_updated_at on public.classes;
create trigger classes_set_updated_at before update on public.classes
for each row execute function public.set_updated_at();
