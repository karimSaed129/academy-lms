import { createClient } from "@/lib/supabase/server";

export type Certificate = {
  serial: string;
  student_name: string;
  course_title: string;
  score: number | null;
  issued_at: string;
};

const SERIAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// رقم مسلسل مقروء: NWT-2027-K7M2QX
export function makeSerial(date = new Date()) {
  let tail = "";
  for (let index = 0; index < 6; index += 1) {
    tail += SERIAL_ALPHABET[Math.floor(Math.random() * SERIAL_ALPHABET.length)];
  }
  return `NWT-${date.getFullYear()}-${tail}`;
}

// التحقق شغال للزائر الغريب كمان (دالة security definer على السيرفر)
export async function getCertificate(serial: string): Promise<Certificate | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("verify_certificate", { p_serial: serial });
  if (error || !data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return (row as Certificate | undefined) ?? null;
}

export async function getMyCertificates(studentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("certificates")
    .select("serial, course_title, score, issued_at")
    .eq("student_id", studentId)
    .order("issued_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as { serial: string; course_title: string; score: number | null; issued_at: string }[];
}
