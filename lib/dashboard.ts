import { createClient } from "@/lib/supabase/server";

export type Stat = {
  key: string;
  label: string;
  value: string;
  scale: string;
  direction?: "up" | "down" | "flat";
};

export type ContinueCard =
  | { state: "continue"; courseSlug: string; courseTitle: string; lessonId: string; lessonTitle: string; moduleTitle: string; positionSeconds: number; progressPct: number }
  | { state: "expired"; courseSlug: string; courseTitle: string }
  | { state: "empty" };

export type WeekItem = {
  id: string;
  title: string;
  courseTitle: string;
  kind: "live" | "assignment";
  at: string;
  state: "late" | "upcoming" | "done";
};

export type Badge = { id: string; label: string; earned: boolean; hint: string };

export type ResultRow = { id: string; title: string; score: number | null; max: number; at: string | null };

export type Dashboard = {
  displayName: string;
  continueCard: ContinueCard;
  dueAssignment: { title: string; dueAt: string } | null;
  stats: Stat[];
  badges: Badge[];
  week: WeekItem[];
  upcoming: { id: string; title: string; courseTitle: string; dueAt: string; kind: "assignment" | "quiz" }[];
  results: ResultRow[];
  courses: { slug: string; title: string; lessons: number; completed: number; pct: number }[];
};

const DAY = 24 * 60 * 60 * 1000;

function formatHours(minutes: number) {
  const hours = minutes / 60;
  if (hours >= 10) return `${Math.round(hours)}`;
  return hours.toFixed(1).replace(/\.0$/, "");
}

