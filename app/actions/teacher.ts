"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function requireTeacher() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { supabase, user: null, teacher: false };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();

  return { supabase, user: auth.user, teacher: profile?.role === "teacher" || profile?.role === "admin" };
}

export async function reviewOrder(formData: FormData) {
  const { supabase, user, teacher } = await requireTeacher();
  if (!user || !teacher) return;

  const orderId = String(formData.get("order_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!orderId || !["approve", "reject"].includes(decision)) return;

  const { data: order } = await supabase
    .from("orders")
    .select("id, course_id, student_id, status")
    .eq("id", orderId)
    .maybeSingle();

  if (!order || order.status !== "pending_review") return;

  // RLS بتتأكد إن المدرس صاحب الدورة، بس بنتحقق هنا كمان.
  const { data: course } = await supabase
    .from("courses")
    .select("id, teacher_id")
    .eq("id", order.course_id ?? "")
    .maybeSingle();

  if (!course || course.teacher_id !== user.id) return;

  if (decision === "approve") {
    await supabase
      .from("orders")
      .update({ status: "approved", reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("id", order.id);

    await supabase
      .from("payments")
      .update({ status: "confirmed", reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("order_id", order.id);

    await supabase.from("enrollments").upsert(
      {
        course_id: order.course_id,
        student_id: order.student_id,
        source: "purchase",
        order_id: order.id,
        status: "active",
      },
      { onConflict: "course_id,student_id" },
    );
  } else {
    await supabase
      .from("orders")
      .update({
        status: "rejected",
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        rejection_reason: reason || null,
      })
      .eq("id", order.id);

    await supabase
      .from("payments")
      .update({ status: "rejected", reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("order_id", order.id);
  }

  revalidatePath("/teacher");
  revalidatePath("/account");
}


// رد المدرس على سؤال طالب في درس من دروسه (RLS بتقصرها على دوراته)
export async function answerQuestion(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;

  const questionId = String(formData.get("question_id") ?? "");
  const body = String(formData.get("answer") ?? "").trim();
  if (!questionId || !body) return;

  await supabase
    .from("lesson_questions")
    .update({ answer_body: body, answered_by: auth.user.id, answered_at: new Date().toISOString() })
    .eq("id", questionId);

  revalidatePath("/teacher");
}


// تصحيح تسليم واجب: الدرجة والملاحظة (RLS بتقصرها على تسليمات دورات المعلم)
export async function gradeSubmission(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;

  const submissionId = String(formData.get("submission_id") ?? "");
  const grade = Number(formData.get("grade") ?? "");
  const feedback = String(formData.get("feedback") ?? "").trim();
  if (!submissionId || !Number.isFinite(grade)) return;

  await supabase
    .from("assignment_submissions")
    .update({
      grade,
      feedback: feedback || null,
      status: "graded",
      graded_by: auth.user.id,
      graded_at: new Date().toISOString(),
    })
    .eq("id", submissionId);

  revalidatePath("/teacher");
  revalidatePath("/assignments");
}
