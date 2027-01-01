-- الشهادات: رقم مسلسل، صاحبها، الدورة، وتحقق علني بالرقم بس.

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  serial text not null unique,
  student_id uuid not null,
  course_id uuid not null references public.courses(id) on delete cascade,
  student_name text not null,
  course_title text not null,
  score integer,
  issued_by uuid,
  issued_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create index if not exists certificates_student_idx on public.certificates (student_id);
create index if not exists certificates_course_idx on public.certificates (course_id);

alter table public.certificates enable row level security;

-- الطالب بيشوف شهاداته
drop policy if exists certificates_own_read on public.certificates;
create policy certificates_own_read on public.certificates
  for select using (student_id = auth.uid());

-- المدرس بيشوف شهادات دوراته، والأدمن بيشوف الكل
drop policy if exists certificates_staff_read on public.certificates;
create policy certificates_staff_read on public.certificates
  for select using (
    public.is_admin()
    or exists (select 1 from public.courses c where c.id = course_id and c.teacher_id = auth.uid())
  );

drop policy if exists certificates_staff_issue on public.certificates;
create policy certificates_staff_issue on public.certificates
  for insert with check (
    public.is_admin()
    or exists (select 1 from public.courses c where c.id = course_id and c.teacher_id = auth.uid())
  );

-- التحقق العلني: بالرقم المسلسل، وبيرجّع بيانات محدودة بس
create or replace function public.verify_certificate(p_serial text)
returns table (serial text, student_name text, course_title text, score integer, issued_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select c.serial, c.student_name, c.course_title, c.score, c.issued_at
  from public.certificates c
  where upper(c.serial) = upper(trim(p_serial))
  limit 1;
$$;

grant execute on function public.verify_certificate(text) to anon, authenticated;
