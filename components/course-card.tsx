import Link from "next/link";
import type { CourseCardData } from "@/lib/queries";

function formatDuration(minutes: number) {
  if (minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} دقيقة`;
  return rest === 0 ? `${hours} ساعة` : `${hours} ساعة و${rest} دقيقة`;
}

export function CourseCard({ course }: { course: CourseCardData }) {
  const duration = formatDuration(course.durationMinutes);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-sm transition hover:shadow-md">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
          {course.level ?? "دورة"}
        </span>
        <span className="text-xs text-muted">
          {course.lessonsCount} درس{duration ? ` · ${duration}` : ""}
        </span>
      </div>

      <h3 className="text-xl font-bold leading-snug text-ink">{course.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">{course.summary}</p>

      <div className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-4">
        <div>
          <div className="text-2xl font-extrabold text-ink">
            {course.price.toLocaleString("ar-EG")}{" "}
            <span className="text-sm font-semibold">{course.currency === "EGP" ? "ج.م" : course.currency}</span>
          </div>
        </div>
        <Link
          href={`/courses/${course.slug}`}
          className="rounded-xl border border-brand px-4 py-2 text-sm font-semibold text-brand-deep transition hover:bg-brand hover:text-[#111726]"
        >
          تفاصيل الدورة
        </Link>
      </div>
    </article>
  );
}
