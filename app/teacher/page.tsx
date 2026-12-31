import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Backdrop } from "@/components/backdrop";
import { createClient } from "@/lib/supabase/server";
import { answerQuestion, reviewOrder } from "@/app/actions/teacher";

export const instant = false;
export const metadata = { title: "لوحة المدرس — نيوتن" };

const methodLabels: Record<string, string> = {
  instapay: "إنستاباي",
  vodafone_cash: "فودافون كاش",
  bank_transfer: "تحويل بنكي",
};

const statusLabels: Record<string, string> = {
  pending_review: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  refunded: "مسترد",
  canceled: "ملغي",
};

export default async function TeacherPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/teacher");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (!profile || (profile.role !== "teacher" && profile.role !== "admin")) notFound();

  const { data: courses } = await supabase.from("courses").select("id").eq("teacher_id", auth.user.id);
  const courseIds = (courses ?? []).map((course) => course.id);

  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id, order_number, amount, currency, status, created_at, student_id, course_id, student_note, courses(title), payments(method, reference_number, receipt_url, status)",
    )
    .in("course_id", courseIds.length > 0 ? courseIds : ["00000000-0000-0000-0000-000000000000"])
    .order("created_at", { ascending: false })
    .limit(50);

  const studentIds = [...new Set((orders ?? []).map((order) => order.student_id))];
  const { data: students } = await supabase
    .from("profiles")
    .select("id, full_name, phone")
    .in("id", studentIds.length > 0 ? studentIds : ["00000000-0000-0000-0000-000000000000"]);

  const studentName = (id: string) => students?.find((student) => student.id === id)?.full_name ?? "طالب";
  const studentPhone = (id: string) => students?.find((student) => student.id === id)?.phone ?? null;

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("student_id, course_id, status, expires_at, created_at, courses(title)")
    .in("course_id", courseIds.length > 0 ? courseIds : ["00000000-0000-0000-0000-000000000000"])
    .order("created_at", { ascending: false })
    .limit(100);

  const { data: openQuestions } = await supabase
    .from("lesson_questions")
    .select("id, body, at_seconds, created_at, lessons(title)")
    .is("answer_body", null)
    .order("created_at", { ascending: false })
    .limit(20);

  const enrolledStudents = (enrollments ?? []).filter(
    (row) => row.status === "active" && (!row.expires_at || new Date(row.expires_at) > new Date()),
  );

  const pending = (orders ?? []).filter((order) => order.status === "pending_review");
  const reviewed = (orders ?? []).filter((order) => order.status !== "pending_review");

  // روابط موقعة قصيرة الأجل لصور التحويل
  const receipts: Record<string, string> = {};
  for (const order of orders ?? []) {
    const payment = Array.isArray(order.payments) ? order.payments[0] : order.payments;
    if (payment?.receipt_url) {
      const { data: signed } = await supabase.storage
        .from("receipts")
        .createSignedUrl(payment.receipt_url, 600);
      if (signed?.signedUrl) receipts[order.id] = signed.signedUrl;
    }
  }

  return (
    <AppShell
      displayName={profile.full_name ?? "المدرس"}
      subtitle={auth.user.email ?? undefined}
      role={profile.role === "admin" ? "admin" : "teacher"}
    >
      <Backdrop />
      <main className="w-full">
        <h1 className="text-2xl font-extrabold text-ink">لوحة المدرس</h1>
        <p className="mt-1 text-sm text-ink/70">
          {pending.length} طلب مستني المراجعة · {reviewed.length} طلب اتراجع
        </p>

        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-ink">طلبات قيد المراجعة</h2>

          {pending.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-10 text-center text-sm text-ink/70">
              مفيش طلبات مستنية. أي طالب يدفع هيظهر هنا.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {pending.map((order) => {
                const payment = Array.isArray(order.payments) ? order.payments[0] : order.payments;
                const course = Array.isArray(order.courses) ? order.courses[0] : order.courses;
                return (
                  <article key={order.id} className="rounded-2xl border border-line bg-white p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-ink">{studentName(order.student_id)}</h3>
                        <p className="text-xs text-muted">
                          {course?.title} · {order.order_number}
                          {studentPhone(order.student_id) ? ` · ${studentPhone(order.student_id)}` : ""}
                        </p>
                      </div>
                      <div className="text-end">
                        <div className="text-lg font-extrabold text-ink">
                          {Number(order.amount).toLocaleString("ar-EG")}{" "}
                          {order.currency === "EGP" ? "ج.م" : order.currency}
                        </div>
                        <div className="text-xs text-muted">
                          {payment ? methodLabels[payment.method] ?? payment.method : "—"}
                        </div>
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                      <div className="rounded-xl bg-paper px-3 py-2">
                        <dt className="text-xs text-muted">رقم العملية</dt>
                        <dd className="font-mono text-xs text-ink">{payment?.reference_number ?? "—"}</dd>
                      </div>
                      <div className="rounded-xl bg-paper px-3 py-2">
                        <dt className="text-xs text-muted">إثبات التحويل</dt>
                        <dd className="text-xs">
                          {receipts[order.id] ? (
                            <a
                              href={receipts[order.id]}
                              target="_blank"
                              rel="noreferrer"
                              className="font-semibold text-brand hover:underline"
                            >
                              افتح الصورة
                            </a>
                          ) : (
                            <span className="text-ink/60">مفيش صورة مرفوعة</span>
                          )}
                        </dd>
                      </div>
                      {order.student_note ? (
                        <div className="rounded-xl bg-paper px-3 py-2 sm:col-span-2">
                          <dt className="text-xs text-muted">ملاحظة الطالب</dt>
                          <dd className="text-ink/80">{order.student_note}</dd>
                        </div>
                      ) : null}
                    </dl>

                    <form action={reviewOrder} className="mt-4 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="order_id" value={order.id} />
                      <button
                        type="submit"
                        name="decision"
                        value="approve"
                        className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-[#111726] transition hover:bg-brand-dark"
                      >
                        موافقة وفتح الوصول
                      </button>
                      <button
                        type="submit"
                        name="decision"
                        value="reject"
                        className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:border-red-300 hover:text-red-300"
                      >
                        رفض
                      </button>
                    </form>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-extrabold text-ink">طلبات اتراجعت</h2>
          {reviewed.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink/70">
              لسه مفيش طلبات اتراجعت.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white px-5">
              {reviewed.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="text-ink/80">{studentName(order.student_id)}</span>
                  <span className="font-mono text-xs text-muted">{order.order_number}</span>
                  <span className="rounded-full bg-paper px-3 py-1 text-xs font-semibold text-ink/70">
                    {statusLabels[order.status] ?? order.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="students" className="mt-10">
          <h2 className="text-lg font-extrabold text-ink">طلابي</h2>
          <p className="mt-1 text-sm text-ink/70">{enrolledStudents.length} اشتراك نشط على دوراتك</p>
          {enrolledStudents.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink/70">
              لسه مفيش طلاب مفعّلين.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white px-5">
              {enrolledStudents.map((row) => {
                const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
                return (
                  <li key={`${row.student_id}-${row.course_id}`} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span className="text-sm text-ink/80">{studentName(row.student_id)}</span>
                    <span className="text-xs text-muted">{course?.title ?? "دورة"}</span>
                    <span className="font-mono text-[10px] text-muted">
                      {new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(new Date(row.created_at))}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section id="questions" className="mt-10">
          <h2 className="text-lg font-extrabold text-ink">أسئلة مستنية رد</h2>
          <p className="mt-1 text-sm text-ink/70">{openQuestions?.length ?? 0} سؤال من طلابك</p>
          {!openQuestions || openQuestions.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink/70">
              مفيش أسئلة مستنية.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {openQuestions.map((question) => {
                const lesson = Array.isArray(question.lessons) ? question.lessons[0] : question.lessons;
                return (
                  <li key={question.id} className="rounded-2xl border border-line bg-white p-4">
                    <p className="text-[11px] text-muted">
                      {lesson?.title ?? "درس"}
                      {question.at_seconds !== null ? ` · عند ${Math.floor(question.at_seconds / 60)}:${String(question.at_seconds % 60).padStart(2, "0")}` : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-ink/85">{question.body}</p>
                    <form action={answerQuestion} className="mt-3 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="question_id" value={question.id} />
                      <textarea
                        name="answer"
                        rows={2}
                        placeholder="اكتب الرد…"
                        className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-brand"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-[#111726] transition hover:bg-brand-dark"
                      >
                        ابعت الرد
                      </button>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <p className="mt-8 text-xs text-muted">
          <Link href="/account" className="text-brand hover:underline">حسابي</Link>
        </p>
      </main>
    </AppShell>
  );
}
