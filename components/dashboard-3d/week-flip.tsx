"use client";

import { useEffect, useRef, useState } from "react";

export type WeekDay = {
  key: string;
  label: string;
  dayNumber: number;
  today: boolean;
  items: { id: string; title: string; kind: "live" | "assignment"; at: string; state: "late" | "upcoming" | "done" }[];
};

function timeLabel(iso: string) {
  return new Intl.DateTimeFormat("ar-EG", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(new Date(iso));
}

// خطة الأسبوع كسطح مجسّم بيتقلب بين الأيام (CSS 3D — أخف وأوضح للقراية من WebGL).
export function WeekFlip({ days, initialIndex }: { days: WeekDay[]; initialIndex: number }) {
  const [index, setIndex] = useState(initialIndex);
  const [rotation, setRotation] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const go = (next: number, dir: 1 | -1) => {
    if (next === index) return;
    setDirection(dir);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setIndex(next);
      return;
    }
    setAnimate(true);
    setRotation(dir * 78);
    const swap = window.setTimeout(() => {
      setIndex(next);
      setRotation(-dir * 78);
      const settle = window.setTimeout(() => setRotation(0), 30);
      timers.current.push(settle);
    }, 170);
    timers.current.push(swap);
  };

  const current = days[index] ?? days[0];
  if (!current) return null;

  return (
    <section id="week" className="border border-line bg-white">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
        <h2 className="text-[13px] font-bold text-ink">خطة الأسبوع</h2>
        <div className="flex items-center gap-3 font-mono text-[9px] tracking-[0.12em] text-muted">
          <span className="flex items-center gap-1">
            <span className="size-1.5 bg-brand" /> جاي
          </span>
          <span className="flex items-center gap-1">
            <span className="size-1.5 bg-accent" /> متأخر
          </span>
        </div>
      </div>

      {/* شريط الأيام — تنقّل */}
      <div className="grid grid-cols-7 divide-x divide-line border-b border-line">
        {days.map((day, dayIndex) => (
          <button
            key={day.key}
            type="button"
            onClick={() => go(dayIndex, dayIndex > index ? 1 : -1)}
            className={
              dayIndex === index
                ? "bg-brand-soft/60 px-1 py-2 text-center"
                : "px-1 py-2 text-center transition hover:bg-[#e7e9ee]/[0.03]"
            }
          >
            <span className="block font-mono text-[9px] tracking-[0.1em] text-muted">{day.label}</span>
            <span
              className={
                dayIndex === index
                  ? "block font-mono text-[14px] font-medium leading-tight text-brand-deep tnum"
                  : "block font-mono text-[14px] font-medium leading-tight text-ink/70 tnum"
              }
            >
              {String(day.dayNumber).padStart(2, "0")}
            </span>
            <span className="mx-auto mt-1 block h-[2px] w-4">
              {day.items.length > 0 ? <span className="block h-full bg-brand/60" /> : null}
            </span>
          </button>
        ))}
      </div>

      {/* السطح اللي بيتقلب */}
      <div className="p-4" style={{ perspective: "1000px" }}>
        <div
          className="origin-top"
          style={{
            transform: `rotateX(${rotation}deg)`,
            transformStyle: "preserve-3d",
            transition: animate ? "transform 170ms cubic-bezier(0.4, 0, 0.6, 1)" : "none",
            opacity: Math.abs(rotation) > 45 ? 0.4 : 1,
          }}
        >
          <div className="flex items-baseline justify-between">
            <p className="font-mono text-[10px] tracking-[0.14em] text-muted">
              {current.label} · {String(current.dayNumber).padStart(2, "0")}
              {current.today ? " · TODAY" : ""}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => go(Math.max(0, index - 1), -1)}
                disabled={index === 0}
                className="border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink/60 transition hover:border-brand hover:text-brand-deep disabled:opacity-25"
                aria-label="اليوم السابق"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => go(Math.min(days.length - 1, index + 1), 1)}
                disabled={index === days.length - 1}
                className="border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink/60 transition hover:border-brand hover:text-brand-deep disabled:opacity-25"
                aria-label="اليوم التالي"
              >
                →
              </button>
            </div>
          </div>

          {current.items.length === 0 ? (
            <p className="py-2 text-[10px] text-muted">مفيش مهام في اليوم ده.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {current.items.map((item) => (
                <li
                  key={item.id}
                  className={
                    item.state === "late"
                      ? "border-s-2 border-accent bg-accent/[0.06] px-2.5 py-2"
                      : "border-s-2 border-brand bg-brand-soft/40 px-2.5 py-2"
                  }
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="min-w-0 truncate text-[12px] font-semibold text-ink">{item.title}</p>
                    <span className="shrink-0 font-mono text-[10px] text-muted tnum">{timeLabel(item.at)}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[9px] tracking-[0.1em] text-muted">
                    {item.kind === "live" ? "LIVE" : "ASSIGNMENT"}
                    {item.state === "late" ? " · متأخر" : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <p className="border-t border-line px-4 py-2 font-mono text-[9px] tracking-[0.1em] text-muted">
        {direction > 0 ? "FLIP · NEXT DAY" : "FLIP · PREVIOUS DAY"} · اسحب الأيام من الشريط
      </p>
    </section>
  );
}
