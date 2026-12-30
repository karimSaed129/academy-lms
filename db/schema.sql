-- ============================================================================
-- منصة تعليمية لمدرس — مخطط قاعدة البيانات
-- PostgreSQL (متوافق مع Supabase)
--
-- ⚠️ الملف ده مخطط فقط: مش بيتشغّل تلقائيًا على أي قاعدة بيانات.
--    التشغيل الفعلي في المرحلة ١ على مشروع Supabase، وبعد مراجعة.
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================ الأنواع =======================================
create type user_role            as enum ('teacher', 'student', 'admin');
create type lesson_kind          as enum ('video', 'live', 'text', 'quiz', 'assignment');
create type enrollment_source    as enum ('purchase', 'subscription', 'manual_grant');
create type enrollment_status    as enum ('active', 'expired', 'revoked');
create type order_kind           as enum ('course', 'subscription');
create type order_status         as enum ('pending_review', 'approved', 'rejected', 'refunded', 'canceled');
create type payment_method       as enum ('instapay', 'vodafone_cash', 'bank_transfer');
create type payment_status       as enum ('pending_review', 'confirmed', 'rejected');
create type subscription_status  as enum ('pending_review', 'active', 'expired', 'canceled');
create type progress_status      as enum ('not_started', 'in_progress', 'completed');
create type question_kind        as enum ('single_choice', 'multiple_choice', 'true_false', 'short_answer', 'essay');
create type submission_status    as enum ('submitted', 'graded', 'returned');

