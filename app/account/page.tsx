import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { getDashboard } from "@/lib/dashboard";
import { signOut } from "@/app/actions/auth";

export const instant = false;
export const metadata = { title: "حسابي — نيوتن" };

const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Africa/Cairo" }).format(new Date()));
  if (hour < 12) return "صباح الخير";
  if (hour < 17) return "مساء الخير";
  return "مساء الخير";
}

function clock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const { sent } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/account");

  const dashboard = await getDashboard(auth.user.id, auth.user.email?.split("@")[0] ?? "طالب");
  const now = new Date();

  // خطة الأسبوع: يومين فاتوا + النهارده + 4 جايين، عشان المتأخر يبان بلونه
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() + index - 2);
    return { date, key: dayKey(date), label: AR_DAYS[date.getDay()], dayNumber: date.getDate() };
  });

  const card = dashboard.continueCard;

  return (
    <AppShell
      displayName={dashboard.displayName}
      subtitle={auth.user.email ?? undefined}
      signOut={
        <form action={signOut}>
          <button
            type="submit"
            className="w-full rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink/70 transition hover:border-brand hover:text-brand"
          >
            تسجيل الخروج
          </button>
        </form>
      }
    >
      {sent === "1" && (
        <div className="mb-5 rounded-xl border border-brand/30 bg-brand-soft px-4 py-3 text-sm text-brand-dark">
          وصلنا طلبك وإثبات التحويل. المدرس بيراجعه، والوصول بيتفتح تلقائيًا بعد الموافقة.
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            {greeting()}، <span className="font-semibold text-ink">{dashboard.displayName}</span>
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink">لوحة التقدم</h1>
        </div>
        <p className="text-xs text-muted">
          {new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(now)}
        </p>
      </div>

      {/* الكارت الأول: استكمال أو حالة الاشتراك */}
      <section className="mt-5 overflow-hidden rounded-3xl bg-[#0b1c3a] p-5 text-white sm:p-7">
        {card.state === "continue" ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-full bg-white/15 px-2.5 py-1 font-semibold">{card.moduleTitle}</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-white/80">{card.courseTitle}</span>
            </div>
            <h2 className="mt-3 text-xl font-extrabold sm:text-2xl">{card.lessonTitle}</h2>
            <p className="mt-1 text-sm text-white/70">
              {card.progressPct}٪ من الدورة خلصت
            </p>

            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-[#5b8cff]" style={{ width: `${card.progressPct}%` }} />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={`/courses/${card.courseSlug}`}
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#0b1c3a] transition hover:bg-white/90"
              >
                تابع من {clock(card.positionSeconds)}
              </Link>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-white/75">
                {dashboard.dueAssignment ? `واجب مستحق: ${dashboard.dueAssignment.title}` : "مفيش واجب مستحق"}
              </span>
            </div>
          </>
        ) : card.state === "expired" ? (
          <>
            <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
              الاشتراك
            </span>
            <h2 className="mt-3 text-xl font-extrabold sm:text-2xl">اشتراكك خلص</h2>
            <p className="mt-1 text-sm text-white/70">
              الدروس في «{card.courseTitle}» مقفولة لحد ما تجدد. كل تقدمك محفوظ وبيبدأ من نفس اللحظة.
            </p>
            <Link
              href={card.courseSlug ? `/checkout/${card.courseSlug}` : "/#courses"}
              className="mt-5 inline-block rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#0b1c3a] transition hover:bg-white/90"
            >
              جدّد الاشتراك
            </Link>
          </>
        ) : (
          <>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/75">البداية</span>
            <h2 className="mt-3 text-xl font-extrabold sm:text-2xl">ابدأ أول دورة ليك</h2>
            <p className="mt-1 text-sm text-white/70">
              اشترك في دورة، والوصول بيتفتح بعد موافقة المدرس على الدفع.
            </p>
            <Link
              href="/#courses"
              className="mt-5 inline-block rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#0b1c3a] transition hover:bg-white/90"
            >
              شوف الدورات
            </Link>
          </>
        )}
      </section>

      {/* أربع أرقام بمقياس */}
      <section className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {dashboard.stats.map((stat) => (
          <div key={stat.key} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-xs text-muted">{stat.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-ink">
              {stat.value}
              <span className="text-sm font-semibold text-ink/60"> {stat.key === "watch" ? "ساعة" : "%"}</span>
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{stat.scale}</p>
          </div>
        ))}
      </section>

      {/* خطة الأسبوع */}
      <section id="week" className="mt-4 rounded-2xl border border-line bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-ink">خطة الأسبوع</h2>
          <div className="flex items-center gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-brand" /> جاي</span>
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-amber-500" /> متأخر</span>
          </div>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {days.map((day) => {
            const items = dashboard.week.filter((item) => dayKey(new Date(item.at)) === day.key);
            return (
              <div
                key={day.key}
                className={
                  day.key === dayKey(now)
                    ? "min-w-[92px] flex-1 rounded-xl border border-brand/40 bg-white p-2"
                    : "min-w-[92px] flex-1 rounded-xl border border-line bg-paper p-2"
                }
              >
                <p className="text-[11px] font-semibold text-ink/70">{day.label}</p>
                <p className="text-[10px] text-muted">{day.dayNumber}</p>
                <div className="mt-2 space-y-1">
                  {items.length === 0 ? (
                    <p className="text-[10px] text-muted">—</p>
                  ) : (
                    items.map((item) => (
                      <p
                        key={item.id}
                        className={
                          item.state === "late"
                            ? "rounded-md bg-amber-100 px-1.5 py-1 text-[10px] font-medium leading-tight text-amber-800"
                            : "rounded-md bg-brand-soft px-1.5 py-1 text-[10px] font-medium leading-tight text-brand-dark"
                        }
                      >
                        {item.title}
                      </p>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* الشارات */}
        <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <h2 className="text-base font-extrabold text-ink">الشارات</h2>
          <p className="mt-1 text-xs text-muted">
            {dashboard.badges.filter((badge) => badge.earned).length} من {dashboard.badges.length}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {dashboard.badges.map((badge) => (
              <div
                key={badge.id}
                className={
                  badge.earned
                    ? "rounded-xl border border-brand/30 bg-brand-soft p-2 text-center"
                    : "rounded-xl border border-dashed border-line bg-paper p-2 text-center opacity-70"
                }
                title={badge.hint}
              >
                <div
                  className={
                    badge.earned
                      ? "mx-auto grid size-8 place-items-center rounded-full bg-brand text-xs font-bold text-white"
                      : "mx-auto grid size-8 place-items-center rounded-full bg-line text-xs font-bold text-ink/40"
                  }
                >
                  ★
                </div>
                <p className={badge.earned ? "mt-1 text-[11px] font-semibold text-brand-dark" : "mt-1 text-[11px] text-ink/50"}>
                  {badge.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* الاختبارات والواجبات الجاية */}
        <section id="upcoming" className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <h2 className="text-base font-extrabold text-ink">جاي قريب</h2>
          {dashboard.upcoming.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-line bg-paper px-3 py-6 text-center text-xs text-muted">
              مفيش واجب مستحق
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {dashboard.upcoming.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                    <p className="truncate text-[11px] text-muted">{item.courseTitle}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted">
                    {new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(new Date(item.dueAt))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* النتائج */}
        <section id="results" className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <h2 className="text-base font-extrabold text-ink">آخر النتائج</h2>
          {dashboard.results.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-line bg-paper px-3 py-6 text-center text-xs text-muted">
              لسه مفيش نتائج
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {dashboard.results.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-2.5">
                  <p className="truncate text-sm text-ink">{row.title}</p>
                  <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand-dark">
                    {row.score === null ? "—" : `${Math.round(row.score)}٪`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* كورساتي */}
        <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <h2 className="text-base font-extrabold text-ink">كورساتي</h2>
          {dashboard.courses.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-line bg-paper px-3 py-6 text-center text-xs text-muted">
              لسه مشترك في أي دورة
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {dashboard.courses.map((course) => (
                <li key={course.slug}>
                  <div className="flex items-center justify-between gap-2">
                    <Link href={`/courses/${course.slug}`} className="truncate text-sm font-semibold text-ink hover:text-brand">
                      {course.title}
                    </Link>
                    <span className="shrink-0 text-[11px] text-muted">{course.pct}٪</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${course.pct}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-muted">
                    {course.completed} من {course.lessons} درس
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
