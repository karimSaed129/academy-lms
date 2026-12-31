-- Roles: admin helper + policies (student / teacher / admin)

create or replace function public.is_admin(p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p where p.id = p_user and p.role = 'admin' and p.is_active
  );
$$;

grant execute on function public.is_admin(uuid) to authenticated, anon;

-- profiles: admin reads everyone and can change role / active flag
drop policy if exists profiles_admin_read on public.profiles;
create policy profiles_admin_read on public.profiles
  for select using (public.is_admin());

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- courses / modules / lessons: admin sees and edits everything
drop policy if exists courses_admin_all on public.courses;
create policy courses_admin_all on public.courses
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists modules_admin_all on public.modules;
create policy modules_admin_all on public.modules
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists lessons_admin_all on public.lessons;
create policy lessons_admin_all on public.lessons
  for all using (public.is_admin()) with check (public.is_admin());

-- orders / payments / enrollments / subscriptions: admin oversight
drop policy if exists orders_admin_all on public.orders;
create policy orders_admin_all on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists payments_admin_all on public.payments;
create policy payments_admin_all on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists enrollments_admin_all on public.enrollments;
create policy enrollments_admin_all on public.enrollments
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists subscriptions_admin_all on public.subscriptions;
create policy subscriptions_admin_all on public.subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- teacher profiles: admin can read and edit (payment settings)
drop policy if exists teacher_profiles_admin_all on public.teacher_profiles;
create policy teacher_profiles_admin_all on public.teacher_profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- Q&A: admin can read and answer anything
drop policy if exists lesson_questions_admin_read on public.lesson_questions;
create policy lesson_questions_admin_read on public.lesson_questions
  for select using (public.is_admin());

drop policy if exists lesson_questions_admin_update on public.lesson_questions;
create policy lesson_questions_admin_update on public.lesson_questions
  for update using (public.is_admin());

-- progress: admin can read
drop policy if exists progress_admin_read on public.lesson_progress;
create policy progress_admin_read on public.lesson_progress
  for select using (public.is_admin());