-- ============================ المستخدمين ====================================
-- يعتمد على auth.users بتاعة Supabase؛ الحساب نفسه (إيميل/باسورد) بيتدار هناك.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        user_role not null default 'student',
  full_name   text not null,
  email       text,
  phone       text unique,
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- بيانات المدرس وهويته التجارية + بيانات استقبال الدفع اليدوي
create table public.teacher_profiles (
  user_id            uuid primary key references public.profiles (id) on delete cascade,
  brand_name         text,
  headline           text,
  bio                text,
  brand_color        text default '#0e7c66',
  logo_url           text,
  support_phone      text,
  instapay_handle    text,
  vodafone_cash_number text,
  bank_name          text,
  bank_account_name  text,
  bank_iban          text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- ============================ المحتوى =======================================
create table public.courses (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null references public.profiles (id) on delete cascade,
  slug         text not null unique,
  title        text not null,
  summary      text,
  description  text,
  cover_url    text,
  level        text,
  price        numeric(10, 2) not null default 0 check (price >= 0),
  currency     char(3) not null default 'EGP',
  is_published boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.modules (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  title      text not null,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.lessons (
  id               uuid primary key default gen_random_uuid(),
  module_id        uuid not null references public.modules (id) on delete cascade,
  title            text not null,
  description      text,
  kind             lesson_kind not null default 'video',
  video_provider   text,                 -- 'bunny' | 'zoom' | null
  video_asset_id   text,                 -- معرّف الفيديو عند مزود الاستضافة (مش الرابط النهائي)
  duration_seconds integer check (duration_seconds >= 0),
  is_free_preview  boolean not null default false,
  is_published     boolean not null default true,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- الحصص المباشرة (Zoom وغيره)
create table public.live_sessions (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses (id) on delete cascade,
  title            text not null,
  provider         text not null default 'zoom',
  join_url         text not null,
  passcode         text,
  starts_at        timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes > 0),
  recording_url    text,
  created_at       timestamptz not null default now()
);

-- ============================ الاشتراكات ====================================
create table public.subscription_plans (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null references public.profiles (id) on delete cascade,
  course_id    uuid references public.courses (id) on delete cascade, -- null = اشتراك على كل دورات المدرس
  name         text not null,
  price        numeric(10, 2) not null check (price >= 0),
  currency     char(3) not null default 'EGP',
  period_days  integer not null default 30 check (period_days > 0),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ============================ الأوردرات والدفع ==============================
create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  order_number     text not null unique default (
                     'ORD-' || to_char(now(), 'YYMMDD') || '-' ||
                     upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
                   ),
  student_id       uuid not null references public.profiles (id) on delete restrict,
  kind             order_kind not null,
  course_id        uuid references public.courses (id) on delete set null,
  plan_id          uuid references public.subscription_plans (id) on delete set null,
  amount           numeric(10, 2) not null check (amount >= 0),
  currency         char(3) not null default 'EGP',
  status           order_status not null default 'pending_review',
  student_note     text,
  reviewed_by      uuid references public.profiles (id),
  reviewed_at      timestamptz,
  rejection_reason text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint orders_target_check check (
    (kind = 'course'       and course_id is not null and plan_id is null) or
    (kind = 'subscription' and plan_id   is not null and course_id is null)
  )
);

-- إثبات التحويل اليدوي: صورة/رقم عملية + مراجعة المدرس
create table public.payments (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  method           payment_method not null,
  amount           numeric(10, 2) not null check (amount >= 0),
  reference_number text,          -- رقم العملية / رقم التحويل
  receipt_url      text,          -- صورة إثبات التحويل في التخزين
  sender_name      text,
  sender_phone     text,
  paid_at          timestamptz,
  status           payment_status not null default 'pending_review',
  reviewed_by      uuid references public.profiles (id),
  reviewed_at      timestamptz,
  created_at       timestamptz not null default now()
);

create table public.subscriptions (
  id         uuid primary key default gen_random_uuid(),
  plan_id    uuid not null references public.subscription_plans (id) on delete restrict,
  student_id uuid not null references public.profiles (id) on delete cascade,
  order_id   uuid references public.orders (id) on delete set null,
  status     subscription_status not null default 'pending_review',
  starts_at  timestamptz,
  ends_at    timestamptz,
  created_at timestamptz not null default now(),
  constraint subscriptions_period_check check (ends_at is null or starts_at is null or ends_at > starts_at)
);

-- ============================ الوصول والتقدم ================================
create table public.enrollments (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  source     enrollment_source not null default 'purchase',
  order_id   uuid references public.orders (id) on delete set null,
  status     enrollment_status not null default 'active',
  starts_at  timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (course_id, student_id)
);

create table public.lesson_progress (
  id               uuid primary key default gen_random_uuid(),
  lesson_id        uuid not null references public.lessons (id) on delete cascade,
  student_id       uuid not null references public.profiles (id) on delete cascade,
  status           progress_status not null default 'not_started',
  position_seconds integer not null default 0 check (position_seconds >= 0),
  completed_at     timestamptz,
  last_viewed_at   timestamptz not null default now(),
  unique (lesson_id, student_id)
);

-- ============================ الاختبارات ====================================
create table public.quizzes (
  id                 uuid primary key default gen_random_uuid(),
  course_id          uuid not null references public.courses (id) on delete cascade,
  lesson_id          uuid references public.lessons (id) on delete set null,
  title              text not null,
  description        text,
  pass_score         integer not null default 50 check (pass_score between 0 and 100),
  max_attempts       integer check (max_attempts is null or max_attempts > 0),
  time_limit_minutes integer check (time_limit_minutes is null or time_limit_minutes > 0),
  is_published       boolean not null default false,
  created_at         timestamptz not null default now()
);

create table public.quiz_questions (
  id       uuid primary key default gen_random_uuid(),
  quiz_id  uuid not null references public.quizzes (id) on delete cascade,
  kind     question_kind not null,
  prompt   text not null,
  points   numeric(5, 2) not null default 1 check (points > 0),
  position integer not null default 0
);

create table public.quiz_options (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  label       text not null,
  is_correct  boolean not null default false,
  position    integer not null default 0
);

create table public.quiz_attempts (
  id             uuid primary key default gen_random_uuid(),
  quiz_id        uuid not null references public.quizzes (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  attempt_number integer not null default 1 check (attempt_number > 0),
  started_at     timestamptz not null default now(),
  submitted_at   timestamptz,
  score          numeric(5, 2) check (score between 0 and 100),
  passed         boolean,
  unique (quiz_id, student_id, attempt_number)
);

create table public.quiz_answers (
  id                  uuid primary key default gen_random_uuid(),
  attempt_id          uuid not null references public.quiz_attempts (id) on delete cascade,
  question_id         uuid not null references public.quiz_questions (id) on delete cascade,
  selected_option_ids uuid[],          -- للاختيار من متعدد
  answer_text         text,            -- للأسئلة المقالية والقصيرة
  is_correct          boolean,
  points_awarded      numeric(5, 2),
  unique (attempt_id, question_id)
);

-- ============================ الواجبات ======================================
create table public.assignments (
  id             uuid primary key default gen_random_uuid(),
  course_id      uuid not null references public.courses (id) on delete cascade,
  lesson_id      uuid references public.lessons (id) on delete set null,
  title          text not null,
  instructions   text,
  attachment_url text,
  due_at         timestamptz,
  max_points     numeric(5, 2) not null default 10 check (max_points > 0),
  is_published   boolean not null default false,
  created_at     timestamptz not null default now()
);

create table public.assignment_submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  content        text,
  attachment_url text,
  submitted_at   timestamptz not null default now(),
  status         submission_status not null default 'submitted',
  grade          numeric(5, 2) check (grade >= 0),
  feedback       text,
  graded_by      uuid references public.profiles (id),
  graded_at      timestamptz,
  unique (assignment_id, student_id)
);

-- ============================ الشهادات ======================================
create table public.certificates (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  serial     text not null unique default ('CERT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  issued_at  timestamptz not null default now(),
  pdf_url    text,
  unique (course_id, student_id)
);

-- ============================ الفهارس =======================================
create index courses_teacher_idx        on public.courses (teacher_id);
create index modules_course_idx         on public.modules (course_id, position);
create index lessons_module_idx         on public.lessons (module_id, position);
create index live_sessions_course_idx   on public.live_sessions (course_id, starts_at);
create index enrollments_student_idx    on public.enrollments (student_id);
create index enrollments_course_idx     on public.enrollments (course_id);
create index orders_student_idx         on public.orders (student_id, created_at desc);
create index orders_status_idx          on public.orders (status, created_at desc);
create index payments_order_idx         on public.payments (order_id);
create index subscriptions_student_idx  on public.subscriptions (student_id, status);
create index progress_student_idx       on public.lesson_progress (student_id);
create index attempts_student_idx       on public.quiz_attempts (student_id, quiz_id);
create index submissions_student_idx    on public.assignment_submissions (student_id);
create index certificates_student_idx   on public.certificates (student_id);

-- ============================ دوال مساعدة ===================================
-- هل الطالب عنده وصول فعلي للدورة؟ (اشتراك في الدورة أو اشتراك شهري شامل)
create or replace function public.has_course_access(p_student uuid, p_course uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.enrollments e
    where e.student_id = p_student
      and e.course_id  = p_course
      and e.status     = 'active'
      and (e.expires_at is null or e.expires_at > now())
  ) or exists (
    select 1
    from public.subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    where s.student_id = p_student
      and s.status     = 'active'
      and (s.ends_at is null or s.ends_at > now())
      and (p.course_id is null or p.course_id = p_course)
  );
$$;

create or replace function public.is_teacher_of(p_course uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.courses c where c.id = p_course and c.teacher_id = p_user
  );
$$;

-- ============================ RLS ===========================================
-- ملاحظة: السياسات دي نقطة بداية للمراجعة في المرحلة ١، مش نهائية.
alter table public.profiles               enable row level security;
alter table public.teacher_profiles       enable row level security;
alter table public.courses                enable row level security;
alter table public.modules                enable row level security;
alter table public.lessons                enable row level security;
alter table public.live_sessions          enable row level security;
alter table public.subscription_plans     enable row level security;
alter table public.orders                 enable row level security;
alter table public.payments               enable row level security;
alter table public.subscriptions          enable row level security;
alter table public.enrollments            enable row level security;
alter table public.lesson_progress        enable row level security;
alter table public.quizzes                enable row level security;
alter table public.quiz_questions         enable row level security;
alter table public.quiz_options           enable row level security;
alter table public.quiz_attempts          enable row level security;
alter table public.quiz_answers           enable row level security;
alter table public.assignments            enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.certificates           enable row level security;

-- الملف الشخصي: كل واحد بيقرأ ويعدّل ملفه
create policy profiles_self_select on public.profiles
  for select using (id = auth.uid());
create policy profiles_self_update on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_self_insert on public.profiles
  for insert with check (id = auth.uid());

-- بيانات المدرس: قراءة عامة (هوية المدرس)، وتعديل لصاحبها
create policy teacher_profiles_public_read on public.teacher_profiles
  for select using (true);
create policy teacher_profiles_owner_write on public.teacher_profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- الدورات: المنشورة للجميع، وغير المنشورة لصاحبها
create policy courses_public_read on public.courses
  for select using (is_published or teacher_id = auth.uid());
create policy courses_teacher_write on public.courses
  for all using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());

-- الوحدات والدروس: تتبع الدورة، والدرس المقفول بيتفتح بالوصول أو لو معاينة مجانية
create policy modules_read on public.modules
  for select using (
    exists (select 1 from public.courses c where c.id = modules.course_id and (c.is_published or c.teacher_id = auth.uid()))
  );
create policy modules_teacher_write on public.modules
  for all using (public.is_teacher_of(course_id, auth.uid()))
  with check (public.is_teacher_of(course_id, auth.uid()));

create policy lessons_read on public.lessons
  for select using (
    exists (
      select 1 from public.modules m
      join public.courses c on c.id = m.course_id
      where m.id = lessons.module_id
        and lessons.is_published
        and (
          c.teacher_id = auth.uid()
          or lessons.is_free_preview
          or public.has_course_access(auth.uid(), c.id)
        )
    )
  );
create policy lessons_teacher_write on public.lessons
  for all using (
    exists (
      select 1 from public.modules m
      where m.id = lessons.module_id and public.is_teacher_of(m.course_id, auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.modules m
      where m.id = lessons.module_id and public.is_teacher_of(m.course_id, auth.uid())
    )
  );

-- الحصص المباشرة: للطلاب اللي عندهم وصول بس
create policy live_sessions_read on public.live_sessions
  for select using (
    public.is_teacher_of(course_id, auth.uid()) or public.has_course_access(auth.uid(), course_id)
  );
create policy live_sessions_teacher_write on public.live_sessions
  for all using (public.is_teacher_of(course_id, auth.uid()))
  with check (public.is_teacher_of(course_id, auth.uid()));

-- خطط الاشتراك: قراءة للجميع للخطط الفعّالة
create policy plans_public_read on public.subscription_plans
  for select using (is_active or teacher_id = auth.uid());
create policy plans_teacher_write on public.subscription_plans
  for all using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());

-- الأوردرات: الطالب بيشوف ويعمل أوردراته، والمدرس بيشوف ويوافق على أوردرات دوراته
create policy orders_student_read on public.orders
  for select using (student_id = auth.uid());
create policy orders_student_insert on public.orders
  for insert with check (student_id = auth.uid());
create policy orders_teacher_read on public.orders
  for select using (
    (course_id is not null and public.is_teacher_of(course_id, auth.uid()))
    or exists (
      select 1 from public.subscription_plans p
      where p.id = orders.plan_id and p.teacher_id = auth.uid()
    )
  );
create policy orders_teacher_update on public.orders
  for update using (
    (course_id is not null and public.is_teacher_of(course_id, auth.uid()))
    or exists (
      select 1 from public.subscription_plans p
      where p.id = orders.plan_id and p.teacher_id = auth.uid()
    )
  );

-- المدفوعات: نفس منطق الأوردر
create policy payments_student_read on public.payments
  for select using (
    exists (select 1 from public.orders o where o.id = payments.order_id and o.student_id = auth.uid())
  );
create policy payments_student_insert on public.payments
  for insert with check (
    exists (
      select 1 from public.orders o
      where o.id = payments.order_id and o.student_id = auth.uid() and o.status = 'pending_review'
    )
  );
create policy payments_teacher_read on public.payments
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = payments.order_id
        and (
          (o.course_id is not null and public.is_teacher_of(o.course_id, auth.uid()))
          or exists (select 1 from public.subscription_plans p where p.id = o.plan_id and p.teacher_id = auth.uid())
        )
    )
  );
create policy payments_teacher_update on public.payments
  for update using (
    exists (
      select 1 from public.orders o
      where o.id = payments.order_id
        and (
          (o.course_id is not null and public.is_teacher_of(o.course_id, auth.uid()))
          or exists (select 1 from public.subscription_plans p where p.id = o.plan_id and p.teacher_id = auth.uid())
        )
    )
  );

-- الاشتراكات: الطالب بيشوف اشتراكاته
create policy subscriptions_student_read on public.subscriptions
  for select using (student_id = auth.uid());
create policy subscriptions_teacher_read on public.subscriptions
  for select using (
    exists (
      select 1 from public.subscription_plans p
      where p.id = subscriptions.plan_id and p.teacher_id = auth.uid()
    )
  );

-- التسجيل في الدورة: الطالب بيشوف تسجيله، والمدرس بيشوف طلاب دوراته
create policy enrollments_student_read on public.enrollments
  for select using (student_id = auth.uid());
create policy enrollments_teacher_read on public.enrollments
  for select using (public.is_teacher_of(course_id, auth.uid()));
create policy enrollments_teacher_write on public.enrollments
  for all using (public.is_teacher_of(course_id, auth.uid()))
  with check (public.is_teacher_of(course_id, auth.uid()));

-- التقدم: الطالب بيكتب تقدمه، والمدرس بيقرأ تقدم طلاب دوراته
create policy progress_student_all on public.lesson_progress
  for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy progress_teacher_read on public.lesson_progress
  for select using (
    exists (
      select 1 from public.lessons l
      join public.modules m on m.id = l.module_id
      where l.id = lesson_progress.lesson_id and public.is_teacher_of(m.course_id, auth.uid())
    )
  );

-- الاختبارات: الطالب بيشوف المنشور اللي عنده وصول له، والمدرس بيدير اختباراته
create policy quizzes_read on public.quizzes
  for select using (
    public.is_teacher_of(course_id, auth.uid())
    or (is_published and public.has_course_access(auth.uid(), course_id))
  );
create policy quizzes_teacher_write on public.quizzes
  for all using (public.is_teacher_of(course_id, auth.uid()))
  with check (public.is_teacher_of(course_id, auth.uid()));

create policy quiz_questions_read on public.quiz_questions
  for select using (
    exists (
      select 1 from public.quizzes q
      where q.id = quiz_questions.quiz_id
        and (public.is_teacher_of(q.course_id, auth.uid())
             or (q.is_published and public.has_course_access(auth.uid(), q.course_id)))
    )
  );
create policy quiz_questions_teacher_write on public.quiz_questions
  for all using (
    exists (select 1 from public.quizzes q where q.id = quiz_questions.quiz_id and public.is_teacher_of(q.course_id, auth.uid()))
  )
  with check (
    exists (select 1 from public.quizzes q where q.id = quiz_questions.quiz_id and public.is_teacher_of(q.course_id, auth.uid()))
  );

create policy quiz_options_read on public.quiz_options
  for select using (
    exists (
      select 1 from public.quiz_questions qq
      join public.quizzes q on q.id = qq.quiz_id
      where qq.id = quiz_options.question_id
        and (public.is_teacher_of(q.course_id, auth.uid())
             or (q.is_published and public.has_course_access(auth.uid(), q.course_id)))
    )
  );
create policy quiz_options_teacher_write on public.quiz_options
  for all using (
    exists (
      select 1 from public.quiz_questions qq
      join public.quizzes q on q.id = qq.quiz_id
      where qq.id = quiz_options.question_id and public.is_teacher_of(q.course_id, auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.quiz_questions qq
      join public.quizzes q on q.id = qq.quiz_id
      where qq.id = quiz_options.question_id and public.is_teacher_of(q.course_id, auth.uid())
    )
  );

create policy attempts_student_all on public.quiz_attempts
  for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy attempts_teacher_read on public.quiz_attempts
  for select using (
    exists (select 1 from public.quizzes q where q.id = quiz_attempts.quiz_id and public.is_teacher_of(q.course_id, auth.uid()))
  );

create policy answers_student_all on public.quiz_answers
  for all using (
    exists (select 1 from public.quiz_attempts a where a.id = quiz_answers.attempt_id and a.student_id = auth.uid())
  )
  with check (
    exists (select 1 from public.quiz_attempts a where a.id = quiz_answers.attempt_id and a.student_id = auth.uid())
  );
create policy answers_teacher_read on public.quiz_answers
  for select using (
    exists (
      select 1 from public.quiz_attempts a
      join public.quizzes q on q.id = a.quiz_id
      where a.id = quiz_answers.attempt_id and public.is_teacher_of(q.course_id, auth.uid())
    )
  );

-- الواجبات وتسليماتها
create policy assignments_read on public.assignments
  for select using (
    public.is_teacher_of(course_id, auth.uid())
    or (is_published and public.has_course_access(auth.uid(), course_id))
  );
create policy assignments_teacher_write on public.assignments
  for all using (public.is_teacher_of(course_id, auth.uid()))
  with check (public.is_teacher_of(course_id, auth.uid()));

create policy submissions_student_all on public.assignment_submissions
  for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy submissions_teacher_read on public.assignment_submissions
  for select using (
    exists (
      select 1 from public.assignments a
      where a.id = assignment_submissions.assignment_id and public.is_teacher_of(a.course_id, auth.uid())
    )
  );
create policy submissions_teacher_update on public.assignment_submissions
  for update using (
    exists (
      select 1 from public.assignments a
      where a.id = assignment_submissions.assignment_id and public.is_teacher_of(a.course_id, auth.uid())
    )
  );

-- الشهادات: الطالب بيشوف شهاداته، والمدرس بيشوف شهادات دوراته
create policy certificates_student_read on public.certificates
  for select using (student_id = auth.uid());
create policy certificates_teacher_read on public.certificates
  for select using (public.is_teacher_of(course_id, auth.uid()));

-- ============================================================================
-- نهاية المخطط
-- ============================================================================

-- ============================ إنشاء الملف الشخصي تلقائيًا ===================
-- كل مستخدم جديد في auth.users بيتعمل له صف في profiles بالدور 'student'،
-- والاسم بياخده من بيانات التسجيل (full_name).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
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

-- ============================ الصلاحيات (GRANTs) ============================
-- RLS بتحدد الصفوف، والـGRANTs بتسمح للدور إنه يحاول أصلاً.
grant usage on schema public to anon, authenticated;

-- قراءة عامة للمحتوى (RLS بتخفي غير المنشور)
grant select on public.courses, public.modules, public.lessons,
                public.subscription_plans
  to anon, authenticated;

-- بيانات المدرس: قراءة للمسجلين، وتعديل لصاحبها بس (RLS)
grant select on public.teacher_profiles to authenticated;
grant insert, update on public.teacher_profiles to authenticated;

-- جداول المستخدم
grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.orders, public.payments to authenticated;
grant select on public.enrollments, public.subscriptions, public.live_sessions,
                public.lesson_progress, public.quizzes, public.quiz_questions,
                public.quiz_options, public.quiz_attempts, public.quiz_answers,
                public.assignments, public.assignment_submissions, public.certificates
  to authenticated;
grant insert, update on public.lesson_progress, public.quiz_attempts,
                         public.quiz_answers, public.assignment_submissions
  to authenticated;

-- المدرس بيدير محتواه ويراجع الطلبات (RLS بتقصر على دوراته)
grant insert, update, delete on public.courses, public.modules, public.lessons,
                                public.live_sessions, public.subscription_plans,
                                public.quizzes, public.quiz_questions, public.quiz_options,
                                public.assignments, public.certificates
  to authenticated;
grant update on public.orders, public.payments, public.enrollments,
                public.assignment_submissions
  to authenticated;
-- المدرس بيفتح الوصول: بيكتب enrollment بعد موافقته على الدفع
grant insert, delete on public.enrollments to authenticated;

-- ============================ التخزين: إثباتات التحويل ======================
-- bucket خاص (مش عام): الطالب بيشوف صورته بس، والمدرس بيشوف صور طلباته.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880,
        array['image/png','image/jpeg','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 5242880;

drop policy if exists receipts_student_insert on storage.objects;
create policy receipts_student_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists receipts_student_read on storage.objects;
create policy receipts_student_read on storage.objects
  for select to authenticated
  using (bucket_id = 'receipts' and owner = auth.uid());

drop policy if exists receipts_teacher_read on storage.objects;
create policy receipts_teacher_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('teacher','admin'))
  );

-- بيانات المدرس (وفيها حسابات استقبال الدفع) للمسجلين بس، مش للزوار
drop policy if exists teacher_profiles_public_read on public.teacher_profiles;
drop policy if exists teacher_profiles_authenticated_read on public.teacher_profiles;
create policy teacher_profiles_authenticated_read on public.teacher_profiles
  for select to authenticated using (true);

-- المدرس بيقرأ بيانات الطلاب اللي عندهم طلبات على دوراته بس
drop policy if exists profiles_teacher_read on public.profiles;
create policy profiles_teacher_read on public.profiles
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      join public.courses c on c.id = o.course_id
      where o.student_id = profiles.id and c.teacher_id = auth.uid()
    )
  );
