"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// كل الدوال دي محمية بسياسات RLS: المعلم بيعدّل دوراته بس، والأدمن الكل.

async function currentUser() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  return { supabase, userId: auth.user?.id ?? null };
}

export async function createModule(formData: FormData): Promise<void> {
  const { supabase, userId } = await currentUser();
  if (!userId) return;

  const courseId = String(formData.get("course_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!courseId || !title) return;

  const { data: last } = await supabase
    .from("modules")
    .select("position")
    .eq("course_id", courseId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  await supabase.from("modules").insert({
    course_id: courseId,
    title,
    position: (last?.position ?? 0) + 1,
  });

  revalidatePath("/teacher");
}

export async function createLesson(formData: FormData): Promise<void> {
  const { supabase, userId } = await currentUser();
  if (!userId) return;

  const moduleId = String(formData.get("module_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const kind = String(formData.get("kind") ?? "video");
  const minutes = Number(formData.get("minutes") ?? 0);
  const freePreview = formData.get("free_preview") === "1";
  if (!moduleId || !title) return;

  const { data: last } = await supabase
    .from("lessons")
    .select("position")
    .eq("module_id", moduleId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  await supabase.from("lessons").insert({
    module_id: moduleId,
    title,
    kind: ["video", "live", "text", "quiz", "assignment"].includes(kind) ? kind : "video",
    duration_seconds: Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes * 60) : null,
    is_free_preview: freePreview,
    is_published: true,
    position: (last?.position ?? 0) + 1,
  });

  revalidatePath("/teacher");
}

// ترتيب الدرس: بيبدّل الترتيب مع اللي قبله أو اللي بعده في نفس الوحدة
export async function moveLesson(formData: FormData): Promise<void> {
  const { supabase, userId } = await currentUser();
  if (!userId) return;

  const lessonId = String(formData.get("lesson_id") ?? "");
  const direction = String(formData.get("direction") ?? "up");
  if (!lessonId) return;

  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, module_id, position")
    .eq("id", lessonId)
    .maybeSingle();
  if (!lesson) return;

  const { data: siblings } = await supabase
    .from("lessons")
    .select("id, position")
    .eq("module_id", lesson.module_id)
    .order("position", { ascending: true });
  if (!siblings || siblings.length < 2) return;

  const index = siblings.findIndex((row) => row.id === lessonId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= siblings.length) return;

  const a = siblings[index];
  const b = siblings[swapWith];

  await supabase.from("lessons").update({ position: b.position }).eq("id", a.id);
  await supabase.from("lessons").update({ position: a.position }).eq("id", b.id);

  revalidatePath("/teacher");
}

export async function toggleLessonFlag(formData: FormData): Promise<void> {
  const { supabase, userId } = await currentUser();
  if (!userId) return;

  const lessonId = String(formData.get("lesson_id") ?? "");
  const field = String(formData.get("field") ?? "");
  const next = String(formData.get("next") ?? "") === "1";
  if (!lessonId || (field !== "is_published" && field !== "is_free_preview")) return;

  await supabase.from("lessons").update({ [field]: next }).eq("id", lessonId);
  revalidatePath("/teacher");
}

// لينك الفيديو: رابط مباشر (mp4/hls) دلوقتي، ولينك Bunny بعد ما نربطه
export async function setLessonVideo(formData: FormData): Promise<void> {
  const { supabase, userId } = await currentUser();
  if (!userId) return;

  const lessonId = String(formData.get("lesson_id") ?? "");
  const url = String(formData.get("video_url") ?? "").trim();
  if (!lessonId) return;

  if (!url) {
    await supabase.from("lessons").update({ video_provider: null, video_asset_id: null }).eq("id", lessonId);
  } else if (/^https?:\/\//i.test(url)) {
    await supabase.from("lessons").update({ video_provider: "url", video_asset_id: url }).eq("id", lessonId);
  }

  revalidatePath("/teacher");
}
