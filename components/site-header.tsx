import Link from "next/link";

// الهيدر بيفضل كحلي — هو المكان الوحيد اللي الكحلي فيه بيغطي السطح كله.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-[#1c2a44] bg-[#0a101c]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-bold text-[#111726]">
            ن
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold text-[#f2f3f7]">نيوتن</span>
            <span className="block text-xs text-[#9aa3b4]">الفيزياء — ثانوية عامة</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#c9cfdb] md:flex">
          <Link href="/#courses" className="hover:text-gold-bright">الدورات</Link>
          <Link href="/#how" className="hover:text-gold-bright">إزاي بتشتغل</Link>
          <Link href="/#teacher" className="hover:text-gold-bright">عن المدرس</Link>
          <Link href="/#pay" className="hover:text-gold-bright">الدفع</Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/account" className="hidden text-sm font-medium text-[#c9cfdb] hover:text-gold-bright sm:inline">
            حسابي
          </Link>
          <Link
            href="/signup"
            className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-[#111726] transition hover:bg-brand-dark"
          >
            اعمل حساب
          </Link>
        </div>
      </div>
    </header>
  );
}
