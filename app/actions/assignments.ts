"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// تسليم واجب: الطالب بيسلّم/يعدّل تسليمه لواجب في دورة عنده وصول لها.
// RLS: submissions_student_all بتقصر الصفوف على الطالب نفسه، وassignments_read
// بتخفي الواجبات اللي مش منشورة أو مش من دوراته.
export async function submitAssignment(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;

  const assignmentId = String(formData.get("assignment_id") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const link = String(formData.get("link") ?? "").trim();
  if (!assignmentId) return;
  if (!content && !link) return;

  const { data: existing } = await supabase
    .from("assignment_submissions")
    .select("id, status")
    .eq("assignment_id", assignmentId)
    .eq("student_id", auth.user.id)
    .maybeSingle();

  if (existing && existing.status === "graded") return; // المصحح مش بيتعدل

  if (existing) {
    await supabase
      .from("assignment_submissions")
      .update({ content: content || null, attachment_url: link || null, submitted_at: new Date().toISOString(), status: "submitted" })
      .eq("id", existing.id);
  } else {
    await supabase.from("assignment_submissions").insert({
      assignment_id: assignmentId,
      student_id: auth.user.id,
      content: content || null,
      attachment_url: link || null,
      status: "submitted",
    });
  }

  revalidatePath("/assignments");
  revalidatePath("/teacher");
}
