import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Backdrop } from "@/components/backdrop";
import { getViewer, roleLabel } from "@/lib/auth";
import { getAdminOverview } from "@/lib/admin";
import { setUserActive, setUserRole, updatePaymentSettings } from "@/app/actions/admin";

export const instant = false;
export const metadata = { title: "لوحة الأدمن — نيوتن" };

const STATUS: Record<string, string> = {
  pending_review: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  refunded: "مسترد",
  canceled: "ملغي",
};

const ROLE_BUTTONS = [
  { value: "student", label: "طالب" },
  { value: "teacher", label: "معلم" },
  { value: "admin", label: "أدمن" },
] as const;

export default async function AdminPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/admin");
  if (viewer.role !== "admin" || !viewer.isActive) notFound();

  const data = await getAdminOverview();
  const today = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const stats = [
    { label: "المستخدمين", value: String(data.counts.users), hint: `${data.counts.students} طالب · ${data.counts.teachers} معلم` },
    { label: "اشتراكات نشطة", value: String(data.counts.activeEnrollments), hint: "على كل الدورات" },
    { label: "طلبات مستنية", value: String(data.counts.pendingOrders), hint: "محتاجة مراجعة" },
    {
      label: "إيراد مؤكد",
      value: data.revenue.confirmed.toLocaleString("ar-EG"),
      hint: data.revenue.currency === "EGP" ? "ج.م · من الطلبات المقبولة" : data.revenue.currency,
    },
  ];

  return (
    <AppShell displayName={viewer.fullName} subtitle={viewer.email ?? undefined} role="admin">
      <Backdrop />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-mono">{today}</p>
          <h1 className="mt-2 text-[24px] font-bold leading-tight text-ink sm:text-[30px]">لوحة الأدمن</h1>
        </div>
        <p className="pb-1 text-[11px] text-muted">كل المنصة في مكان واحد</p>
      </div>

      {/* الأرقام */}
      <section className="mt-6 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white px-4 py-3">
            <p className="text-[11px] font-semibold text-ink/70">{stat.label}</p>
            <p className="mt-1 font-mono text-[26px] font-medium leading-none text-ink tnum">{stat.value}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">{stat.hint}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* المستخدمين */}
        <section className="border border-line bg-white lg:col-span-8">
          <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
            <h2 className="text-[13px] font-bold text-ink">المستخدمين والأدوار</h2>
            <span className="label-mono">USERS · {data.users.length}</span>
          </div>

          <ul className="divide-y divide-line">
            {data.users.map((user) => (
              <li key={user.id} className="px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-ink">
                      {user.fullName}
                      {user.id === viewer.id ? <span className="ms-1 text-[10px] text-brand-deep">(إنت)</span> : null}
                      {!user.isActive ? <span className="ms-1 text-[10px] text-accent">موقوف</span> : null}
                    </p>
                    <p className="truncate font-mono text-[10px] text-muted">{user.email ?? "—"}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {ROLE_BUTTONS.map((role) => (
                      <form key={role.value} action={setUserRole}>
                        <input type="hidden" name="user_id" value={user.id} />
                        <input type="hidden" name="role" value={role.value} />
                        <button
                          type="submit"
                          disabled={user.role === role.value || user.id === viewer.id}
                          className={
                            user.role === role.value
                              ? "border border-brand/40 bg-brand-soft px-2 py-1 text-[10px] font-bold text-brand-dark"
                              : "border border-line px-2 py-1 text-[10px] text-ink/55 transition hover:border-ink/30 hover:text-ink disabled:opacity-30"
                          }
                        >
                          {role.label}
                        </button>
                      </form>
                    ))}

                    <form action={setUserActive}>
                      <input type="hidden" name="user_id" value={user.id} />
                      <input type="hidden" name="active" value={user.isActive ? "0" : "1"} />
                      <button
                        type="submit"
                        disabled={user.id === viewer.id}
                        className="border border-line px-2 py-1 text-[10px] text-ink/55 transition hover:border-accent hover:text-accent disabled:opacity-30"
                      >
                        {user.isActive ? "إيقاف" : "تشغيل"}
                      </button>
                    </form>
                  </div>
                </div>
                <p className="mt-1 font-mono text-[9px] tracking-[0.08em] text-muted">
                  {roleLabel(user.role)} · {new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(new Date(user.createdAt))}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* المدفوعات + الدورات + بيانات الدفع */}
        <div className="space-y-6 lg:col-span-4">
          <section className="border border-line bg-white">
            <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
              <h2 className="text-[13px] font-bold text-ink">آخر المدفوعات</h2>
              <span className="label-mono">ORDERS</span>
            </div>
            {data.orders.length === 0 ? (
              <p className="px-4 py-6 text-center text-[11px] text-muted">مفيش طلبات لسه.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.orders.slice(0, 8).map((order) => (
                  <li key={order.id} className="px-4 py-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[11px] font-semibold text-ink">{order.studentName}</p>
                      <span className="shrink-0 font-mono text-[11px] text-ink tnum">
                        {order.amount.toLocaleString("ar-EG")}
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-muted">{order.courseTitle}</p>
                    <p className="mt-0.5 font-mono text-[9px] tracking-[0.08em] text-muted">
                      {STATUS[order.status] ?? order.status} · {order.number}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border border-line bg-white">
            <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
              <h2 className="text-[13px] font-bold text-ink">الدورات</h2>
              <span className="label-mono">COURSES</span>
            </div>
            <ul className="divide-y divide-line">
              {data.courses.map((course) => (
                <li key={course.id} className="px-4 py-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <Link href={`/courses/${course.slug}`} className="truncate text-[11px] font-semibold text-ink hover:text-brand-deep">
                      {course.title}
                    </Link>
                    <span className="shrink-0 font-mono text-[10px] text-muted tnum">
                      {course.price.toLocaleString("ar-EG")}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[9px] tracking-[0.08em] text-muted">
                    {course.lessons} درس · {course.students} طالب · {course.isPublished ? "منشورة" : "مسودة"}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section id="payments" className="border border-line bg-white">
            <div className="border-b border-line px-4 py-3">
              <h2 className="text-[13px] font-bold text-ink">إعدادات الدفع</h2>
            </div>
            <form action={updatePaymentSettings} className="space-y-2.5 px-4 py-3">
              <label className="block">
                <span className="text-[10px] text-muted">إنستاباي</span>
                <input
                  name="instapay"
                  defaultValue={data.payments.instapay ?? ""}
                  placeholder="01030957997"
                  className="mt-1 w-full border border-line bg-paper px-2.5 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-brand"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-muted">فودافون كاش</span>
                <input
                  name="vodafone"
                  defaultValue={data.payments.vodafone ?? ""}
                  placeholder="لسه مش متاح"
                  className="mt-1 w-full border border-line bg-paper px-2.5 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-brand"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-muted">اسم البنك</span>
                <input
                  name="bank_name"
                  defaultValue={data.payments.bank ?? ""}
                  className="mt-1 w-full border border-line bg-paper px-2.5 py-1.5 text-[11px] text-ink outline-none focus:border-brand"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-muted">IBAN</span>
                <input
                  name="iban"
                  defaultValue={data.payments.iban ?? ""}
                  className="mt-1 w-full border border-line bg-paper px-2.5 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-brand"
                />
              </label>
              <button
                type="submit"
                className="w-full bg-brand px-3 py-1.5 text-[11px] font-bold text-[#111726] transition hover:bg-brand-dark"
              >
                احفظ بيانات الدفع
              </button>
              <p className="text-[9px] leading-relaxed text-muted">
                أي خانة تسيبها فاضية = الطريقة دي متقفولة للطلبة في صفحة الدفع.
              </p>
            </form>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
