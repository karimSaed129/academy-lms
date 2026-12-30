-- ============================================================================
-- مشغل الحصة: ملاحظات الطالب + أسئلة الطلبة وردود المدرس
-- التاريخ: ٣٠ ديسمبر ٢٠٢٦
-- ============================================================================

-- ============================ ملاحظات الطالب على الدرس ======================
create table if not exists public.lesson_notes (
  id         uuid primary key default gen_random_uuid(),
  lesson_id  uuid not null references public.lessons (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 2000),
  at_seconds integer check (at_seconds is null or at_seconds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists lesson_notes_student_idx on public.lesson_notes (student_id, created_at desc);
create index if not exists lesson_notes_lesson_idx  on public.lesson_notes (lesson_id, at_seconds);

-- ============================ أسئلة الطلبة وردود المدرس =====================
create table if not exists public.lesson_questions (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references public.lessons (id) on delete cascade,
  student_id  uuid not null references public.profiles (id) on delete cascade,
  body        text not null check (char_length(btrim(body)) between 1 and 2000),
  at_seconds  integer check (at_seconds is null or at_seconds >= 0),
  answer_body text,
  answered_by uuid references public.profiles (id),
  answered_at timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists lesson_questions_lesson_idx  on public.lesson_questions (lesson_id, created_at desc);
create index if not exists lesson_questions_student_idx on public.lesson_questions (student_id, created_at desc);

-- ============================ RLS ===========================================
alter table public.lesson_notes     enable row level security;
alter table public.lesson_questions enable row level security;

drop policy if exists lesson_notes_student_all on public.lesson_notes;
create policy lesson_notes_student_all on public.lesson_notes
  for all using (student_id = auth.uid()) with check (student_id = auth.uid());

drop policy if exists lesson_notes_teacher_read on public.lesson_notes;
create policy lesson_notes_teacher_read on public.lesson_notes
  for select using (
    exists (
      select 1 from public.lessons l
      join public.modules m on m.id = l.module_id
      where l.id = lesson_notes.lesson_id and public.is_teacher_of(m.course_id, auth.uid())
    )
  );

drop policy if exists lesson_questions_student_read on public.lesson_questions;
create policy lesson_questions_student_read on public.lesson_questions
  for select using (student_id = auth.uid());

drop policy if exists lesson_questions_student_insert on public.lesson_questions;
create policy lesson_questions_student_insert on public.lesson_questions
  for insert with check (student_id = auth.uid());

drop policy if exists lesson_questions_teacher_read on public.lesson_questions;
create policy lesson_questions_teacher_read on public.lesson_questions
  for select using (
    exists (
      select 1 from public.lessons l
      join public.modules m on m.id = l.module_id
      where l.id = lesson_questions.lesson_id and public.is_teacher_of(m.course_id, auth.uid())
    )
  );

drop policy if exists lesson_questions_teacher_answer on public.lesson_questions;
create policy lesson_questions_teacher_answer on public.lesson_questions
  for update using (
    exists (
      select 1 from public.lessons l
      join public.modules m on m.id = l.module_id
      where l.id = lesson_questions.lesson_id and public.is_teacher_of(m.course_id, auth.uid())
    )
  );

-- ============================ الصلاحيات =====================================
grant select, insert, update, delete on public.lesson_notes to authenticated;
grant select, insert on public.lesson_questions to authenticated;
grant update on public.lesson_questions to authenticated;
