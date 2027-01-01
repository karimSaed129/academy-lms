import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { CheckoutForm } from "@/components/checkout-form";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata = { title: "إتمام الاشتراك — نيوتن" };

export default async function CheckoutPage({ params }: PageProps<"/checkout/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) redirect(`/login?next=/checkout/${slug}`);

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, price, currency, level, teacher_id")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (!course) notFound();

  const { data: teacher } = await supabase
    .from("teacher_profiles")
    .select("brand_name, instapay_handle, vodafone_cash_number, bank_name, bank_account_name, bank_iban, support_phone")
    .eq("user_id", course.teacher_id)
    .maybeSingle();

  const paymentOptions = [
    {
      id: "instapay",
      label: "إنستاباي",
      detail: teacher?.instapay_handle ?? null,
      hint: "تحويل فوري من تطبيق بنكك",
    },
    {
      id: "vodafone_cash",
      label: "فودافون كاش",
      detail: teacher?.vodafone_cash_number ?? null,
      hint: "تحويل من المحفظة",
    },
    {
      id: "bank_transfer",
      label: "تحويل بنكي",
      detail: teacher?.bank_iban ?? null,
      hint: teacher?.bank_name ? `${teacher.bank_name}${teacher.bank_account_name ? " · " + teacher.bank_account_name : ""}` : "تحويل على حساب المدرس",
    },
  ].map((option) => ({ ...option, available: Boolean(option.detail) }));

  const availableMethods = paymentOptions
    .filter((option) => option.available)
    .map((option) => ({ id: option.id, label: option.label }));

  const { data: existing } = await supabase
    .from("orders")
    .select("id, status")
    .eq("student_id", auth.user.id)
    .eq("course_id", course.id)
    .in("status", ["pending_review", "approved"])
    .maybeSingle();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
        <nav className="text-xs text-muted">
          <Link href="/" className="hover:text-brand-deep">الرئيسية</Link>
          <span className="mx-2">/</span>
          <Link href={`/courses/${course.slug}`} className="hover:text-brand-deep">{course.title}</Link>
          <span className="mx-2">/</span>
          <span className="text-ink/70">إتمام الاشتراك</span>
        </nav>

        <h1 className="mt-4 text-2xl font-extrabold text-ink">إتمام الاشتراك</h1>
        <p className="mt-1 text-sm text-ink/70">
          حوّل المبلغ على أحد الحسابات تحت، وبعدها ارفع صورة التحويل أو اكتب رقم العملية. المدرس بيراجع ويفتح الوصول.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-lg font-extrabold text-ink">{course.title}</h2>
            <p className="mt-1 text-xs text-muted">{course.level}</p>
            <div className="mt-4 flex items-baseline gap-2 border-t border-line pt-4">
              <span className="text-2xl font-extrabold text-ink">
                {Number(course.price).toLocaleString("ar-EG")}
              </span>
              <span className="text-sm font-semibold text-ink">
                {course.currency === "EGP" ? "ج.م" : course.currency}
              </span>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              {paymentOptions.map((option) => (
                <div
                  key={option.id}
                  className={
                    option.available
                      ? "rounded-xl border border-line bg-paper p-3"
                      : "rounded-xl border border-dashed border-line bg-paper/60 p-3 opacity-70"
                  }
                >
                  <dt className="flex items-center justify-between gap-2 font-semibold text-ink">
                    <span>{option.label}</span>
                    {option.available ? null : (
                      <span className="rounded-full bg-line px-2 py-0.5 text-[11px] font-semibold text-ink/60">
                        لسه مش متاح
                      </span>
                    )}
                  </dt>
                  <dd className={option.available ? "text-ink/70" : "text-xs text-muted"}>
                    {option.available ? (
                      <span className={option.id === "bank_transfer" ? "font-mono text-xs" : ""}>{option.detail}</span>
                    ) : (
                      option.hint
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {existing ? (
            <div className="h-fit rounded-2xl border border-line bg-white p-6">
              <h2 className="text-lg font-extrabold text-ink">عندك طلب بالفعل</h2>
              <p className="mt-2 text-sm text-ink/70">
                {existing.status === "approved"
                  ? "الوصول للدورة مفتوح على حسابك."
                  : "طلبك قيد المراجعة. أول ما المدرس يوافق، الوصول بيتفتح تلقائيًا."}
              </p>
              <Link
                href="/account"
                className="mt-4 inline-block rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-[#111726] hover:bg-brand-dark"
              >
                روح لحسابي
              </Link>
            </div>
          ) : availableMethods.length === 0 ? (
            <div className="h-fit rounded-2xl border border-line bg-white p-6">
              <h2 className="text-lg font-extrabold text-ink">الدفع مش متاح دلوقتي</h2>
              <p className="mt-2 text-sm text-ink/70">
                المدرس لسه بيجهّز حسابات التحويل. جرّب تاني بعد شوية أو كلّمه مباشرة.
              </p>
            </div>
          ) : (
            <CheckoutForm
              courseId={course.id}
              price={Number(course.price)}
              currency={course.currency}
              methods={availableMethods}
            />
          )}
        </div>
      </main>
    </>
  );
}
