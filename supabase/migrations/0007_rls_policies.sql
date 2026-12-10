-- 0007: row level security per role.
--
-- Roles come from public.profiles.role:
--   student  read published content, own attempts/progress/badges
--   teacher  read all content, manage own classes, read their students' work
--   admin    everything
--
-- Helper functions live in 0002 (current_user_role, is_admin, is_staff,
-- teaches_student). They are SECURITY DEFINER so policies do not recurse.

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.units enable row level security;
alter table public.lessons enable row level security;
alter table public.sections enable row level security;
alter table public.audio_files enable row level security;
alter table public.whiteboard_timelines enable row level security;
alter table public.questions enable row level security;
alter table public.exams enable row level security;
alter table public.exam_questions enable row level security;
alter table public.attempts enable row level security;
alter table public.answers enable row level security;
alter table public.progress enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.experiments enable row level security;
alter table public.experiment_tools enable row level security;
alter table public.experiment_steps enable row level security;
alter table public.experiment_step_tools enable row level security;
alter table public.experiment_attempts enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self on public.profiles
for select to authenticated
using (id = auth.uid());

drop policy if exists profiles_select_staff on public.profiles;
create policy profiles_select_staff on public.profiles
for select to authenticated
using (
  public.is_admin()
  or (public.current_user_role() = 'teacher' and class_id is not null and exists (
    select 1 from public.classes c where c.id = profiles.class_id and c.teacher_id = auth.uid()
  ))
);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- classes
-- ---------------------------------------------------------------------------
drop policy if exists classes_select on public.classes;
create policy classes_select on public.classes
for select to authenticated
using (
  public.is_admin()
  or teacher_id = auth.uid()
  or id in (select p.class_id from public.profiles p where p.id = auth.uid())
);

drop policy if exists classes_insert on public.classes;
create policy classes_insert on public.classes
for insert to authenticated
with check (public.is_admin() or (public.is_staff() and teacher_id = auth.uid()));

drop policy if exists classes_update on public.classes;
create policy classes_update on public.classes
for update to authenticated
using (public.is_admin() or teacher_id = auth.uid())
with check (public.is_admin() or teacher_id = auth.uid());

drop policy if exists classes_delete on public.classes;
create policy classes_delete on public.classes
for delete to authenticated
using (public.is_admin());

-- ---------------------------------------------------------------------------
-- curriculum content tables (all have a status column)
-- ---------------------------------------------------------------------------
do $$
declare
  table_name text;
  content_tables text[] := array[
    'units', 'lessons', 'sections', 'audio_files', 'whiteboard_timelines',
    'questions', 'exams', 'experiments'
  ];
