import Link from "next/link";
import type { ReactNode } from "react";

type Role = "student" | "teacher" | "admin";

const NAV: Record<Role, { href: string; label: string; icon: string }[]> = {
  student: [
    { href: "/account", label: "الرئيسية", icon: "home" },
    { href: "/#courses", label: "الدورات", icon: "book" },
    { href: "/account#week", label: "الحصص المباشرة", icon: "live" },
    { href: "/assignments", label: "الواجبات والاختبارات", icon: "check" },
    { href: "/account#results", label: "النتائج", icon: "chart" },
  ],
  teacher: [
    { href: "/teacher", label: "طلبات الدفع", icon: "check" },
    { href: "/teacher#students", label: "طلابي", icon: "user" },
    { href: "/teacher#content", label: "المحتوى", icon: "book" },
    { href: "/account", label: "حسابي", icon: "home" },
  ],
  admin: [
    { href: "/admin", label: "لوحة الأدمن", icon: "chart" },
    { href: "/admin#users", label: "المستخدمين", icon: "user" },
    { href: "/admin#orders", label: "المدفوعات", icon: "check" },
    { href: "/teacher", label: "مراجعة الطلبات", icon: "book" },
  ],
};

const TABS: Record<Role, { href: string; label: string; icon: string }[]> = {
  student: [
    { href: "/account", label: "الرئيسية", icon: "home" },
    { href: "/#courses", label: "الدورات", icon: "book" },
    { href: "/account#week", label: "الحصص", icon: "live" },
    { href: "/account", label: "الحساب", icon: "user" },
  ],
  teacher: [
    { href: "/teacher", label: "الطلبات", icon: "check" },
    { href: "/teacher#students", label: "طلابي", icon: "user" },
    { href: "/account", label: "حسابي", icon: "home" },
  ],
  admin: [
    { href: "/admin", label: "الأدمن", icon: "chart" },
    { href: "/admin#users", label: "المستخدمين", icon: "user" },
    { href: "/teacher", label: "الطلبات", icon: "check" },
    { href: "/account", label: "حسابي", icon: "home" },
  ],
};

function Icon({ name, className = "size-[18px]" }: { name: string; className?: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...common}>
      {name === "home" && <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />}
      {name === "book" && <path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3zM17 20H8a3 3 0 0 1-3-3" />}
      {name === "live" && <><rect x="3" y="6" width="13" height="12" rx="1.5" /><path d="m16 12 5-3v6z" /></>}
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
  role = "student",
}: {
  displayName: string;
  subtitle?: string;
  children: ReactNode;
  signOut?: ReactNode;
  role?: Role;
}) {
  const initial = displayName.trim().charAt(0) || "ن";
  const navItems = NAV[role];
  const tabItems = TABS[role];

  return (
    <div className="min-h-screen lg:flex">
      {/* الشريط الجانبي — ورق صلب، خط فاصل واحد */}
      <aside className="sticky top-0 hidden h-screen w-[15.5rem] shrink-0 flex-col border-s border-line bg-paper px-3 py-5 lg:flex">
        <Link href="/" className="mb-7 flex items-center gap-2.5 px-1.5">
          <span className="grid size-8 place-items-center rounded-[7px] bg-ink text-[13px] font-bold text-paper">ن</span>
          <span className="leading-none">
            <span className="block text-[13px] font-bold text-ink">نيوتن</span>
            <span className="mt-1 block font-mono text-[9px] tracking-[0.18em] text-muted">PHYSICS · G12</span>
          </span>
        </Link>

        <nav className="flex-1">
          <p className="label-mono px-1.5 pb-2">MENU</p>
          <ul>
            {navItems.map((item, index) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={
                    index === 0
                      ? "-ms-px flex items-center gap-2.5 border-s-2 border-brand bg-brand-soft/60 px-1.5 py-2 text-[13px] font-semibold text-ink"
                      : "-ms-px flex items-center gap-2.5 border-s-2 border-transparent px-1.5 py-2 text-[13px] text-ink/60 transition hover:border-line hover:text-ink"
                  }
                >
                  <Icon name={item.icon} />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-line pt-3">
          <div className="flex items-center gap-2 px-1">
            <span className="grid size-8 place-items-center rounded-full bg-ink text-[11px] font-bold text-paper">
              {initial}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[12px] font-semibold text-ink">{displayName}</p>
              {subtitle ? <p className="truncate font-mono text-[9px] text-muted">{subtitle}</p> : null}
            </div>
          </div>
          {signOut ? <div className="mt-2.5">{signOut}</div> : null}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        {/* شريط علوي — موبايل */}
        <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-[6px] bg-ink text-[12px] font-bold text-paper">ن</span>
              <span className="text-[13px] font-bold text-ink">نيوتن</span>
            </Link>
            <span className="grid size-7 place-items-center rounded-full bg-ink text-[10px] font-bold text-paper">
              {initial}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>

      {/* تابات سفلية — موبايل */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 backdrop-blur lg:hidden">
        <ul className="mx-auto flex max-w-md items-stretch justify-between px-2 py-1.5">
          {tabItems.map((tab, index) => (
            <li key={tab.label} className="flex-1">
              <Link
                href={tab.href}
                className={
                  index === 0
                    ? "flex flex-col items-center gap-1 py-1 text-[10px] font-semibold text-brand-deep"
                    : "flex flex-col items-center gap-1 py-1 text-[10px] text-ink/50"
                }
              >
                <Icon name={tab.icon} />
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
