import { createClient } from "@/lib/supabase/server";

export type Role = "student" | "teacher" | "admin";

export type Viewer = {
  id: string;
  email: string | null;
  fullName: string;
  role: Role;
  isActive: boolean;
};

// المستخدم الحالي ودوره — الدور بيتقرأ من الداتابيز مش من الواجهة
export async function getViewer(): Promise<Viewer | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, is_active")
    .eq("id", auth.user.id)
    .maybeSingle();

  return {
    id: auth.user.id,
    email: auth.user.email ?? null,
    fullName: profile?.full_name ?? auth.user.email?.split("@")[0] ?? "طالب",
    role: (profile?.role as Role) ?? "student",
    isActive: profile?.is_active ?? true,
  };
}

export function roleLabel(role: Role) {
  return role === "admin" ? "أدمن" : role === "teacher" ? "معلم" : "طالب";
}