export async function getDashboard(userId: string, fallbackName: string): Promise<Dashboard> {
  const supabase = await createClient();

  const [{ data: profile }, { data: enrollments }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    supabase
      .from("enrollments")
      .select("course_id, status, expires_at, courses(id, slug, title)")
      .eq("student_id", userId),
  ]);

  const activeCourseIds = (enrollments ?? [])
    .filter((row) => row.status === "active" && (!row.expires_at || new Date(row.expires_at) > new Date()))
    .map((row) => row.course_id);

  const courseMeta = new Map<string, { slug: string; title: string }>();
  for (const row of enrollments ?? []) {
    const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
    if (course) courseMeta.set(row.course_id, { slug: course.slug, title: course.title });
  }

  const empty: Dashboard = {
    displayName: profile?.full_name || fallbackName,
    continueCard: { state: "empty" },
    dueAssignment: null,
    stats: [
      { key: "progress", label: "الإنجاز", value: "0", scale: "من 100" },
      { key: "watch", label: "ساعات المشاهدة", value: "0", scale: "من 0 ساعة" },
      { key: "attendance", label: "الحضور", value: "0", scale: "من 0 حصة" },
      { key: "score", label: "متوسط الدرجات", value: "—", scale: "من 100" },
    ],
    badges: [],
    week: [],
    upcoming: [],
    results: [],
    courses: [],
  };

  if (activeCourseIds.length === 0) {
    const expired = (enrollments ?? []).find((row) => row.status !== "active" || (row.expires_at && new Date(row.expires_at) <= new Date()));
    if (expired) {
      const meta = courseMeta.get(expired.course_id);
      empty.continueCard = { state: "expired", courseSlug: meta?.slug ?? "", courseTitle: meta?.title ?? "الدورة" };
    }
    return empty;
  }

  const [{ data: outline }, { data: progress }, { data: live }, { data: assignments }, { data: attempts }] =
    await Promise.all([
      supabase
        .from("course_outline")
        .select("id, course_id, module_title, module_position, title, kind, duration_seconds, position")
        .in("course_id", activeCourseIds)
        .order("module_position", { ascending: true })
        .order("position", { ascending: true }),
      supabase
        .from("lesson_progress")
        .select("lesson_id, status, position_seconds, completed_at")
        .eq("student_id", userId),
      supabase
        .from("live_sessions")
        .select("id, course_id, title, starts_at, duration_minutes")
        .in("course_id", activeCourseIds)
        .order("starts_at", { ascending: true }),
      supabase
        .from("assignments")
        .select("id, course_id, title, due_at")
        .in("course_id", activeCourseIds)
        .eq("is_published", true)
        .order("due_at", { ascending: true }),
      supabase
        .from("quiz_attempts")
        .select("id, quiz_id, score, submitted_at, quizzes(title, course_id)")
        .eq("student_id", userId)
        .order("submitted_at", { ascending: false })
        .limit(6),
    ]);

  const lessons = outline ?? [];
  const progressByLesson = new Map((progress ?? []).map((row) => [row.lesson_id, row]));

  const completed = lessons.filter((lesson) => progressByLesson.get(lesson.id)?.status === "completed");
  const completionPct = lessons.length > 0 ? Math.round((completed.length / lessons.length) * 100) : 0;

  const watchedMinutes =
    completed.reduce((sum, lesson) => sum + Math.round((lesson.duration_seconds ?? 0) / 60), 0) +
    lessons.reduce((sum, lesson) => {
      const row = progressByLesson.get(lesson.id);
      if (!row || row.status === "completed") return sum;
      return sum + Math.round((row.position_seconds ?? 0) / 60);
    }, 0);

  const totalMinutes = lessons.reduce((sum, lesson) => sum + Math.round((lesson.duration_seconds ?? 0) / 60), 0);

  const liveLessons = lessons.filter((lesson) => lesson.kind === "live");
  const liveAttended = liveLessons.filter((lesson) => progressByLesson.get(lesson.id)?.status === "completed").length;
  const attendancePct = liveLessons.length > 0 ? Math.round((liveAttended / liveLessons.length) * 100) : 0;

  const scored = (attempts ?? []).filter((attempt) => typeof attempt.score === "number");
  const avgScore = scored.length > 0 ? Math.round(scored.reduce((sum, a) => sum + Number(a.score), 0) / scored.length) : null;

  // كارت الاستكمال: آخر درس بدأه الطالب، وإلا أول درس لسه مفتوح
  const started = lessons
    .map((lesson) => ({ lesson, row: progressByLesson.get(lesson.id) }))
    .filter((item) => item.row && item.row.status !== "completed" && (item.row.position_seconds ?? 0) > 0)
    .sort((a, b) => new Date(b.row!.completed_at ?? 0).getTime() - new Date(a.row!.completed_at ?? 0).getTime());

  const nextLesson = started[0]?.lesson ?? lessons.find((lesson) => progressByLesson.get(lesson.id)?.status !== "completed");

  let continueCard: ContinueCard = { state: "empty" };
  if (nextLesson) {
    const meta = courseMeta.get(nextLesson.course_id);
    const courseLessons = lessons.filter((lesson) => lesson.course_id === nextLesson.course_id);
    const courseDone = courseLessons.filter((lesson) => progressByLesson.get(lesson.id)?.status === "completed").length;
    continueCard = {
      state: "continue",
      courseSlug: meta?.slug ?? "",
      courseTitle: meta?.title ?? "الدورة",
      lessonId: nextLesson.id,
      lessonTitle: nextLesson.title,
      moduleTitle: nextLesson.module_title,
      positionSeconds: progressByLesson.get(nextLesson.id)?.position_seconds ?? 0,
      progressPct: courseLessons.length > 0 ? Math.round((courseDone / courseLessons.length) * 100) : 0,
    };
  }

  const now = Date.now();
  const dueAssignment =
    (assignments ?? []).find((assignment) => assignment.due_at && new Date(assignment.due_at).getTime() >= now) ?? null;

  const week: WeekItem[] = [];
  const weekEnd = now + 7 * DAY;
  for (const session of live ?? []) {
    const at = new Date(session.starts_at).getTime();
    if (at < now - 7 * DAY || at > weekEnd) continue;
    week.push({
      id: `live-${session.id}`,
      title: session.title,
      courseTitle: courseMeta.get(session.course_id)?.title ?? "",
      kind: "live",
      at: session.starts_at,
      state: at < now ? "late" : "upcoming",
    });
  }
  for (const assignment of assignments ?? []) {
    if (!assignment.due_at) continue;
    const at = new Date(assignment.due_at).getTime();
    if (at < now - 7 * DAY || at > weekEnd) continue;
    week.push({
      id: `assignment-${assignment.id}`,
      title: assignment.title,
      courseTitle: courseMeta.get(assignment.course_id)?.title ?? "",
      kind: "assignment",
      at: assignment.due_at,
      state: at < now ? "late" : "upcoming",
    });
  }
  week.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  const results: ResultRow[] = (attempts ?? []).map((attempt) => {
    const quiz = Array.isArray(attempt.quizzes) ? attempt.quizzes[0] : attempt.quizzes;
    return {
      id: attempt.id,
      title: quiz?.title ?? "اختبار",
      score: attempt.score === null ? null : Number(attempt.score),
      max: 100,
      at: attempt.submitted_at,
    };
  });

  const badges: Badge[] = [
    { id: "first-step", label: "أول خطوة", hint: "خلّصت أول درس", earned: completed.length >= 1 },
    { id: "regular", label: "منتظم", hint: "حضور ٨٠٪ أو أكتر", earned: attendancePct >= 80 && liveLessons.length > 0 },
    { id: "half-way", label: "نص الطريق", hint: "٥٠٪ من المنهج", earned: completionPct >= 50 },
    { id: "problem-solver", label: "حلّال مسائل", hint: "امتحان بدرجة ٨٥٪+", earned: scored.some((a) => Number(a.score) >= 85) },
    { id: "consistent", label: "مذاكرة أسبوعية", hint: "٥ دروس في أسبوع", earned: completed.length >= 5 },
    { id: "finisher", label: "ختمت المنهج", hint: "١٠٠٪ إنجاز", earned: completionPct >= 100 },
  ];

  const courses = activeCourseIds.map((courseId) => {
    const meta = courseMeta.get(courseId);
    const courseLessons = lessons.filter((lesson) => lesson.course_id === courseId);
    const done = courseLessons.filter((lesson) => progressByLesson.get(lesson.id)?.status === "completed").length;
    return {
      slug: meta?.slug ?? "",
      title: meta?.title ?? "دورة",
      lessons: courseLessons.length,
      completed: done,
      pct: courseLessons.length > 0 ? Math.round((done / courseLessons.length) * 100) : 0,
    };
  });

  return {
    displayName: profile?.full_name || fallbackName,
    continueCard,
    dueAssignment: dueAssignment?.due_at ? { title: dueAssignment.title, dueAt: dueAssignment.due_at } : null,
    stats: [
      { key: "progress", label: "الإنجاز", value: String(completionPct), scale: `من 100 · ${completed.length} من ${lessons.length} درس` },
      { key: "watch", label: "ساعات المشاهدة", value: formatHours(watchedMinutes), scale: `من ${formatHours(totalMinutes)} ساعة مسجلة` },
      { key: "attendance", label: "الحضور", value: String(attendancePct), scale: `من 100 · ${liveAttended} من ${liveLessons.length} حصة` },
      { key: "score", label: "متوسط الدرجات", value: avgScore === null ? "—" : String(avgScore), scale: "من 100 · آخر المحاولات" },
    ],
    badges,
    week,
    upcoming: (assignments ?? [])
      .filter((assignment) => assignment.due_at && new Date(assignment.due_at).getTime() >= now)
      .slice(0, 4)
      .map((assignment) => ({
        id: assignment.id,
        title: assignment.title,
        courseTitle: courseMeta.get(assignment.course_id)?.title ?? "",
        dueAt: assignment.due_at!,
        kind: "assignment" as const,
      })),
    results,
    courses,
  };
}
