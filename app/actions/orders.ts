"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type OrderState = { error?: string } | null;

const METHODS = ["instapay", "vodafone_cash", "bank_transfer"] as const;
type Method = (typeof METHODS)[number];

export async function createOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) redirect("/login");

  const courseId = String(formData.get("course_id") ?? "");
  const method = String(formData.get("method") ?? "") as Method;
  const reference = String(formData.get("reference") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const file = formData.get("receipt");

  if (!courseId) return { error: "الدورة مش محددة." };
  if (!METHODS.includes(method)) return { error: "اختار طريقة الدفع." };

  const hasFile = file instanceof File && file.size > 0;
  if (!hasFile && !reference) {
    return { error: "ارفع صورة التحويل أو اكتب رقم العملية." };
  }
  if (hasFile) {
    const allowed = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) return { error: "الملف لازم يكون صورة أو PDF." };
    if (file.size > 5 * 1024 * 1024) return { error: "حجم الملف أكبر من ٥ ميجا." };
  }

  const { data: course } = await supabase
    .from("courses")
    .select("id, price, currency, teacher_id")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) return { error: "الدورة مش موجودة." };

  // التحقق من إن طريقة الدفع دي معمول لها إعداد فعلي عند المدرس
  const { data: teacher } = await supabase
    .from("teacher_profiles")
    .select("instapay_handle, vodafone_cash_number, bank_iban")
    .eq("user_id", course.teacher_id)
    .maybeSingle();

  const methodConfigured: Record<Method, boolean> = {
    instapay: Boolean(teacher?.instapay_handle),
    vodafone_cash: Boolean(teacher?.vodafone_cash_number),
    bank_transfer: Boolean(teacher?.bank_iban),
  };

  if (!methodConfigured[method]) {
    return { error: "طريقة الدفع دي مش متاحة حاليًا. اختار طريقة تانية." };
  }

  const { data: pending } = await supabase
    .from("orders")
    .select("id")
    .eq("student_id", auth.user.id)
    .eq("course_id", courseId)
    .eq("status", "pending_review")
    .maybeSingle();

  if (pending) return { error: "فيه طلب قيد المراجعة لنفس الدورة بالفعل. استنى موافقة المدرس." };

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      student_id: auth.user.id,
      kind: "course",
      course_id: courseId,
      amount: course.price,
      currency: course.currency,
      status: "pending_review",
      student_note: note || null,
    })
    .select("id")
    .single();

  if (orderError || !order) {
    return { error: "مقدرناش نسجّل الطلب. جرّب تاني." };
  }

  let receiptPath: string | null = null;
  if (hasFile) {
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().slice(0, 5);
    const path = `${auth.user.id}/${order.id}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(path, file, { contentType: file.type, upsert: true });

    if (!uploadError) receiptPath = path;
  }

  const { error: paymentError } = await supabase.from("payments").insert({
    order_id: order.id,
    method,
    amount: course.price,
    reference_number: reference || null,
    receipt_url: receiptPath,
    status: "pending_review",
  });

  if (paymentError) {
    return { error: "اتسجل الطلب بس إثبات التحويل محتاج إعادة رفع. كلّم الدعم." };
  }

  revalidatePath("/account");
  redirect("/account?sent=1");
}
