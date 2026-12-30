import { notFound, redirect } from "next/navigation";
import { Backdrop } from "@/components/backdrop";
import { LessonPlayer } from "@/components/lesson-player";
import { createClient } from "@/lib/supabase/server";
import { getLessonPlayer } from "@/lib/player";

// المشغل بيقرأ من الداتابيز وقت الطلب (تقدم الطالب وملاحظاته).
export const instant = false;

type PageParams = { params: Promise<{ slug: string; lessonId: string }> };

export async function generateMetadata({ params }: PageParams) {
  const { lessonId } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("title").eq("id", lessonId).maybeSingle();
  return { title: data?.title ? `${data.title} — نيوتن` : "الحصة — نيوتن" };
}

export default async function LearnPage({ params }: PageParams) {
  const { slug, lessonId } = await params;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?next=/learn/${slug}/${lessonId}`);

  const data = await getLessonPlayer(slug, lessonId, auth.user.id);
  if (data === null) notFound();
  if (data === "locked") redirect(`/courses/${slug}`);

  return (
    <>
      <Backdrop />
      <LessonPlayer {...data} />
    </>
  );
}
