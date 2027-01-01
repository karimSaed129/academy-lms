import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Backdrop } from "@/components/backdrop";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { submitAssignment } from "@/app/actions/assignments";

export const instant = false;
export const metadata = { title: "الواجبات — نيوتن" };

function when(iso: string | null) {
  if (!iso) return "بدون موعد";
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export default async function AssignmentsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/assignments");

  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("course_id, status, expires_at, courses(title, slug)")
    .eq("student_id", viewer.id);

  const activeCourses = (enrollments ?? []).filter(
    (row) => row.status === "active" && (!row.expires_at || new Date(row.expires_at) > new Date()),
  );
  const courseIds = activeCourses.map((row) => row.course_id);
  const courseTitles = new Map(
    activeCourses.map((row) => {
      const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
      return [row.course_id, course?.title ?? "دورة"];
    }),
  );

  const { data: assignments } = courseIds.length
    ? await supabase
        .from("assignments")
        .select("id, course_id, title, instructions, due_at, max_points, is_published")
        .in("course_id", courseIds)
        .eq("is_published", true)
        .order("due_at", { ascending: true, nullsFirst: false })
    : { data: [] as { id: string; course_id: string; title: string; instructions: string | null; due_at: string | null; max_points: number; is_published: boolean }[] };

  const { data: submissions } = (assignments ?? []).length
    ? await supabase
        .from("assignment_submissions")
        .select("id, assignment_id, content, attachment_url, status, grade, feedback, submitted_at")
        .eq("student_id", viewer.id)
        .in(
          "assignment_id",
          (assignments ?? []).map((row) => row.id),
        )
    : { data: [] as { id: string; assignment_id: string; content: string | null; attachment_url: string | null; status: string; grade: number | null; feedback: string | null; submitted_at: string }[] };

  const byAssignment = new Map((submissions ?? []).map((row) => [row.assignment_id, row]));
  const now = new Date();

  return (
    <AppShell displayName={viewer.fullName} subtitle={viewer.email ?? undefined} role={viewer.role}>
      <Backdrop />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-mono">ASSIGNMENTS</p>
          <h1 className="mt-2 text-[24px] font-bold leading-tight text-ink sm:text-[30px]">الواجبات</h1>
        </div>
        <p className="pb-1 text-[11px] text-muted">{assignments?.length ?? 0} واجب في كورساتك</p>
      </div>

      {(assignments ?? []).length === 0 ? (
        <p className="mt-6 border border-dashed border-line bg-white px-4 py-10 text-center text-[12px] text-muted">
          مفيش واجبات منشورة في كورساتك لسه.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {(assignments ?? []).map((assignment) => {
            const submission = byAssignment.get(assignment.id);
            const late = assignment.due_at ? new Date(assignment.due_at) < now : false;
            const graded = submission?.status === "graded";

            return (
              <li key={assignment.id} className="border border-line bg-white">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-[13px] font-bold text-ink">{assignment.title}</h2>
                    <p className="truncate text-[10px] text-muted">{courseTitles.get(assignment.course_id) ?? "دورة"}</p>
                  </div>
                  <span className="font-mono text-[10px] text-muted tnum">
                    {when(assignment.due_at)} · {assignment.max_points} درجة
                  </span>
                </div>

                <div className="px-4 py-3">
                  {assignment.instructions ? (
                    <p className="whitespace-pre-line text-[12px] leading-relaxed text-ink/70">{assignment.instructions}</p>
                  ) : null}

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {submission ? (
                      <span className="border border-brand/40 bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand-dark">
                        {graded ? "مصحح" : "مسلّم"}
                      </span>
                    ) : late ? (
                      <span className="border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-bold text-accent">متأخر</span>
                    ) : (
                      <span className="border border-line px-2 py-0.5 text-[10px] text-ink/60">مستحق</span>
                    )}
                    {submission?.submitted_at ? (
                      <span className="font-mono text-[9px] text-muted">سلّمت {when(submission.submitted_at)}</span>
                    ) : null}
                    {graded ? (
                      <span className="font-mono text-[11px] font-medium text-ink tnum">
                        {submission?.grade ?? "—"}/{assignment.max_points}
                      </span>
                    ) : null}
                  </div>

                  {graded && submission?.feedback ? (
                    <p className="mt-2 border-s-2 border-brand/40 bg-brand-soft/40 px-3 py-2 text-[12px] leading-relaxed text-ink/75">
                      {submission.feedback}
                    </p>
                  ) : null}

                  {!graded ? (
                    <form action={submitAssignment} className="mt-3 space-y-2">
                      <input type="hidden" name="assignment_id" value={assignment.id} />
                      <textarea
                        name="content"
                        rows={3}
                        defaultValue={submission?.content ?? ""}
                        placeholder="اكتب حلّك هنا…"
                        className="w-full resize-y border border-line bg-paper px-3 py-2 text-[12px] leading-relaxed text-ink outline-none focus:border-brand focus:bg-white"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          name="link"
                          defaultValue={submission?.attachment_url ?? ""}
                          placeholder="أو لينك ملف/صورة الحل"
                          className="min-w-0 flex-1 border border-line bg-paper px-3 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-brand focus:bg-white"
                        />
                        <button
                          type="submit"
                          className="bg-brand px-3.5 py-1.5 text-[11px] font-bold text-[#111726] transition hover:bg-brand-dark"
                        >
                          {submission ? "حدّث التسليم" : "سلّم الواجب"}
                        </button>
                      </div>
                    </form>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 text-[11px] text-muted">
        <Link href="/account" className="text-brand-deep hover:underline">رجوع للوحة التقدم</Link>
      </p>
    </AppShell>
  );
}
