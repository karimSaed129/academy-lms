"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { makeSerial } from "@/lib/certificates";

export async function issueCertificate(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;

  const { data: viewer } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();

  const role = viewer?.role ?? "student";
  if (role !== "teacher" && role !== "admin") return;

  const courseId = String(formData.get("course_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");
  if (!courseId || !studentId) return;

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, teacher_id")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) return;
  if (role !== "admin" && course.teacher_id !== auth.user.id) return;

  // الشهادة بتتصدر للطالب المشترك فعلًا بس
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id, status")
    .eq("course_id", courseId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (!enrollment || enrollment.status !== "active") return;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", studentId)
    .maybeSingle();

  const scoreRaw = formData.get("score");
  const scoreValue = scoreRaw === null || scoreRaw === "" ? null : Number(scoreRaw);
  const score = scoreValue !== null && Number.isFinite(scoreValue) ? Math.max(0, Math.min(100, Math.round(scoreValue))) : null;

  const base = {
    student_id: studentId,
    course_id: courseId,
    student_name: profile?.full_name ?? "طالب",
    course_title: course.title,
    score,
    issued_by: auth.user.id,
  };

  // لو الشهادة موجودة خلاص، مش بنعمل نسخة تانية (unique على student+course)
  const { data: existing } = await supabase
    .from("certificates")
    .select("serial")
    .eq("student_id", studentId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (existing) {
    revalidatePath("/teacher");
    revalidatePath("/account");
    return;
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { error } = await supabase.from("certificates").insert({ ...base, serial: makeSerial() });
    if (!error) break;
    if (error.code !== "23505") break;
  }

  revalidatePath("/teacher");
  revalidatePath("/account");
}
