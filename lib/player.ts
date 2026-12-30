import { createClient } from "@/lib/supabase/server";
import type {
  ChapterLesson,
  ChapterModule,
  LessonPlayerData,
  PlayerLesson,
} from "@/lib/player-types";

type OutlineRow = {
  id: string;
  module_id: string;
  module_title: string;
  module_position: number;
  title: string;
  kind: string;
  duration_seconds: number | null;
  is_free_preview: boolean;
  position: number;
};

function minutes(seconds: number | null) {
  if (!seconds) return null;
  return Math.round(seconds / 60);
}

// كل بيانات مشغل الحصة: الدرس، الفصول، التقدم، الملاحظات والأسئلة.
// بيرجع "locked" لو الدرس مش من حق الطالب، وnull لو الدرس أو الدورة مش موجودين.
export async function getLessonPlayer(
  slug: string,
  lessonId: string,
  userId: string,
): Promise<LessonPlayerData | "locked" | null> {
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, teacher_id")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (!course) return null;

  const isTeacher = course.teacher_id === userId;

  // الدرس الحالي — سياسة RLS على lessons هي اللي بتقرر لو الطالب يشوفه
  const { data: lessonRow } = await supabase
    .from("lessons")
    .select(
      "id, title, description, kind, duration_seconds, is_free_preview, video_provider, video_asset_id, modules!inner(id, title, course_id)",
    )
    .eq("id", lessonId)
    .maybeSingle();

  if (!lessonRow) return "locked";

  const parentModule = Array.isArray(lessonRow.modules) ? lessonRow.modules[0] : lessonRow.modules;
  if (!parentModule || parentModule.course_id !== course.id) return null;

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id, status, expires_at")
    .eq("student_id", userId)
    .eq("course_id", course.id)
    .maybeSingle();

  const hasAccess =
    isTeacher ||
    Boolean(
      enrollment &&
        enrollment.status === "active" &&
        (!enrollment.expires_at || new Date(enrollment.expires_at) > new Date()),
    );

  const { data: outline } = await supabase
    .from("course_outline")
    .select(
      "id, module_id, module_title, module_position, title, kind, duration_seconds, is_free_preview, position",
    )
    .eq("course_id", course.id)
    .order("module_position", { ascending: true })
    .order("position", { ascending: true });

  const rows = (outline ?? []) as OutlineRow[];

  const { data: progressRows } = rows.length
    ? await supabase
        .from("lesson_progress")
        .select("lesson_id, status, position_seconds, completed_at")
        .eq("student_id", userId)
        .in(
          "lesson_id",
          rows.map((row) => row.id),
        )
    : { data: [] as { lesson_id: string; status: string; position_seconds: number; completed_at: string | null }[] };

  const progressByLesson = new Map((progressRows ?? []).map((row) => [row.lesson_id, row]));

  const modules: ChapterModule[] = [];
  for (const row of rows) {
    let module = modules.find((item) => item.id === row.module_id);
    if (!module) {
      module = { id: row.module_id, title: row.module_title, lessons: [] };
      modules.push(module);
    }
    const lesson: ChapterLesson = {
      id: row.id,
      title: row.title,
      kind: row.kind,
      durationMinutes: minutes(row.duration_seconds),
      locked: !(isTeacher || hasAccess || row.is_free_preview),
      completed: progressByLesson.get(row.id)?.status === "completed",
      isFreePreview: row.is_free_preview,
    };
    module.lessons.push(lesson);
  }

  const flat = modules.flatMap((module) => module.lessons);
  const currentIndex = flat.findIndex((item) => item.id === lessonId);
  const prevUnlocked = currentIndex > 0 ? flat.slice(0, currentIndex).reverse().find((item) => !item.locked) : undefined;
  const nextUnlocked = currentIndex >= 0 ? flat.slice(currentIndex + 1).find((item) => !item.locked) : undefined;

  const [{ data: notes }, { data: questions }] = await Promise.all([
    supabase
      .from("lesson_notes")
      .select("id, body, at_seconds, created_at")
      .eq("lesson_id", lessonId)
      .eq("student_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("lesson_questions")
      .select("id, body, at_seconds, created_at, answer_body")
      .eq("lesson_id", lessonId)
      .eq("student_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const completedCount = flat.filter((item) => item.completed).length;
  const currentProgress = progressByLesson.get(lessonId);

  const lesson: PlayerLesson = {
    id: lessonRow.id,
    title: lessonRow.title,
    description: lessonRow.description,
    kind: lessonRow.kind,
    durationSeconds: lessonRow.duration_seconds,
    isFreePreview: lessonRow.is_free_preview,
    videoProvider: lessonRow.video_provider,
    videoAssetId: lessonRow.video_asset_id,
    moduleTitle: parentModule.title,
  };

  return {
    course: {
      slug: course.slug,
      title: course.title,
      completed: completedCount,
      total: flat.length,
    },
    lesson,
    modules,
    prev: prevUnlocked ? { id: prevUnlocked.id, title: prevUnlocked.title } : null,
    next: nextUnlocked ? { id: nextUnlocked.id, title: nextUnlocked.title } : null,
    notes: (notes ?? []).map((note) => ({
      id: note.id,
      body: note.body,
      atSeconds: note.at_seconds,
      createdAt: note.created_at,
    })),
    questions: (questions ?? []).map((question) => ({
      id: question.id,
      body: question.body,
      atSeconds: question.at_seconds,
      createdAt: question.created_at,
      answer: question.answer_body,
    })),
    initialPosition: currentProgress?.position_seconds ?? 0,
    initialCompleted: currentProgress?.status === "completed",
    bunnyLibraryId: process.env.NEXT_PUBLIC_BUNNY_LIBRARY_ID || null,
  };
}
