import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/actions/auth";

// الصفحات دي بتقرأ الكوكيز (جلسة المستخدم) فمحتاجة تتنفذ وقت الطلب مش وقت الـbuild.
export const instant = false;

export const metadata = { title: "حسابي — نيوتن" };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const { sent } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) redirect("/login");

  const [{ data: profile }, { data: enrollments }, { data: orders }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, role, created_at").eq("id", auth.user.id).maybeSingle(),
    supabase
      .from("enrollments")
      .select("id, status, starts_at, expires_at, courses(title, slug)")
      .eq("student_id", auth.user.id),
    supabase
      .from("orders")
      .select("id, order_number, amount, currency, status, created_at")
      .eq("student_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const name = profile?.full_name || auth.user.email?.split("@")[0] || "طالب";

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
        {sent === "1" && (
          <div className="mb-6 rounded-xl border border-brand/30 bg-brand-soft px-4 py-3 text-sm text-brand-dark">
            وصلنا طلبك وإثبات التحويل. المدرس بيراجعه، والوصول بيتفتح تلقائيًا بعد الموافقة.
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-ink">أهلاً {name}</h1>
            <p className="mt-1 text-sm text-ink/70">{auth.user.email}</p>
          </div>
          <div className="flex items-center gap-2">
          {profile?.role === "teacher" || profile?.role === "admin" ? (
            <Link
              href="/teacher"
              className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
              لوحة المدرس
            </Link>
          ) : null}
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand"
            >
              تسجيل الخروج
            </button>
          </form>
          </div>
        </div>

        <section className="mt-8 rounded-2xl border border-line bg-white p-6">
          <h2 className="text-lg font-extrabold text-ink">دوراتي</h2>
          {enrollments && enrollments.length > 0 ? (
            <ul className="mt-4 divide-y divide-line">
              {enrollments.map((item) => {
                const course = Array.isArray(item.courses) ? item.courses[0] : item.courses;
                return (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <Link href={`/courses/${course?.slug ?? ""}`} className="text-sm font-semibold text-brand hover:underline">
                      {course?.title ?? "دورة"}
                    </Link>
                    <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
                      {item.status === "active" ? "مفتوحة" : "مقفولة"}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-line bg-paper px-4 py-8 text-center">
              <p className="text-sm text-ink/70">لسه مشترك في أي دورة.</p>
              <Link href="/#courses" className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
                شوف الدورات المتاحة
              </Link>
            </div>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-line bg-white p-6">
          <h2 className="text-lg font-extrabold text-ink">آخر الطلبات</h2>
          {orders && orders.length > 0 ? (
            <ul className="mt-4 divide-y divide-line">
              {orders.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="font-mono text-xs text-ink/70">{order.order_number}</span>
                  <span className="font-semibold text-ink">
                    {Number(order.amount).toLocaleString("ar-EG")} {order.currency}
                  </span>
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
                    {order.status === "pending_review"
                      ? "قيد المراجعة"
                      : order.status === "approved"
                        ? "مقبول"
                        : order.status === "rejected"
                          ? "مرفوض"
                          : order.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-line bg-paper px-4 py-8 text-center text-sm text-ink/70">
              مفيش طلبات لسه.
            </p>
          )}
        </section>
      </main>
    </>
  );
}
