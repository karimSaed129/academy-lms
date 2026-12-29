import Link from "next/link";
import type { Course } from "@/lib/data";

export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:shadow-md">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
          {course.level}
        </span>
        <span className="text-xs text-muted">
          {course.lessonsCount} درس · {course.hours}
        </span>
      </div>

      <h3 className="text-xl font-bold leading-snug text-ink">{course.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">{course.summary}</p>

      <div className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-4">
        <div>
          <div className="text-2xl font-extrabold text-ink">
            {course.priceEgp.toLocaleString("ar-EG")} <span className="text-sm font-semibold">ج.م</span>
          </div>
          <div className="text-xs text-muted">
            أو {course.monthlyEgp.toLocaleString("ar-EG")} ج.م شهريًا
          </div>
        </div>
        <Link
          href={`/courses/${course.slug}`}
          className="rounded-xl border border-brand px-4 py-2 text-sm font-semibold text-brand transition hover:bg-brand hover:text-white"
        >
          تفاصيل الدورة
        </Link>
      </div>
    </article>
  );
}
