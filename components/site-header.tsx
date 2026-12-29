import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-bold text-white">
            ف
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold text-ink">أكاديمية الشريف</span>
            <span className="block text-xs text-muted">الفيزياء — ثانوية عامة</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-ink/80 md:flex">
          <Link href="/#courses" className="hover:text-brand">الدورات</Link>
          <Link href="/#how" className="hover:text-brand">إزاي بتشتغل</Link>
          <Link href="/#teacher" className="hover:text-brand">عن المدرس</Link>
          <Link href="/#pay" className="hover:text-brand">الدفع</Link>
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-line px-3 py-1 text-xs text-muted sm:inline">
            نسخة تجريبية
          </span>
          <Link
            href="/#courses"
            className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            ابدأ الآن
          </Link>
        </div>
      </div>
    </header>
  );
}
