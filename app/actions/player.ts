"use server";

import { createClient } from "@/lib/supabase/server";

export type SaveProgressResult = { ok: boolean; error?: string };
export type AddNoteResult =
  | { ok: true; note: { id: string; body: string; atSeconds: number | null; createdAt: string } }
  | { ok: false; error: string };
export type AskQuestionResult =
  | { ok: true; question: { id: string; body: string; atSeconds: number | null; createdAt: string; answer: null } }
  | { ok: false; error: string };

function cleanSeconds(value: unknown) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return null;
  return Math.floor(number);
}

// الدرس لازم يكون مقروء للطالب (نفس سياسة RLS اللي بتخفي الدروس المقفولة)
async function canReachLesson(
  supabase: Awaited<ReturnType<typeof createClient>>,
  lessonId: string,
) {
  const { data } = await supabase.from("lessons").select("id").eq("id", lessonId).maybeSingle();
  return Boolean(data);
}

export async function saveProgress(
  lessonId: string,
  positionSeconds: number,
  completed: boolean,
): Promise<SaveProgressResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "محتاج تسجيل دخول." };

  const position = Math.max(0, Math.floor(Number(positionSeconds) || 0));
  const now = new Date().toISOString();

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      lesson_id: lessonId,
      student_id: auth.user.id,
      status: completed ? "completed" : "in_progress",
      position_seconds: position,
      completed_at: completed ? now : null,
      last_viewed_at: now,
    },
    { onConflict: "lesson_id,student_id" },
  );

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function addNote(
  lessonId: string,
  body: string,
  atSeconds: number | null,
): Promise<AddNoteResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "محتاج تسجيل دخول." };

  const text = body.trim();
  if (!text) return { ok: false, error: "اكتب الملاحظة الأول." };
  if (text.length > 2000) return { ok: false, error: "الملاحظة طويلة — ٢٠٠٠ حرف كحد أقصى." };
  if (!(await canReachLesson(supabase, lessonId))) return { ok: false, error: "الدرس مش متاح." };

  const { data, error } = await supabase
    .from("lesson_notes")
    .insert({
      lesson_id: lessonId,
      student_id: auth.user.id,
      body: text,
      at_seconds: cleanSeconds(atSeconds),
    })
    .select("id, body, at_seconds, created_at")
    .single();

  if (error || !data) return { ok: false, error: "مقدرناش نحفظ الملاحظة. جرّب تاني." };

  return {
    ok: true,
    note: { id: data.id, body: data.body, atSeconds: data.at_seconds, createdAt: data.created_at },
  };
}

export async function deleteNote(noteId: string): Promise<SaveProgressResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "محتاج تسجيل دخول." };

  const { error } = await supabase.from("lesson_notes").delete().eq("id", noteId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function askQuestion(
  lessonId: string,
  body: string,
  atSeconds: number | null,
): Promise<AskQuestionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "محتاج تسجيل دخول." };

  const text = body.trim();
  if (!text) return { ok: false, error: "اكتب سؤالك الأول." };
  if (text.length > 2000) return { ok: false, error: "السؤال طويل — ٢٠٠٠ حرف كحد أقصى." };
  if (!(await canReachLesson(supabase, lessonId))) return { ok: false, error: "الدرس مش متاح." };

  const { data, error } = await supabase
    .from("lesson_questions")
    .insert({
      lesson_id: lessonId,
      student_id: auth.user.id,
      body: text,
      at_seconds: cleanSeconds(atSeconds),
    })
    .select("id, body, at_seconds, created_at")
    .single();

  if (error || !data) return { ok: false, error: "مقدرناش نبعت السؤال. جرّب تاني." };

  return {
    ok: true,
    question: {
      id: data.id,
      body: data.body,
      atSeconds: data.at_seconds,
      createdAt: data.created_at,
      answer: null,
    },
  };
}
