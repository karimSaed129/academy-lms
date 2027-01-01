-- الشهادات: الجدول موجود من الأول (id, course_id, student_id, serial, issued_at, pdf_url).
-- هنا بنزوّد بيانات الشهادة المطبوعة + التحقق العلني + الصلاحيات.

alter table public.certificates
  add column if not exists student_name text,
  add column if not exists course_title text,
  add column if not exists score integer,
  add column if not exists issued_by uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.certificates'::regclass
      and contype = 'u'
      and conname = 'certificates_student_course_key'
  ) then
    alter table public.certificates
      add constraint certificates_student_course_key unique (student_id, course_id);
  end if;
end $$;

create index if not exists certificates_student_idx on public.certificates (student_id);
create index if not exists certificates_course_idx on public.certificates (course_id);

alter table public.certificates enable row level security;

drop policy if exists certificates_own_read on public.certificates;
create policy certificates_own_read on public.certificates
  for select using (student_id = auth.uid());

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
  select
    c.serial,
    coalesce(c.student_name, 'طالب') as student_name,
    coalesce(c.course_title, co.title, 'دورة') as course_title,
    c.score,
    c.issued_at
  from public.certificates c
  left join public.courses co on co.id = c.course_id
  where upper(c.serial) = upper(trim(p_serial))
  limit 1;
$$;

grant execute on function public.verify_certificate(text) to anon, authenticated;
