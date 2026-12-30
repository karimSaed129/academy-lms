import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Backdrop } from "@/components/backdrop";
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
            className="w-full border border-line px-2 py-1.5 text-[10px] font-semibold text-ink/55 transition hover:border-ink/25 hover:text-ink"
          >
            تسجيل الخروج
          </button>
        </form>
      }
    >
      <Backdrop />

      {sent === "1" && (
        <div className="mb-5 border border-line border-s-2 border-s-brand bg-white px-3 py-2.5 text-[12px] text-ink/70">
          وصلنا طلبك وإثبات التحويل. المدرس بيراجعه، والوصول بيتفتح تلقائيًا بعد الموافقة.
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-mono">
            {new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(now)}
          </p>
          <h1 className="mt-2 text-[24px] font-bold leading-tight text-ink sm:text-[30px]">
            {greeting()}، {dashboard.displayName}
          </h1>
        </div>
        <p className="pb-1 text-[11px] text-muted">لوحة التقدم</p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* العمود العريض */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* كارت الاستكمال — السطح الزجاجي الوحيد هنا */}
          <section className="glass-dark glass-shine overflow-hidden rounded-[14px] p-5 text-[#e7e9ee] sm:p-6">
            {card.state === "continue" ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-[9px] tracking-[0.18em] text-[#e7e9ee]/40">CONTINUE</span>
                  <span className="font-mono text-[10px] text-[#e7e9ee]/45 tnum">{card.progressPct}%</span>
                </div>

                <p className="mt-3 text-[11px] text-[#e7e9ee]/45">{card.moduleTitle}</p>
                <h2 className="mt-1 max-w-lg text-[20px] font-bold leading-snug sm:text-[24px]">{card.lessonTitle}</h2>

                <div className="mt-4 h-px w-full bg-[#e7e9ee]/15">
                  <div className="h-px bg-[#e7e9ee]/75" style={{ width: `${card.progressPct}%` }} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/learn/${card.courseSlug}/${card.lessonId}`}
                    className="bg-brand px-4 py-2 text-[12px] font-bold text-[#111726] transition hover:bg-brand-dark"
                  >
                    كمّل من <span className="font-mono tnum">{clock(card.positionSeconds)}</span>
                  </Link>
                  <span className="text-[11px] text-[#e7e9ee]/45">{card.courseTitle}</span>
                </div>

                <p className="mt-3 font-mono text-[10px] tracking-[0.08em] text-[#e7e9ee]/35">
                  {dashboard.dueAssignment ? `DUE · ${dashboard.dueAssignment.title}` : "NO DUE WORK"}
                </p>
              </>
            ) : card.state === "expired" ? (
              <>
                <span className="font-mono text-[9px] tracking-[0.18em] text-[#e7e9ee]/40">SUBSCRIPTION</span>
                <h2 className="mt-3 text-[20px] font-bold leading-snug sm:text-[24px]">اشتراكك خلص</h2>
                <p className="mt-1 max-w-md text-[12px] leading-relaxed text-[#e7e9ee]/55">
                  الدروس في «{card.courseTitle}» مقفولة لحد ما تجدد. كل تقدمك محفوظ وبيبدأ من نفس اللحظة.
                </p>
                <Link
                  href={card.courseSlug ? `/checkout/${card.courseSlug}` : "/#courses"}
                  className="mt-4 inline-block bg-brand px-4 py-2 text-[12px] font-bold text-[#111726] transition hover:bg-brand-dark"
                >
                  جدّد الاشتراك
                </Link>
              </>
            ) : (
              <>
                <span className="font-mono text-[9px] tracking-[0.18em] text-[#e7e9ee]/40">START</span>
                <h2 className="mt-3 text-[20px] font-bold leading-snug sm:text-[24px]">ابدأ أول دورة ليك</h2>
                <p className="mt-1 max-w-md text-[12px] leading-relaxed text-[#e7e9ee]/55">
                  اشترك في دورة، والوصول بيتفتح بعد موافقة المدرس على الدفع.
                </p>
                <Link
                  href="/#courses"
                  className="mt-4 inline-block bg-brand px-4 py-2 text-[12px] font-bold text-[#111726] transition hover:bg-brand-dark"
                >
                  شوف الدورات
                </Link>
              </>
            )}
          </section>

          {/* خطة الأسبوع — سبع خانات بخطوط فاصلة */}
          <section id="week" className="border border-line bg-white">
            <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
              <h2 className="text-[13px] font-bold text-ink">خطة الأسبوع</h2>
              <div className="flex items-center gap-3 font-mono text-[9px] tracking-[0.12em] text-muted">
                <span className="flex items-center gap-1">
                  <span className="size-1.5 bg-brand" /> جاي
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-1.5 bg-accent" /> متأخر
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="grid min-w-[540px] grid-cols-7 divide-x divide-line">
                {days.map((day) => {
                  const items = dashboard.week.filter((item) => dayKey(new Date(item.at)) === day.key);
                  const today = day.key === dayKey(now);
                  return (
                    <div key={day.key} className={today ? "bg-brand-soft/40" : ""}>
                      <p className="px-2 pt-2 font-mono text-[9px] tracking-[0.1em] text-muted">{day.label}</p>
                      <p className={`px-2 font-mono text-[15px] font-medium leading-tight tnum ${today ? "text-brand" : "text-ink/75"}`}>
                        {String(day.dayNumber).padStart(2, "0")}
                      </p>
                      <div className="min-h-[72px] space-y-1 px-1.5 pb-2 pt-1.5">
                        {items.length === 0 ? (
                          <span className="block text-center font-mono text-[10px] text-ink/15">—</span>
                        ) : (
                          items.map((item) => (
                            <p
                              key={item.id}
                              className={
                                item.state === "late"
                                  ? "border-s-2 border-accent bg-accent/[0.07] px-1 py-0.5 text-[10px] leading-tight text-ink/75"
                                  : "border-s-2 border-brand bg-brand-soft px-1 py-0.5 text-[10px] leading-tight text-ink/75"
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
            </div>
          </section>

          {/* الشارات + النتائج — عمودين مش متساويين */}
          <div className="grid gap-6 sm:grid-cols-12">
            <section className="border border-line bg-white sm:col-span-5">
              <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
                <h2 className="text-[13px] font-bold text-ink">الشارات</h2>
                <span className="font-mono text-[10px] text-muted tnum">
                  {String(dashboard.badges.filter((badge) => badge.earned).length).padStart(2, "0")}/
                  {String(dashboard.badges.length).padStart(2, "0")}
                </span>
              </div>
              <ul className="divide-y divide-line">
                {dashboard.badges.map((badge) => (
                  <li key={badge.id} className="flex items-center gap-2.5 px-4 py-2" title={badge.hint}>
                    <span className={badge.earned ? "size-1.5 bg-brand" : "size-1.5 bg-line"} />
                    <span className={badge.earned ? "text-[12px] font-semibold text-ink" : "text-[12px] text-ink/40"}>
                      {badge.label}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section id="results" className="border border-line bg-white sm:col-span-7">
              <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
                <h2 className="text-[13px] font-bold text-ink">آخر النتائج</h2>
                <span className="label-mono">SCORES</span>
              </div>
              {dashboard.results.length === 0 ? (
                <p className="px-4 py-8 text-center text-[11px] text-muted">لسه مفيش نتائج</p>
              ) : (
                <ul className="divide-y divide-line">
                  {dashboard.results.map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <p className="min-w-0 truncate text-[12px] text-ink/80">{row.title}</p>
                      <span className="shrink-0 font-mono text-[12px] font-medium text-ink tnum">
                        {row.score === null ? "—" : Math.round(row.score)}
                        <span className="text-[9px] text-muted">/100</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>

        {/* العمود الضيق — أرقام بس، منزاح لتحت شوية */}
        <aside className="min-w-0 space-y-6 lg:col-span-4 lg:mt-10">
          <section>
            <p className="label-mono border-b border-line pb-2">NUMBERS</p>
            <div>
              {dashboard.stats.map((stat) => (
                <div key={stat.key} className="flex items-baseline justify-between gap-3 border-b border-line py-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-ink/70">{stat.label}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{stat.scale}</p>
                  </div>
                  <p className="shrink-0 font-mono text-[26px] font-medium leading-none text-ink tnum">
                    {stat.value}
                    <span className="ms-0.5 text-[10px] font-normal text-muted">{stat.key === "watch" ? "س" : "%"}</span>
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section id="upcoming" className="border border-line bg-white">
            <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
              <h2 className="text-[13px] font-bold text-ink">جاي قريب</h2>
              <span className="label-mono">NEXT</span>
            </div>
            {dashboard.upcoming.length === 0 ? (
              <p className="px-4 py-6 text-center text-[11px] text-muted">مفيش واجب مستحق</p>
            ) : (
              <ul className="divide-y divide-line">
                {dashboard.upcoming.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-ink">{item.title}</p>
                      <p className="truncate text-[10px] text-muted">{item.courseTitle}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-muted tnum">
                      {new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(new Date(item.dueAt))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <p className="label-mono border-b border-line pb-2">COURSES</p>
            {dashboard.courses.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-muted">لسه مشترك في أي دورة</p>
            ) : (
              <ul className="space-y-4 pt-3">
                {dashboard.courses.map((course) => (
                  <li key={course.slug}>
                    <div className="flex items-baseline justify-between gap-2">
                      <Link href={`/courses/${course.slug}`} className="truncate text-[12px] font-semibold text-ink transition hover:text-brand">
                        {course.title}
                      </Link>
                      <span className="shrink-0 font-mono text-[10px] text-muted tnum">{course.pct}%</span>
                    </div>
                    <div className="mt-1.5 h-[3px] w-full bg-line">
                      <div className="h-full bg-brand" style={{ width: `${course.pct}%` }} />
                    </div>
                    <p className="mt-1 font-mono text-[9px] tracking-[0.08em] text-muted">
                      {course.completed}/{course.lessons} LESSONS
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
