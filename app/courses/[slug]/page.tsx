import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { getCourseBySlug } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { paymentMethods, teacher } from "@/lib/data";

// صفحة الدورة بتقرأ من الداتابيز وقت الطلب.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  return { title: course ? `${course.title} — نيوتن` : "الدورة غير موجودة" };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  // هل الطالب عنده وصول كامل للدورة؟ (لو أيوه كل الدروس بتفتح في المشغل)
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  let hasAccess = false;
  if (auth.user) {
    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("status, expires_at")
      .eq("student_id", auth.user.id)
      .eq("course_id", course.id)
      .maybeSingle();
    hasAccess = Boolean(
      enrollment &&
        enrollment.status === "active" &&
        (!enrollment.expires_at || new Date(enrollment.expires_at) > new Date()),
    );
  }

  const totalLessons = course.modules.reduce((sum, module) => sum + module.lessons.length, 0);

  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        <div className="border-b border-line bg-white">
          <div className="mx-auto max-w-6xl px-5 py-10">
            <nav className="text-xs text-muted">
              <Link href="/" className="hover:text-brand-deep">الرئيسية</Link>
              <span className="mx-2">/</span>
              <Link href="/#courses" className="hover:text-brand-deep">الدورات</Link>
              <span className="mx-2">/</span>
              <span className="text-ink/70">{course.title}</span>
            </nav>

            <div className="mt-6 grid gap-8 md:grid-cols-[1.15fr_0.85fr]">
              <div>
                <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
                  {course.level ?? "دورة"}
                </span>
                <h1 className="mt-4 text-3xl font-extrabold leading-snug text-ink md:text-4xl">
                  {course.title}
                </h1>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink/70">
                  {course.description ?? course.summary}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink/70">
                  <span className="flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-full bg-brand text-xs font-bold text-[#111726]">
                      ن
                    </span>
                    {teacher.name}
                  </span>
                  <span>{course.lessonsCount} درس</span>
                  {course.durationMinutes > 0 && <span>{course.durationMinutes} دقيقة</span>}
                </div>
              </div>

              {/* صندوق الشراء */}
              <aside className="h-fit rounded-2xl border border-line bg-paper p-6 md:sticky md:top-24">
                <div className="flex items-end gap-2">
                  <span className="text-3xl font-extrabold text-ink">
                    {course.price.toLocaleString("ar-EG")}
                  </span>
                  <span className="pb-1 text-sm font-semibold text-ink">
                    {course.currency === "EGP" ? "ج.م" : course.currency}
                  </span>
                  <span className="pb-1 text-xs text-muted">دفعة واحدة</span>
                </div>

                {hasAccess ? (
                  <Link
                    href={`/learn/${course.slug}/${course.modules[0]?.lessons[0]?.id ?? ""}`}
                    className="mt-5 block w-full rounded-xl bg-brand px-5 py-3 text-center text-sm font-semibold text-[#111726] transition hover:bg-brand-dark"
                  >
                    ادخل الدروس
                  </Link>
                ) : (
                  <Link
                    href={`/checkout/${course.slug}`}
                    className="mt-5 block w-full rounded-xl bg-brand px-5 py-3 text-center text-sm font-semibold text-[#111726] transition hover:bg-brand-dark"
                  >
                    اشترك في الدورة
                  </Link>
                )}
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  الدفع يدوي: بتحوّل على إنستاباي أو فودافون كاش أو تحويل بنكي، وترفع صورة التحويل.
                  الوصول بيتفتح بعد موافقة المدرس.
                </p>

                <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm text-ink/75">
                  <li>✓ {totalLessons} درس مفتوح بعد التفعيل</li>
                  <li>✓ حصة مباشرة كل أسبوع على Zoom</li>
                  <li>✓ واجبات وامتحانات بتتصحح</li>
                  <li>✓ شهادة إتمام في آخر الدورة</li>
                </ul>
              </aside>
            </div>
          </div>
        </div>

        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.15fr_0.85fr]">
          <section>
            <h2 className="text-xl font-extrabold text-ink">محتوى الدورة</h2>
            <p className="mt-1 text-sm text-muted">
              {course.modules.length} وحدات · {totalLessons} درس
            </p>

            {course.modules.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink/70">
                المحتوى بيتجهز — الدروس هتظهر هنا أول ما تتنشر.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {course.modules.map((module, index) => (
                  <details
                    key={module.id}
                    open={index === 0}
                    className="rounded-2xl border border-line bg-white p-4"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                      <span className="font-bold text-ink">{module.title}</span>
                      <span className="text-xs text-muted">{module.lessons.length} دروس</span>
                    </summary>
                    <ul className="mt-3 divide-y divide-line border-t border-line">
                      {module.lessons.map((lesson) => {
                        const canOpen = hasAccess || lesson.isFreePreview;
                        return (
                        <li key={lesson.id} className="flex items-center justify-between gap-3 py-3">
                          {canOpen ? (
                            <Link
                              href={`/learn/${course.slug}/${lesson.id}`}
                              className="flex items-center gap-2 text-sm text-ink/80 transition hover:text-brand-deep"
                            >
                              <span className="text-brand-deep">{lesson.kind === "live" ? "●" : "▶"}</span>
                              {lesson.title}
                            </Link>
                          ) : (
                            <span className="flex items-center gap-2 text-sm text-ink/70">
                              <span className="text-muted">🔒</span>
                              {lesson.title}
                            </span>
                          )}
                          <span className="flex items-center gap-2 text-xs">
                            {lesson.isFreePreview && (
                              <span className="rounded-full bg-brand-soft px-2 py-0.5 font-semibold text-brand-dark">
                                مفتوح
                              </span>
                            )}
                            {lesson.durationMinutes ? (
                              <span className="text-muted">{lesson.durationMinutes} د</span>
                            ) : null}
                          </span>
                        </li>
                        );
                      })}
                    </ul>
                  </details>
                ))}
              </div>
            )}
          </section>

          <div className="space-y-6">
            <section className="rounded-2xl border border-line bg-white p-6">
              <h2 className="text-lg font-extrabold text-ink">طرق الدفع</h2>
              <ul className="mt-3 space-y-2 text-sm text-ink/75">
                {paymentMethods.map((method) => (
                  <li key={method.id} className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{method.name}</span>
                    <span className="text-xs text-muted">{method.note}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-6 text-xs text-muted">
          © ٢٠٢٦ نيوتن — كل الحقوق محفوظة
        </div>
      </footer>
    </>
  );
}
