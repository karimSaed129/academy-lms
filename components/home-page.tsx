import Link from "next/link";
import { CourseCard } from "@/components/course-card";
import { Journey } from "@/components/journey";
import { SiteHeader } from "@/components/site-header";
import { getPublishedCourses } from "@/lib/queries";
import { paymentMethods, teacher } from "@/lib/data";

export const instant = false;

const steps = [
  {
    title: "اختار الدورة",
    body: "كل دورة مقسّمة وحدات ودروس بالترتيب، وفيها دروس مفتوحة تجربها قبل ما تدفع.",
  },
  {
    title: "ادفع وحمّل إثبات التحويل",
    body: "إنستاباي أو فودافون كاش أو تحويل بنكي. ترفع صورة التحويل أو رقم العملية في نفس الصفحة.",
  },
  {
    title: "الوصول يتفتح بعد التأكيد",
    body: "المدرس بيراجع التحويل ويوافق، والوصول للدروس بيتفتح تلقائيًا وتوصلك رسالة تأكيد.",
  },
];

export async function HomePage({ fontClass = "" }: { fontClass?: string }) {

  const courses = await getPublishedCourses();

  const content = (
    <>
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-line bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1.15fr_0.85fr] md:py-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
                منصة تعليمية لمدرس واحد — بهويته
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.25] text-ink md:text-5xl">
                دروس الفيزياء كلها في مكان واحد،
                <span className="text-[#a87a1a]"> ومتابعة لكل طالب</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/70">
                فيديوهات شرح مرتبة وحدات ودروس، حصة مباشرة كل أسبوع، واجبات بتتصحح، وامتحانات
                بتوريك مستواك الحقيقي. مفيش واتساب ومفيش ملفات متفرقة.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="#courses"
                  className="rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-[#111726] transition hover:bg-brand-dark"
                >
                  شوف الدورات
                </Link>
                <Link
                  href="#how"
                  className="rounded-xl border border-line px-6 py-3 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand-deep"
                >
                  إزاي بتشتغل؟
                </Link>
              </div>

              <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-6">
                {teacher.stats.map((stat) => (
                  <div key={stat.label}>
                    <dt className="text-xs text-muted">{stat.label}</dt>
                    <dd className="tnum text-2xl font-extrabold text-ink">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-2xl border border-line bg-paper p-5">
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">الدرس الحالي</span>
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-dark">
                    مفتوح
                  </span>
                </div>
                <p className="mt-3 text-sm text-ink/70">الوحدة الثانية · توصيل المقاومات</p>
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-line">
                  <div className="h-full w-[65%] rounded-full bg-brand" />
                </div>
                <p className="tnum mt-2 text-xs text-muted">٦٥٪ من الوحدة الثانية</p>
              </div>

              <ul className="mt-4 space-y-3 text-sm">
                {[
                  { k: "الواجب الأخير", v: "١٨ / ٢٠ — اتصحح" },
                  { k: "الحصة القادمة", v: "الخميس ٨:٠٠ م · Zoom" },
                  { k: "الاشتراك", v: "شهري — ساري" },
                ].map((row) => (
                  <li
                    key={row.k}
                    className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2"
                  >
                    <span className="text-muted">{row.k}</span>
                    <span className="font-semibold text-ink">{row.v}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-center text-xs text-muted">
                شكل لوحة الطالب — بيانات تجريبية
              </p>
            </div>
          </div>
        </section>

        {/* رحلة الطالب */}
        <Journey />

        {/* Courses */}
        <section id="courses" className="mx-auto max-w-6xl px-5 py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-ink md:text-3xl">الدورات المتاحة</h2>
              <p className="mt-2 text-sm text-ink/70">
                كل دورة بتفتح لك الدروس والواجبات والامتحانات اللي جواها.
              </p>
            </div>
            <span className="text-xs text-muted">الأسعار بالجنيه المصري</span>
          </div>

          {courses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
              <p className="text-sm text-ink/70">مفيش دورات منشورة لسه. أول دورة تتنشر هتظهر هنا.</p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </section>

        {/* How it works */}
        <section id="how" className="border-y border-line bg-white">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="text-2xl font-extrabold text-ink md:text-3xl">إزاي بتشتغل المنصة</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {steps.map((step, index) => (
                <div key={step.title} className="rounded-2xl border border-line bg-paper p-6">
                  <span className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-[#111726]">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Teacher */}
        <section id="teacher" className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-8 rounded-2xl border border-line bg-white p-6 md:grid-cols-[0.9fr_1.1fr] md:p-10">
            <div>
              <div className="grid size-16 place-items-center rounded-2xl bg-brand text-2xl font-extrabold text-[#111726]">
                ن
              </div>
              {teacher.name ? (
                <h2 className="mt-4 text-2xl font-extrabold text-ink">{teacher.name}</h2>
              ) : (
                <p className="mt-4 text-sm text-muted">اسم المدرس — لسه مش متحدد</p>
              )}
              <p className="mt-1 text-sm text-muted">{teacher.headline}</p>
            </div>
            <div>
              <p className="text-base leading-relaxed text-ink/75">{teacher.bio}</p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {["شرح مسجل", "حصص Zoom", "واجبات مصححة", "امتحانات إلكترونية", "شهادة إتمام"].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-line bg-paper px-3 py-1 font-medium text-ink/70"
                    >
                      {tag}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Payment */}
        <section id="pay" className="border-t border-line bg-white">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="text-2xl font-extrabold text-ink md:text-3xl">الدفع</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/70">
              مفيش بوابة دفع وكروت. بتحوّل على أحد الحسابات دي، وترفع صورة التحويل أو رقم العملية،
              والمدرس بيراجع ويوافق — الوصول بيتفتح بعدها على طول.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {paymentMethods.map((method) => (
                <div key={method.id} className="rounded-xl border border-line bg-paper p-5">
                  <h3 className="text-base font-bold text-ink">{method.name}</h3>
                  <p className="mt-1 text-sm text-ink/70">{method.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-muted">
          <span>© ٢٠٢٦ نيوتن — كل الحقوق محفوظة</span>
          <span>صفحة تجريبية (المرحلة صفر): البيانات وهمية والوظائف لسه مش موصولة.</span>
        </div>
      </footer>
    </>
  );
  return <div className={fontClass || undefined}>{content}</div>;
}

