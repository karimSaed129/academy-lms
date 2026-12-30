import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { CheckoutForm } from "@/components/checkout-form";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata = { title: "إتمام الاشتراك — FADx" };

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
          <Link href="/" className="hover:text-brand">الرئيسية</Link>
          <span className="mx-2">/</span>
          <Link href={`/courses/${course.slug}`} className="hover:text-brand">{course.title}</Link>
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
              <div className="rounded-xl border border-line bg-paper p-3">
                <dt className="font-semibold text-ink">إنستاباي</dt>
                <dd className="text-ink/70">{teacher?.instapay_handle ?? "بيانات التحويل هتظهر قريب"}</dd>
              </div>
              <div className="rounded-xl border border-line bg-paper p-3">
                <dt className="font-semibold text-ink">فودافون كاش</dt>
                <dd className="text-ink/70">{teacher?.vodafone_cash_number ?? "بيانات التحويل هتظهر قريب"}</dd>
              </div>
              <div className="rounded-xl border border-line bg-paper p-3">
                <dt className="font-semibold text-ink">تحويل بنكي</dt>
                <dd className="text-ink/70">
                  {teacher?.bank_name ?? "—"}
                  {teacher?.bank_account_name ? ` · ${teacher.bank_account_name}` : ""}
                  <br />
                  <span className="font-mono text-xs">{teacher?.bank_iban ?? ""}</span>
                </dd>
              </div>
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
                className="mt-4 inline-block rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                روح لحسابي
              </Link>
            </div>
          ) : (
            <CheckoutForm courseId={course.id} price={Number(course.price)} currency={course.currency} />
          )}
        </div>
      </main>
    </>
  );
}
