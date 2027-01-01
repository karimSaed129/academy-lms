"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type AuthState } from "@/app/actions/auth";

type Props = { mode: "login" | "signup"; next?: string };

export function AuthForm({ mode, next }: Props) {
  const action = mode === "login" ? signIn : signUp;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, null);

  return (
    <form action={formAction} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {mode === "signup" && (
        <>
          <Field label="الاسم" name="full_name" type="text" placeholder="اسمك الكامل" required />
          <Field label="رقم الموبايل (اختياري)" name="phone" type="tel" placeholder="01xxxxxxxxx" />
        </>
      )}

      <Field label="الإيميل" name="email" type="email" placeholder="you@example.com" required />
      <Field
        label="كلمة السر"
        name="password"
        type="password"
        placeholder={mode === "signup" ? "٨ حروف على الأقل" : "كلمة السر"}
        required
      />

      {state?.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-[#111726] transition hover:bg-brand-dark disabled:opacity-60"
      >
        {pending ? "لحظة…" : mode === "login" ? "تسجيل الدخول" : "إنشاء الحساب"}
      </button>

      <p className="text-center text-sm text-ink/70">
        {mode === "login" ? (
          <>
            معندكش حساب؟{" "}
            <Link href="/signup" className="font-semibold text-brand-deep hover:underline">
              اعمل حساب
            </Link>
          </>
        ) : (
          <>
            عندك حساب؟{" "}
            <Link href="/login" className="font-semibold text-brand-deep hover:underline">
              سجّل دخول
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

function Field({
  label,
  name,
  type,
  placeholder,
  required,
}: {
  label: string;
  name: string;
  type: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink/80">{label}</span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
      />
    </label>
  );
}
