"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";

export type AdminActionResult = { ok: boolean; error?: string };

const ROLES = ["student", "teacher", "admin"] as const;

async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "admin" || !viewer.isActive) return null;
  return viewer;
}

export async function setUserRole(formData: FormData): Promise<AdminActionResult> {
  const viewer = await requireAdmin();
  if (!viewer) return { ok: false, error: "مش من حقك." };

  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!userId || !ROLES.includes(role as (typeof ROLES)[number])) return { ok: false, error: "بيانات ناقصة." };
  if (userId === viewer.id) return { ok: false, error: "مش تغيّر دورك إنت." };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  return { ok: true };
}

export async function setUserActive(formData: FormData): Promise<AdminActionResult> {
  const viewer = await requireAdmin();
  if (!viewer) return { ok: false, error: "مش من حقك." };

  const userId = String(formData.get("user_id") ?? "");
  const active = String(formData.get("active") ?? "") === "1";
  if (!userId) return { ok: false, error: "بيانات ناقصة." };
  if (userId === viewer.id) return { ok: false, error: "مش توقف حسابك إنت." };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", userId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  return { ok: true };
}
