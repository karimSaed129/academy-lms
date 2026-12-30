"use client";

import { useActionState } from "react";
import { createOrder, type OrderState } from "@/app/actions/orders";

export type PaymentMethodOption = { id: string; label: string };

export function CheckoutForm({
  courseId,
  price,
  currency,
  methods,
}: {
  courseId: string;
  price: number;
  currency: string;
  methods: PaymentMethodOption[];
}) {
  const [state, formAction, pending] = useActionState<OrderState, FormData>(createOrder, null);

  return (
    <form action={formAction} className="h-fit rounded-2xl border border-line bg-white p-6">
      <input type="hidden" name="course_id" value={courseId} />

      <h2 className="text-lg font-extrabold text-ink">إثبات التحويل</h2>
      <p className="mt-1 text-sm text-ink/70">
        المبلغ المطلوب: {price.toLocaleString("ar-EG")} {currency === "EGP" ? "ج.م" : currency}
      </p>

      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-medium text-ink/80">حوّلت إزاي؟</legend>
        <div className="space-y-2">
          {methods.map((method, index) => (
            <label
              key={method.id}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3 py-2 text-sm hover:border-brand"
            >
              <input
                type="radio"
                name="method"
                value={method.id}
                required
                defaultChecked={methods.length === 1 && index === 0}
                className="accent-brand"
              />
              {method.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-4 block">
        <span className="mb-1 block text-sm font-medium text-ink/80">رقم العملية / التحويل</span>
        <input
          name="reference"
          type="text"
          placeholder="مثال: 123456789"
          className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
        />
      </label>

      <label className="mt-4 block">
        <span className="mb-1 block text-sm font-medium text-ink/80">صورة التحويل (أو PDF)</span>
        <input
          name="receipt"
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs file:me-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#111726]"
        />
      </label>

      <label className="mt-4 block">
        <span className="mb-1 block text-sm font-medium text-ink/80">ملاحظة للمدرس (اختياري)</span>
        <textarea
          name="note"
          rows={2}
          className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
        />
      </label>

      {state?.error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-5 w-full rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-[#111726] transition hover:bg-brand-dark disabled:opacity-60"
      >
        {pending ? "بنرفع الطلب…" : "إرسال الطلب للمراجعة"}
      </button>
      <p className="mt-3 text-xs text-muted">
        الوصول بيتفتح بعد موافقة المدرس — عادةً خلال ساعات قليلة.
      </p>
    </form>
  );
}
