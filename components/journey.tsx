"use client";

import { useEffect, useRef, useState } from "react";

type Step = {
  key: string;
  label: string;
  title: string;
  body: string;
};

const STEPS: Step[] = [
  {
    key: "lesson",
    label: "LESSON",
    title: "بيبدأ من درس",
    body: "يفتح الحصة، يشوف الفصول على جنب، ويقف عند أي لحظة يكتب ملاحظة أو يسأل المدرس. تقدمه بيتحفظ لوحده.",
  },
  {
    key: "assignment",
    label: "ASSIGNMENT",
    title: "وبعدها واجب",
    body: "واجب على الدرس بموعد واضح. يكتب الحل أو يحط لينك ملفه، والتسليم بيوصل للمدرس على طول.",
  },
  {
    key: "grade",
    label: "GRADE",
    title: "المدرس بيصحح",
    body: "الدرجة والملاحظة بترجع للطالب في نفس المكان، ومتوسط درجاته بيتحدّث في لوحته.",
  },
  {
    key: "certificate",
    label: "CERTIFICATE",
    title: "ويخلص بشهادة",
    body: "لما يخلص المنهج، شهادة إتمام برقم تسلسلي تتحفظ في حسابه — تقدر تتأكد منها في أي وقت.",
  },
];

function LessonVisual() {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="font-mono text-[9px] tracking-[0.14em] text-muted">LESSON 03 / 09</span>
        <span className="font-mono text-[9px] text-brand-deep">42%</span>
      </div>
      <div className="relative aspect-video bg-[#080d16]">
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="grid size-10 place-items-center rounded-full border border-[#e7e9ee]/25 text-[#e7e9ee]/60">
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13a1 1 0 0 0 1.5.87l11-6.5a1 1 0 0 0 0-1.74l-11-6.5A1 1 0 0 0 8 5.5Z" />
            </svg>
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-[#e7e9ee]/15">
          <div className="h-full w-[42%] bg-brand" />
        </div>
      </div>
      <div className="space-y-1.5 px-3 py-2.5">
        {["الوحدة الأولى · الكهربية الساكنة", "قانون كولوم", "المجال الكهربي"].map((line, index) => (
          <div key={line} className="flex items-center gap-2">
            <span className={index === 1 ? "size-1.5 bg-brand" : "size-1.5 bg-line"} />
            <span className={index === 1 ? "text-[11px] font-semibold text-ink" : "text-[11px] text-ink/50"}>{line}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AssignmentVisual() {
  return (
    <div className="rounded-[10px] border border-line bg-white">
      <div className="flex items-baseline justify-between border-b border-line px-3 py-2">
        <span className="text-[11px] font-bold text-ink">واجب الوحدة الأولى</span>
        <span className="font-mono text-[9px] text-accent">DUE · ٢ يناير</span>
      </div>
      <div className="px-3 py-2.5">
        <div className="rounded-[6px] border border-line bg-paper px-2.5 py-2">
          <p className="text-[10px] leading-relaxed text-ink/70">ق = ك١ × ك٢ / ف²</p>
          <p className="mt-1 text-[10px] leading-relaxed text-ink/40">التجربة اتعملت والنتيجة…</p>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-mono text-[9px] text-muted">MAX · 20</span>
          <span className="bg-brand px-2 py-1 text-[10px] font-bold text-[#111726]">سلّم الواجب</span>
        </div>
      </div>
    </div>
  );
}

function GradeVisual() {
  return (
    <div className="rounded-[10px] border border-line bg-white">
      <div className="flex items-baseline justify-between border-b border-line px-3 py-2">
        <span className="text-[11px] font-bold text-ink">النتيجة</span>
        <span className="font-mono text-[9px] text-muted">GRADED</span>
      </div>
      <div className="flex items-end justify-between px-3 py-3">
        <div>
          <p className="font-mono text-[34px] font-medium leading-none text-ink tnum">18</p>
          <p className="mt-1 font-mono text-[9px] text-muted">من ٢٠</p>
        </div>
        <div className="max-w-[60%] border-s-2 border-brand/40 bg-brand-soft/40 px-2 py-1.5">
          <p className="text-[10px] leading-relaxed text-ink/70">حل مرتب، راجع الوحدات في السؤال الأخير.</p>
        </div>
      </div>
    </div>
  );
}

function CertificateVisual() {
  return (
    <div className="rounded-[10px] border border-brand/35 bg-white p-4">
      <div className="flex items-start justify-between">
        <span className="grid size-8 place-items-center rounded-[6px] bg-ink text-[11px] font-bold text-paper">ن</span>
        <span className="font-mono text-[8px] tracking-[0.16em] text-muted">CERTIFICATE</span>
      </div>
      <p className="mt-3 text-[12px] font-bold text-ink">شهادة إتمام — الفيزياء</p>
      <p className="mt-1 font-mono text-[9px] text-muted">NWT-2027-WKGU7Q</p>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-2">
        <span className="text-[9px] text-muted">الصف الثالث الثانوي</span>
        <span className="font-mono text-[9px] text-brand-deep">2027</span>
      </div>
    </div>
  );
}

const VISUALS = [LessonVisual, AssignmentVisual, GradeVisual, CertificateVisual];

export function Journey() {
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset.index ?? 0);
          setActive(index);
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );

    for (const node of stepRefs.current) {
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <section id="journey" className="border-y border-line bg-paper">
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <div className="max-w-2xl">
          <p className="label-mono">THE STUDENT JOURNEY</p>
          <h2 className="mt-3 text-2xl font-extrabold leading-snug text-ink md:text-3xl">
            من أول درس لحد الشهادة — كل خطوة في مكانها
          </h2>
        </div>

        <div className="mt-10 lg:grid lg:grid-cols-[1fr_1fr] lg:gap-14">
          {/* الخطوات */}
          <div>
            {STEPS.map((step, index) => {
              const Visual = VISUALS[index];
              const isActive = reduced || index === active;
              return (
                <div
                  key={step.key}
                  data-index={index}
                  ref={(node) => {
                    stepRefs.current[index] = node;
                  }}
                  className={
                    reduced
                      ? "border-t border-line py-6 first:border-t-0"
                      : "border-t border-line py-10 transition-opacity duration-300 lg:min-h-[52vh] lg:py-16 lg:first:border-t-0 " +
                        (isActive ? "opacity-100" : "lg:opacity-45")
                  }
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-muted">{step.label}</span>
                    <span className="h-px flex-1 bg-line" />
                    <span className="font-mono text-[10px] text-brand-deep tnum">0{index + 1}</span>
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-ink md:text-2xl">{step.title}</h3>
                  <p className="mt-2 max-w-md text-[13px] leading-relaxed text-ink/65">{step.body}</p>

                  {/* على الموبايل (أو مع reduced-motion) الرسم جوه الخطوة */}
                  <div className={reduced ? "mt-4" : "mt-4 lg:hidden"}>
                    <Visual />
                  </div>
                </div>
              );
            })}
          </div>

          {/* الشاشة الثابتة على الديسكتوب */}
          {!reduced ? (
            <div className="hidden lg:block">
              <div className="sticky top-24">
                <div className="relative h-[300px]">
                  {VISUALS.map((Visual, index) => (
                    <div
                      key={STEPS[index].key}
                      aria-hidden={index !== active}
                      className={
                        "absolute inset-0 transition-all duration-500 ease-out " +
                        (index === active
                          ? "translate-y-0 scale-100 opacity-100"
                          : "pointer-events-none translate-y-3 scale-[0.98] opacity-0")
                      }
                    >
                      <Visual />
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-1.5">
                  {STEPS.map((step, index) => (
                    <span
                      key={step.key}
                      className={
                        index === active
                          ? "h-[2px] w-8 bg-brand transition-all"
                          : "h-[2px] w-8 bg-line transition-all"
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