begin
  foreach table_name in array content_tables loop
    execute format('drop policy if exists %I on public.%I', table_name || '_read', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using (status = ''published'' or public.is_staff())',
      table_name || '_read', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_write', table_name);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())',
      table_name || '_write', table_name
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- child content tables (no status column; inherit the parent's visibility)
-- ---------------------------------------------------------------------------
drop policy if exists exam_questions_read on public.exam_questions;
create policy exam_questions_read on public.exam_questions
for select to authenticated
using (
  public.is_staff()
  or exists (select 1 from public.exams e where e.id = exam_questions.exam_id and e.status = 'published')
);

drop policy if exists exam_questions_write on public.exam_questions;
create policy exam_questions_write on public.exam_questions
for all to authenticated
using (public.is_staff())
with check (public.is_staff());

drop policy if exists experiment_tools_read on public.experiment_tools;
create policy experiment_tools_read on public.experiment_tools
for select to authenticated
using (
  public.is_staff()
  or exists (select 1 from public.experiments e where e.id = experiment_tools.experiment_id and e.status = 'published')
);

drop policy if exists experiment_tools_write on public.experiment_tools;
create policy experiment_tools_write on public.experiment_tools
for all to authenticated
using (public.is_staff())
with check (public.is_staff());

drop policy if exists experiment_steps_read on public.experiment_steps;
create policy experiment_steps_read on public.experiment_steps
for select to authenticated
using (
  public.is_staff()
  or exists (select 1 from public.experiments e where e.id = experiment_steps.experiment_id and e.status = 'published')
);

drop policy if exists experiment_steps_write on public.experiment_steps;
create policy experiment_steps_write on public.experiment_steps
for all to authenticated
using (public.is_staff())
with check (public.is_staff());

drop policy if exists experiment_step_tools_read on public.experiment_step_tools;
create policy experiment_step_tools_read on public.experiment_step_tools
for select to authenticated
using (
  public.is_staff()
  or exists (
    select 1
    from public.experiment_steps s
    join public.experiments e on e.id = s.experiment_id
    where s.id = experiment_step_tools.step_id and e.status = 'published'
  )
);

drop policy if exists experiment_step_tools_write on public.experiment_step_tools;
create policy experiment_step_tools_write on public.experiment_step_tools
for all to authenticated
using (public.is_staff())
with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- attempts and answers
-- ---------------------------------------------------------------------------
drop policy if exists attempts_select on public.attempts;
create policy attempts_select on public.attempts
for select to authenticated
using (
  student_id = auth.uid()
  or public.is_admin()
  or (public.current_user_role() = 'teacher' and public.teaches_student(student_id))
);

drop policy if exists attempts_insert on public.attempts;
create policy attempts_insert on public.attempts
for insert to authenticated
with check (
  student_id = auth.uid()
  and exists (select 1 from public.exams e where e.id = attempts.exam_id and e.status = 'published')
);

drop policy if exists attempts_update_own on public.attempts;
create policy attempts_update_own on public.attempts
for update to authenticated
using (student_id = auth.uid() and status = 'in_progress')
with check (student_id = auth.uid());

drop policy if exists attempts_admin_delete on public.attempts;
create policy attempts_admin_delete on public.attempts
for delete to authenticated
using (public.is_admin());

drop policy if exists answers_select on public.answers;
create policy answers_select on public.answers
for select to authenticated
using (
  exists (
    select 1 from public.attempts a
    where a.id = answers.attempt_id
      and (a.student_id = auth.uid() or public.is_admin() or public.teaches_student(a.student_id))
  )
);

drop policy if exists answers_write_own on public.answers;
create policy answers_write_own on public.answers
for all to authenticated
using (
  exists (
    select 1 from public.attempts a
    where a.id = answers.attempt_id and a.student_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.attempts a
    where a.id = answers.attempt_id and a.student_id = auth.uid() and a.status = 'in_progress'
  )
);

-- ---------------------------------------------------------------------------
-- progress
-- ---------------------------------------------------------------------------
drop policy if exists progress_select on public.progress;
create policy progress_select on public.progress
for select to authenticated
using (
  student_id = auth.uid()
  or public.is_admin()
  or (public.current_user_role() = 'teacher' and public.teaches_student(student_id))
);

drop policy if exists progress_write_own on public.progress;
create policy progress_write_own on public.progress
for all to authenticated
using (student_id = auth.uid())
with check (student_id = auth.uid());

-- ---------------------------------------------------------------------------
-- badges, user_badges, daily_challenges
-- ---------------------------------------------------------------------------
drop policy if exists badges_read on public.badges;
create policy badges_read on public.badges
for select to authenticated
using (status = 'published' or public.is_staff());

drop policy if exists badges_admin_write on public.badges;
create policy badges_admin_write on public.badges
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists user_badges_select on public.user_badges;
create policy user_badges_select on public.user_badges
for select to authenticated
using (
  user_id = auth.uid()
  or public.is_admin()
  or (public.current_user_role() = 'teacher' and public.teaches_student(user_id))
);

-- Badges are awarded by the server (service role) after a graded attempt.
-- Students cannot insert their own rows.
drop policy if exists user_badges_admin_write on public.user_badges;
create policy user_badges_admin_write on public.user_badges
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists daily_challenges_read on public.daily_challenges;
create policy daily_challenges_read on public.daily_challenges
for select to authenticated
using (true);

drop policy if exists daily_challenges_admin_write on public.daily_challenges;
create policy daily_challenges_admin_write on public.daily_challenges
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- experiment attempts
-- ---------------------------------------------------------------------------
drop policy if exists experiment_attempts_select on public.experiment_attempts;
create policy experiment_attempts_select on public.experiment_attempts
for select to authenticated
using (
  student_id = auth.uid()
  or public.is_admin()
  or (public.current_user_role() = 'teacher' and public.teaches_student(student_id))
);

drop policy if exists experiment_attempts_insert on public.experiment_attempts;
create policy experiment_attempts_insert on public.experiment_attempts
for insert to authenticated
with check (
  student_id = auth.uid()
  and exists (select 1 from public.experiments e where e.id = experiment_attempts.experiment_id and e.status = 'published')
);

-- ---------------------------------------------------------------------------
-- grants (RLS still applies; these make the API reachable)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
