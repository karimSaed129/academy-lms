"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";

const ROLES = ["student", "teacher", "admin"] as const;

async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "admin" || !viewer.isActive) return null;
  return viewer;
}

export async function setUserRole(formData: FormData): Promise<void> {
  const viewer = await requireAdmin();
  if (!viewer) return;

  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!userId || !ROLES.includes(role as (typeof ROLES)[number])) return;
  if (userId === viewer.id) return;

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return;

  revalidatePath("/admin");
}

export async function setUserActive(formData: FormData): Promise<void> {
  const viewer = await requireAdmin();
  if (!viewer) return;

  const userId = String(formData.get("user_id") ?? "");
  const active = String(formData.get("active") ?? "") === "1";
  if (!userId) return;
  if (userId === viewer.id) return;

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", userId);
  if (error) return;

  revalidatePath("/admin");
}


// بيانات استقبال الدفع — الأدمن أو المدرس صاحب الحساب
export async function updatePaymentSettings(formData: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!viewer || (viewer.role !== "admin" && viewer.role !== "teacher") || !viewer.isActive) return;

  const supabase = await createClient();

  // الأدمن بيعدّل بيانات المدرس الأول في الجدول، والمدرس بيعدّل بتاعه
  let targetId = viewer.id;
  if (viewer.role === "admin") {
    const { data: first } = await supabase.from("teacher_profiles").select("user_id").limit(1).maybeSingle();
    if (first?.user_id) targetId = first.user_id;
  }

  const value = (key: string) => {
    const raw = String(formData.get(key) ?? "").trim();
    return raw.length > 0 ? raw : null;
  };

  const patch = {
    instapay_handle: value("instapay"),
    vodafone_cash_number: value("vodafone"),
    bank_name: value("bank_name"),
    bank_iban: value("iban"),
    updated_at: new Date().toISOString(),
  };

  const { data: existing } = await supabase
    .from("teacher_profiles")
    .select("user_id")
    .eq("user_id", targetId)
    .maybeSingle();

  if (existing) {
    await supabase.from("teacher_profiles").update(patch).eq("user_id", targetId);
  } else {
    await supabase.from("teacher_profiles").insert({ user_id: targetId, ...patch });
  }

  revalidatePath("/admin");
  revalidatePath("/teacher");
}
