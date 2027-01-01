import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Backdrop } from "@/components/backdrop";
import { createClient } from "@/lib/supabase/server";
import { answerQuestion, gradeSubmission, reviewOrder } from "@/app/actions/teacher";
import { createLesson, createModule, moveLesson, setLessonVideo, toggleLessonFlag } from "@/app/actions/content";
import { issueCertificate } from "@/app/actions/certificates";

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

  // الأدمن بيشوف كل الدورات، والمعلم بيشوف دوراته بس
  const isAdmin = profile.role === "admin";
  const { data: courses } = isAdmin
    ? await supabase.from("courses").select("id")
    : await supabase.from("courses").select("id").eq("teacher_id", auth.user.id);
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

  const { data: issuedCertificates } = await supabase
    .from("certificates")
    .select("student_id, course_id, serial")
    .in("course_id", courseIds.length > 0 ? courseIds : ["00000000-0000-0000-0000-000000000000"]);

  const certificateFor = (studentId: string, courseId: string) =>
    (issuedCertificates ?? []).find((row) => row.student_id === studentId && row.course_id === courseId)?.serial ?? null;

  const { data: submissions } = await supabase
    .from("assignment_submissions")
    .select(
      "id, assignment_id, student_id, content, attachment_url, status, grade, submitted_at, assignments(title, max_points)",
    )
    .order("submitted_at", { ascending: false })
    .limit(40);

  const { data: contentRows } = await supabase
    .from("courses")
    .select(
      "id, title, modules(id, title, position, lessons(id, title, kind, position, duration_seconds, is_published, is_free_preview, video_asset_id))",
    )
    .in("id", courseIds.length > 0 ? courseIds : ["00000000-0000-0000-0000-000000000000"]);

  const contentCourses = (contentRows ?? []).map((course) => {
    const modules = [...(Array.isArray(course.modules) ? course.modules : [])]
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((module) => ({
        ...module,
        lessons: [...(Array.isArray(module.lessons) ? module.lessons : [])].sort(
          (a, b) => (a.position ?? 0) - (b.position ?? 0),
        ),
      }));
    return { ...course, modules, lessonCount: modules.reduce((sum, module) => sum + module.lessons.length, 0) };
  });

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
                              className="font-semibold text-brand-deep hover:underline"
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
                        className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:border-red-500 hover:text-red-600"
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
                    {certificateFor(row.student_id, row.course_id) ? (
                      <Link
                        href={`/certificate/${certificateFor(row.student_id, row.course_id)}`}
                        className="font-mono text-[10px] text-brand-deep underline decoration-brand/40 underline-offset-4"
                      >
                        شهادة {certificateFor(row.student_id, row.course_id)}
                      </Link>
                    ) : (
                      <form action={issueCertificate}>
                        <input type="hidden" name="student_id" value={row.student_id} />
                        <input type="hidden" name="course_id" value={row.course_id} />
                        <button
                          type="submit"
                          className="border border-brand/45 px-2.5 py-1 text-[10px] font-bold text-brand-deep transition hover:bg-brand/10"
                        >
                          إصدار شهادة
                        </button>
                      </form>
                    )}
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



        <section id="grading" className="mt-10">
          <h2 className="text-lg font-extrabold text-ink">تسليمات الواجبات</h2>
          <p className="mt-1 text-sm text-ink/70">{(submissions ?? []).filter((row) => row.status !== "graded").length} تسليم مستني تصحيح</p>

          {!submissions || submissions.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink/70">
              مفيش تسليمات لسه.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {submissions.map((row) => {
                const assignment = Array.isArray(row.assignments) ? row.assignments[0] : row.assignments;
                const graded = row.status === "graded";
                return (
                  <li key={row.id} className="rounded-2xl border border-line bg-white p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{assignment?.title ?? "واجب"}</p>
                        <p className="truncate text-[11px] text-muted">
                          {studentName(row.student_id)} · {new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(row.submitted_at))}
                        </p>
                      </div>
                      <span className={graded ? "rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand-dark" : "rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold text-ink/60"}>
                        {graded ? `${row.grade ?? "—"}/${assignment?.max_points ?? "—"}` : "مستني التصحيح"}
                      </span>
                    </div>

                    {row.content ? (
                      <p className="mt-2 whitespace-pre-line rounded-xl bg-paper px-3 py-2 text-sm leading-relaxed text-ink/80">{row.content}</p>
                    ) : null}
                    {row.attachment_url ? (
                      <a href={row.attachment_url} target="_blank" rel="noreferrer" className="mt-1 inline-block font-mono text-[10px] text-brand-deep hover:underline">
                        مرفق الطالب
                      </a>
                    ) : null}

                    <form action={gradeSubmission} className="mt-2 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="submission_id" value={row.id} />
                      <input
                        name="grade"
                        type="number"
                        min="0"
                        max={assignment?.max_points ?? 100}
                        step="0.5"
                        defaultValue={row.grade ?? ""}
                        placeholder="الدرجة"
                        className="w-20 rounded-lg border border-line bg-paper px-2 py-1 font-mono text-[11px] text-ink outline-none focus:border-brand"
                      />
                      <input
                        name="feedback"
                        placeholder="ملاحظة للطالب (اختياري)"
                        className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-2 py-1 text-[11px] text-ink outline-none focus:border-brand"
                      />
                      <button type="submit" className="rounded-lg bg-brand px-3 py-1 text-[11px] font-bold text-[#111726] hover:bg-brand-dark">
                        {graded ? "حدّث الدرجة" : "صحّح"}
                      </button>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section id="content" className="mt-10">
          <h2 className="text-lg font-extrabold text-ink">المحتوى</h2>
          <p className="mt-1 text-sm text-ink/70">وحدات ودروس كل دورة: ترتيب، نشر، ولينك الفيديو</p>

          {contentCourses.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink/70">
              مفيش دورات على حسابك لسه.
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              {contentCourses.map((course) => (
                <div key={course.id} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-bold text-ink">{course.title}</h3>
                    <span className="font-mono text-[10px] text-muted">{course.lessonCount} درس · {course.modules.length} وحدة</span>
                  </div>

                  <div className="mt-3 space-y-3">
                    {course.modules.map((module) => (
                      <div key={module.id} className="rounded-xl border border-line bg-paper p-3">
                        <p className="text-xs font-semibold text-ink/70">{module.title}</p>

                        <ul className="mt-2 divide-y divide-line">
                          {module.lessons.map((lesson) => (
                            <li key={lesson.id} className="py-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate text-sm text-ink/85">{lesson.title}</p>
                                  <p className="font-mono text-[9px] text-muted">
                                    {lesson.duration_seconds ? `${Math.round(lesson.duration_seconds / 60)}د` : "بدون مدة"} ·{" "}
                                    {lesson.is_published ? "منشور" : "مخفي"} · {lesson.is_free_preview ? "مفتوح" : "مقفول"}
                                    {lesson.video_asset_id ? " · فيه فيديو" : " · بدون فيديو"}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1">
                                  <form action={moveLesson}>
                                    <input type="hidden" name="lesson_id" value={lesson.id} />
                                    <input type="hidden" name="direction" value="up" />
                                    <button type="submit" className="border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink/60 hover:border-ink/30" aria-label="فوق">↑</button>
                                  </form>
                                  <form action={moveLesson}>
                                    <input type="hidden" name="lesson_id" value={lesson.id} />
                                    <input type="hidden" name="direction" value="down" />
                                    <button type="submit" className="border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink/60 hover:border-ink/30" aria-label="تحت">↓</button>
                                  </form>
                                  <form action={toggleLessonFlag}>
                                    <input type="hidden" name="lesson_id" value={lesson.id} />
                                    <input type="hidden" name="field" value="is_published" />
                                    <input type="hidden" name="next" value={lesson.is_published ? "0" : "1"} />
                                    <button type="submit" className="border border-line px-2 py-0.5 text-[10px] text-ink/60 hover:border-ink/30">
                                      {lesson.is_published ? "إخفاء" : "نشر"}
                                    </button>
                                  </form>
                                  <form action={toggleLessonFlag}>
                                    <input type="hidden" name="lesson_id" value={lesson.id} />
                                    <input type="hidden" name="field" value="is_free_preview" />
                                    <input type="hidden" name="next" value={lesson.is_free_preview ? "0" : "1"} />
                                    <button type="submit" className="border border-line px-2 py-0.5 text-[10px] text-ink/60 hover:border-ink/30">
                                      {lesson.is_free_preview ? "اقفل المعاينة" : "افتح معاينة"}
                                    </button>
                                  </form>
                                </div>
                              </div>

                              <form action={setLessonVideo} className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <input type="hidden" name="lesson_id" value={lesson.id} />
                                <input
                                  name="video_url"
                                  defaultValue={lesson.video_asset_id ?? ""}
                                  placeholder="لينك الفيديو (mp4 أو hls)"
                                  className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-1 font-mono text-[10px] text-ink outline-none focus:border-brand"
                                />
                                <button type="submit" className="rounded-lg border border-line px-2 py-1 text-[10px] font-semibold text-ink/70 hover:border-brand hover:text-brand-deep">
                                  حفظ اللينك
                                </button>
                              </form>
                            </li>
                          ))}
                        </ul>

                        <form action={createLesson} className="mt-2 flex flex-wrap items-end gap-1.5 border-t border-line pt-2">
                          <input type="hidden" name="module_id" value={module.id} />
                          <input
                            name="title"
                            placeholder="اسم الدرس الجديد"
                            className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-1 text-[11px] text-ink outline-none focus:border-brand"
                          />
                          <input
                            name="minutes"
                            type="number"
                            min="0"
                            placeholder="دقايق"
                            className="w-16 rounded-lg border border-line bg-white px-2 py-1 font-mono text-[11px] text-ink outline-none focus:border-brand"
                          />
                          <select name="kind" className="rounded-lg border border-line bg-white px-1.5 py-1 text-[11px] text-ink outline-none">
                            <option value="video">فيديو</option>
                            <option value="live">حصة مباشرة</option>
                            <option value="text">قراءة</option>
                            <option value="quiz">اختبار</option>
                            <option value="assignment">واجب</option>
                          </select>
                          <label className="flex items-center gap-1 text-[10px] text-ink/60">
                            <input type="checkbox" name="free_preview" value="1" /> مفتوح
                          </label>
                          <button type="submit" className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-bold text-[#111726] hover:bg-brand-dark">
                            أضف درس
                          </button>
                        </form>
                      </div>
                    ))}
                  </div>

                  <form action={createModule} className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                    <input type="hidden" name="course_id" value={course.id} />
                    <input
                      name="title"
                      placeholder="اسم وحدة جديدة (مثال: الوحدة الرابعة — الفيزياء الحديثة)"
                      className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-2 py-1 text-[11px] text-ink outline-none focus:border-brand"
                    />
                    <button type="submit" className="rounded-lg border border-line px-2.5 py-1 text-[11px] font-semibold text-ink/70 hover:border-brand hover:text-brand-deep">
                      أضف وحدة
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="mt-8 text-xs text-muted">
          <Link href="/account" className="text-brand-deep hover:underline">حسابي</Link>
        </p>
      </main>
    </AppShell>
  );
}
