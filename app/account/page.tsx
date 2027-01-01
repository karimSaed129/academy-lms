import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Backdrop } from "@/components/backdrop";
import { ContinueSlab } from "@/components/dashboard-3d/continue-slab";
import { StatColumns } from "@/components/dashboard-3d/stat-columns";
import { WeekFlip, type WeekDay } from "@/components/dashboard-3d/week-flip";
import { createClient } from "@/lib/supabase/server";
import { getDashboard } from "@/lib/dashboard";
import { getViewer } from "@/lib/auth";
import { getMyCertificates } from "@/lib/certificates";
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

  const viewer = await getViewer();
  const dashboard = await getDashboard(auth.user.id, auth.user.email?.split("@")[0] ?? "طالب");
  const certificates = await getMyCertificates(auth.user.id);
  const now = new Date();

  // خطة الأسبوع: يومين فاتوا + النهارده + 4 جايين، عشان المتأخر يبان بلونه
  const days: WeekDay[] = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() + index - 2);
    const key = dayKey(date);
    return {
      key,
      label: AR_DAYS[date.getDay()],
      dayNumber: date.getDate(),
      today: index === 2,
      items: dashboard.week
        .filter((item) => dayKey(new Date(item.at)) === key)
        .map((item) => ({ id: item.id, title: item.title, kind: item.kind, at: item.at, state: item.state })),
    };
  });

  const card = dashboard.continueCard;

  return (
    <AppShell
      displayName={dashboard.displayName}
      subtitle={auth.user.email ?? undefined}
      role={viewer?.role ?? "student"}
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
          {card.state === "continue" ? (
            <ContinueSlab
              moduleTitle={card.moduleTitle}
              lessonTitle={card.lessonTitle}
              courseTitle={card.courseTitle}
              progressPct={card.progressPct}
              positionLabel={clock(card.positionSeconds)}
              dueLabel={dashboard.dueAssignment ? `DUE · ${dashboard.dueAssignment.title}` : "NO DUE WORK"}
              href={`/learn/${card.courseSlug}/${card.lessonId}`}
            />
          ) : (
            <section className="glass-dark glass-shine overflow-hidden rounded-[14px] p-5 text-[#e7e9ee] sm:p-6">
              {card.state === "expired" ? (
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
          )}

          <WeekFlip days={days} initialIndex={2} />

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

          <section id="certificates" className="mt-6 border border-line bg-white">
            <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
              <h2 className="text-[13px] font-bold text-ink">شهاداتي</h2>
              <span className="label-mono">CERTIFICATES</span>
            </div>
            {certificates.length === 0 ? (
              <p className="px-4 py-8 text-center text-[11px] text-muted">
                لما تخلص دورة، المدرس بيصدر شهادتك وبتظهر هنا برقمها المسلسل.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {certificates.map((certificate) => (
                  <li key={certificate.serial} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-ink">{certificate.course_title}</p>
                      <p className="font-mono text-[10px] text-muted">{certificate.serial}</p>
                    </div>
                    <Link
                      href={`/certificate/${certificate.serial}`}
                      className="shrink-0 text-[11px] font-bold text-brand-deep underline decoration-brand/40 underline-offset-4"
                    >
                      افتح الشهادة
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* العمود الضيق — أعمدة الأرقام المجسّمة */}
        <aside className="min-w-0 space-y-6 lg:col-span-4 lg:mt-10">
          <StatColumns stats={dashboard.stats} />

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
                      <Link href={`/courses/${course.slug}`} className="truncate text-[12px] font-semibold text-ink transition hover:text-brand-deep">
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
