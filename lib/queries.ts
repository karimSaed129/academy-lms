import { createClient } from "@/lib/supabase/server";

export type CourseCardData = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  level: string | null;
  price: number;
  currency: string;
  lessonsCount: number;
  durationMinutes: number;
};

export type OutlineLesson = {
  id: string;
  title: string;
  kind: string;
  durationMinutes: number | null;
  isFreePreview: boolean;
};

export type OutlineModule = {
  id: string;
  title: string;
  lessons: OutlineLesson[];
};

export type CourseDetail = CourseCardData & {
  description: string | null;
  modules: OutlineModule[];
};

type OutlineRow = {
  course_id: string;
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

async function getOutline(courseIds: string[]): Promise<OutlineRow[]> {
  if (courseIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_outline")
    .select("course_id, id, module_id, module_title, module_position, title, kind, duration_seconds, is_free_preview, position")
    .in("course_id", courseIds)
    .order("module_position", { ascending: true })
    .order("position", { ascending: true });

  if (error) {
    console.error("course_outline:", error.message);
    return [];
  }
  return (data ?? []) as OutlineRow[];
}

export async function getPublishedCourses(): Promise<CourseCardData[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, slug, title, summary, level, price, currency")
    .eq("is_published", true)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("courses:", error.message);
    return [];
  }

  const courses = data ?? [];
  const outline = await getOutline(courses.map((course) => course.id));

  return courses.map((course) => {
    const rows = outline.filter((row) => row.course_id === course.id);
    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      summary: course.summary,
      level: course.level,
      price: Number(course.price),
      currency: course.currency,
      lessonsCount: rows.length,
      durationMinutes: Math.round(rows.reduce((sum, row) => sum + (row.duration_seconds ?? 0), 0) / 60),
    };
  });
}

export async function getCourseBySlug(slug: string): Promise<CourseDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, slug, title, summary, description, level, price, currency")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !data) return null;

  const rows = (await getOutline([data.id])).filter((row) => row.course_id === data.id);

  const modules: OutlineModule[] = [];
  for (const row of rows) {
    let module = modules.find((item) => item.id === row.module_id);
    if (!module) {
      module = { id: row.module_id, title: row.module_title, lessons: [] };
      modules.push(module);
    }
    module.lessons.push({
      id: row.id,
      title: row.title,
      kind: row.kind,
      durationMinutes: row.duration_seconds ? Math.round(row.duration_seconds / 60) : null,
      isFreePreview: row.is_free_preview,
    });
  }

  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    summary: data.summary,
    description: data.description,
    level: data.level,
    price: Number(data.price),
    currency: data.currency,
    lessonsCount: rows.length,
    durationMinutes: Math.round(rows.reduce((sum, row) => sum + (row.duration_seconds ?? 0), 0) / 60),
    modules,
  };
}
