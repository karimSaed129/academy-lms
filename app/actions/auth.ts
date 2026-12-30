"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string } | null;

function readFields(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    fullName: String(formData.get("full_name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
  };
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readFields(formData);
  const next = String(formData.get("next") ?? "");

  if (!email || !password) {
    return { error: "اكتب الإيميل وكلمة السر." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "الإيميل أو كلمة السر غلط. جرّب تاني." };
  }

  revalidatePath("/", "layout");
  redirect(next.startsWith("/") ? next : "/account");
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password, fullName, phone } = readFields(formData);

  if (!fullName) return { error: "اكتب اسمك." };
  if (!email) return { error: "اكتب الإيميل." };
  if (password.length < 8) return { error: "كلمة السر لازم ٨ حروف على الأقل." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, phone } },
  });

  if (error) {
    return { error: "مقدرناش نعمل الحساب. جرّب إيميل تاني أو كلمة سر أقوى." };
  }

  // لو تأكيد الإيميل مقفول، الجلسة بتفتح على طول.
  if (!data.session) {
    return { error: "اتعمل الحساب، بس محتاج تأكيد الإيميل قبل الدخول." };
  }

  revalidatePath("/", "layout");
  redirect("/account");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
