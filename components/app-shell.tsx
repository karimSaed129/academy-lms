import Link from "next/link";
import type { ReactNode } from "react";

const navItems = [
  { href: "/account", label: "الرئيسية", icon: "home" },
  { href: "/#courses", label: "الدورات", icon: "book" },
  { href: "/account#week", label: "الحصص المباشرة", icon: "live" },
  { href: "/account#upcoming", label: "الواجبات والاختبارات", icon: "check" },
  { href: "/account#results", label: "النتائج", icon: "chart" },
] as const;

const tabItems = [
  { href: "/account", label: "الرئيسية", icon: "home" },
  { href: "/#courses", label: "الدورات", icon: "book" },
  { href: "/account#week", label: "الحصص", icon: "live" },
  { href: "/account", label: "الحساب", icon: "user" },
] as const;

function Icon({ name, className = "size-5" }: { name: string; className?: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...common}>
      {name === "home" && <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />}
      {name === "book" && <path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3zM17 20H8a3 3 0 0 1-3-3" />}
      {name === "live" && <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 12 5-3v6z" /></>}
      {name === "check" && <><path d="M4 6h10M4 12h7M4 18h5" /><path d="m15 15 3 3 5-6" /></>}
      {name === "chart" && <path d="M5 19V9m7 10V5m7 14v-7" />}
      {name === "user" && <><circle cx="12" cy="8" r="3.2" /><path d="M5 20c1.2-3.5 3.7-5 7-5s5.8 1.5 7 5" /></>}
      {name === "logout" && <path d="M15 12H4m4-4-4 4 4 4M14 5h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4" />}
    </svg>
  );
}

export function AppShell({
  displayName,
  subtitle,
  children,
  signOut,
}: {
  displayName: string;
  subtitle?: string;
  children: ReactNode;
  signOut?: ReactNode;
}) {
  const initial = displayName.trim().charAt(0) || "ن";

  return (
    <div className="min-h-screen bg-paper lg:flex">
      {/* الشريط الجانبي — ديسكتوب */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-s border-line bg-white px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2">
          <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-bold text-white">ن</span>
          <span className="leading-tight">
            <span className="block text-base font-bold text-ink">نيوتن</span>
            <span className="block text-[11px] text-muted">الفيزياء — ثانوية عامة</span>
          </span>
        </Link>

        <nav className="flex-1 space-y-1">
          {navItems.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                index === 0
                  ? "flex items-center gap-3 rounded-xl bg-brand-soft px-3 py-2.5 text-sm font-semibold text-brand-dark"
                  : "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink/70 transition hover:bg-paper hover:text-ink"
              }
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-6 rounded-2xl border border-line bg-paper p-3">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-white">
              {initial}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
              {subtitle ? <p className="truncate text-[11px] text-muted">{subtitle}</p> : null}
            </div>
          </div>
          {signOut ? <div className="mt-3">{signOut}</div> : null}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* شريط علوي — موبايل */}
        <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-brand text-sm font-bold text-white">ن</span>
              <span className="text-sm font-bold text-ink">نيوتن</span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                {initial}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>

      {/* تابات سفلية — موبايل */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur lg:hidden">
        <ul className="mx-auto flex max-w-md items-stretch justify-between px-2 py-1.5">
          {tabItems.map((tab, index) => (
            <li key={tab.label} className="flex-1">
              <Link
                href={tab.href}
                className={
                  index === 0
                    ? "flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-brand"
                    : "flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] text-ink/60"
                }
              >
                <Icon name={tab.icon} className="size-5" />
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
