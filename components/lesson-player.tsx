"use client";

import Link from "next/link";
import { useCallback, useRef, useState, useTransition, type FormEvent } from "react";
import { addNote, askQuestion, deleteNote, saveProgress } from "@/app/actions/player";
import type {
  ChapterModule,
  LessonPlayerData,
  PlayerNote,
  PlayerQuestion,
} from "@/lib/player-types";

const KIND_LABELS: Record<string, string> = {
  video: "فيديو شرح",
  live: "حصة مباشرة",
  text: "قراءة",
  quiz: "اختبار",
  assignment: "واجب",
};

function clock(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function arWhen(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const time = new Intl.DateTimeFormat("ar-EG", { hour: "numeric", minute: "2-digit" }).format(date);
  if (date.toDateString() === now.toDateString()) return `النهارده ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return `أمس ${time}`;
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(date);
}

function IconCheck({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

function IconLock({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="1.5" />
      <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
    </svg>
  );
}

function IconPlay({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.87l11-6.5a1 1 0 0 0 0-1.74l-11-6.5A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

function IconArrow({ direction = "end", className = "size-3.5" }: { direction?: "start" | "end"; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === "end" ? "M4 12h15m-5-5 5 5-5 5" : "M20 12H5m5-5-5 5 5 5"} />
    </svg>
  );
}

/* ------------------------------- الفصول -------------------------------- */

function Chapters({
  modules,
  currentId,
  courseSlug,
}: {
  modules: ChapterModule[];
  currentId: string;
  courseSlug: string;
}) {
  return (
    <ol className="space-y-4">
      {modules.map((module, moduleIndex) => (
        <li key={module.id}>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[10px] tracking-[0.14em] text-ink/35">{pad(moduleIndex + 1)}</span>
            <span className="text-[11px] font-semibold leading-relaxed text-ink/60">{module.title}</span>
          </div>

          <ul className="mt-1.5 border-s border-line">
            {module.lessons.map((item, index) => {
              const active = item.id === currentId;
              const row = (
                <span className="flex items-start gap-2">
                  <span
                    className={
                      item.completed
                        ? "mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] bg-ink/[0.06] text-ink/55"
                        : active
                          ? "mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] bg-brand text-[#111726]"
                          : item.locked
                            ? "mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] bg-transparent text-ink/25"
                            : "mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] bg-transparent font-mono text-[10px] text-ink/35"
                    }
                  >
                    {item.completed ? <IconCheck /> : item.locked ? <IconLock /> : active ? <IconPlay className="size-2.5" /> : pad(index + 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={
                        active
                          ? "block text-[13px] font-bold leading-snug text-ink"
                          : item.locked
                            ? "block text-[13px] leading-snug text-ink/35"
                            : "block text-[13px] leading-snug text-ink/75"
                      }
                    >
                      {item.title}
                    </span>
                    {item.durationMinutes || item.isFreePreview ? (
                      <span className="mt-0.5 flex items-center gap-2">
                        {item.durationMinutes ? (
                          <span className="font-mono text-[10px] text-muted tnum">{item.durationMinutes}د</span>
                        ) : null}
                        {item.isFreePreview ? <span className="text-[10px] font-semibold text-brand-deep">مفتوح</span> : null}
                      </span>
                    ) : null}
                  </span>
                </span>
              );

              if (item.locked) {
                return (
                  <li key={item.id} title="بيفتح بعد تفعيل الاشتراك">
                    <div className="-ms-px border-s-2 border-transparent px-2 py-1.5">{row}</div>
                  </li>
                );
              }

              return (
                <li key={item.id}>
                  <Link
                    href={`/learn/${courseSlug}/${item.id}`}
                    className={
                      active
                        ? "-ms-px block border-s-2 border-brand bg-brand-soft/70 px-2 py-1.5"
                        : "-ms-px block border-s-2 border-transparent px-2 py-1.5 transition hover:border-line hover:bg-ink/[0.02]"
                    }
                  >
                    {row}
                  </Link>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------- المشغل -------------------------------- */

export function LessonPlayer(data: LessonPlayerData) {
  const { course, lesson, modules, prev, next, bunnyLibraryId } = data;

  const [notes, setNotes] = useState<PlayerNote[]>(data.notes);
  const [questions, setQuestions] = useState<PlayerQuestion[]>(data.questions);
  const [completed, setCompleted] = useState(data.initialCompleted);
  const [position, setPosition] = useState(data.initialPosition);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  const [noteBody, setNoteBody] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [questionBody, setQuestionBody] = useState("");
  const [questionError, setQuestionError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSavedRef = useRef(0);

  const [isSavingProgress, startProgress] = useTransition();
  const [isSavingNote, startNote] = useTransition();
  const [isAsking, startAsk] = useTransition();

  const directSource = lesson.videoProvider === "url" && lesson.videoAssetId ? lesson.videoAssetId : null;
  const embedSource =
    lesson.videoProvider === "bunny" && lesson.videoAssetId && bunnyLibraryId
      ? `https://iframe.mediadelivery.net/embed/${bunnyLibraryId}/${lesson.videoAssetId}?autoplay=false`
      : null;
  const hasVideo = Boolean(directSource || embedSource);

  const flat = modules.flatMap((module) => module.lessons);
  const lessonIndex = flat.findIndex((item) => item.id === lesson.id);
  const coursePct = course.total > 0 ? Math.round((course.completed / course.total) * 100) : 0;
  const lessonDuration = lesson.durationSeconds ?? 0;

  const persist = useCallback(
    (seconds: number, done: boolean) => {
      setSaveState("saving");
      startProgress(async () => {
        const result = await saveProgress(lesson.id, seconds, done);
        setSaveState(result.ok ? "saved" : "idle");
      });
    },
    [lesson.id],
  );

  const handleTime = () => {
    const video = videoRef.current;
    if (!video) return;
    const seconds = video.currentTime;
    setPosition(seconds);
    if (Math.abs(seconds - lastSavedRef.current) >= 15) {
      lastSavedRef.current = seconds;
      persist(Math.floor(seconds), completed);
    }
  };

  const seekTo = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = seconds;
    video.play().catch(() => {});
  };

  const toggleCompleted = () => {
    const value = !completed;
    const target = value ? Math.max(Math.floor(position), lessonDuration) : Math.floor(position);
    setCompleted(value);
    persist(target, value);
  };

  const submitNote = (event: FormEvent) => {
    event.preventDefault();
    const text = noteBody.trim();
    if (!text) return;
    setNoteError(null);
    startNote(async () => {
      const result = await addNote(lesson.id, text, hasVideo ? Math.floor(position) : null);
      if (result.ok) {
        setNotes((current) => [result.note, ...current]);
        setNoteBody("");
      } else {
        setNoteError(result.error);
      }
    });
  };

  const removeNote = (id: string) => {
    const before = notes;
    setNotes((current) => current.filter((note) => note.id !== id));
    startNote(async () => {
      const result = await deleteNote(id);
      if (!result.ok) setNotes(before);
    });
  };

  const submitQuestion = (event: FormEvent) => {
    event.preventDefault();
    const text = questionBody.trim();
    if (!text) return;
    setQuestionError(null);
    startAsk(async () => {
      const result = await askQuestion(lesson.id, text, hasVideo ? Math.floor(position) : null);
      if (result.ok) {
        setQuestions((current) => [result.question, ...current]);
        setQuestionBody("");
      } else {
        setQuestionError(result.error);
      }
    });
  };

  return (
    <div className="min-h-screen">
      {/* الهيدر — ورق صلب، خط فاصل واحد */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1460px] items-center gap-3 px-4 py-2.5 sm:gap-4 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-[7px] bg-ink text-[13px] font-bold text-paper">ن</span>
            <span className="hidden leading-none sm:block">
              <span className="block text-[13px] font-bold text-ink">نيوتن</span>
              <span className="mt-0.5 block font-mono text-[9px] tracking-[0.18em] text-muted">PHYSICS · G12</span>
            </span>
          </Link>

          <span className="h-6 w-px bg-line" />

          <p className="min-w-0 flex-1 truncate text-[12px] text-ink/60">
            <span className="text-ink/85">{lesson.title}</span>
            <span className="mx-1.5 text-ink/25">/</span>
            {course.title}
          </p>

          <span className="hidden font-mono text-[10px] tracking-[0.12em] text-muted sm:block">
            {pad(lessonIndex + 1)} / {pad(course.total)}
          </span>

          <Link
            href="/account"
            className="shrink-0 border border-line bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink/70 transition hover:border-ink/25 hover:text-ink"
          >
            لوحة التقدم
          </Link>
        </div>
        <div className="h-px w-full bg-line">
          <div className="h-full bg-brand transition-[width] duration-500" style={{ width: `${coursePct}%` }} />
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1460px] px-4 pb-16 pt-5 sm:px-6 lg:px-10 lg:pt-7">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-8">
          {/* الفيديو + تفاصيل الدرس */}
          <section className="min-w-0 lg:col-start-1 lg:row-start-1">
            <div className="glass-dark glass-shine overflow-hidden rounded-[14px]">
              <div className="relative aspect-video w-full bg-[#080d16]">
                {directSource ? (
                  <video
                    ref={videoRef}
                    src={directSource}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full bg-black object-contain"
                    onTimeUpdate={handleTime}
                    onPause={() => persist(Math.floor(position), completed)}
                    onEnded={() => {
                      setCompleted(true);
                      persist(lessonDuration, true);
                    }}
                  />
                ) : embedSource ? (
                  <iframe
                    src={embedSource}
                    title={lesson.title}
                    allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center">
                    <span className="grid size-12 place-items-center rounded-full border border-[#e7e9ee]/20 text-[#e7e9ee]/55">
                      <IconPlay className="size-4" />
                    </span>
                    <p className="mt-1 text-[13px] font-semibold text-[#e7e9ee]/80">الفيديو لسه مش مرفوع</p>
                    <p className="max-w-xs text-[11px] leading-relaxed text-[#e7e9ee]/40">
                      الدرس محفوظ في مكانه في المنهج، والفيديو بيتضاف هنا قبل ما الدورة تفتح.
                    </p>
                    {lessonDuration > 0 ? (
                      <span className="mt-1 font-mono text-[10px] tracking-[0.14em] text-[#e7e9ee]/40">{clock(lessonDuration)}</span>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono text-[10px] tracking-[0.14em] text-muted">
                {KIND_LABELS[lesson.kind] ?? "درس"} · {clock(lessonDuration)}
              </span>
              {lesson.isFreePreview ? (
                <span className="text-[10px] font-semibold text-brand-deep">معاينة مجانية</span>
              ) : null}
              {completed ? <span className="text-[10px] font-semibold text-emerald-700">مكتمل</span> : null}
            </div>

            <h1 className="mt-2 max-w-2xl text-[22px] font-bold leading-snug text-ink sm:text-[26px]">{lesson.title}</h1>
            <p className="mt-1.5 text-[11px] text-muted">{lesson.moduleTitle}</p>

            {lesson.description ? (
              <p className="mt-3 max-w-2xl border-s-2 border-line ps-3 text-[13px] leading-relaxed text-ink/65">
                {lesson.description}
              </p>
            ) : null}

            {/* التقدم والأزرار */}
            <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
              <div className="h-[3px] flex-1 bg-line">
                <div
                  className="h-full bg-brand transition-[width] duration-500"
                  style={{ width: `${lessonDuration > 0 ? Math.min(100, Math.round((position / lessonDuration) * 100)) : completed ? 100 : 0}%` }}
                />
              </div>
              <span className="shrink-0 font-mono text-[10px] text-muted tnum">
                {clock(position)} / {lessonDuration > 0 ? clock(lessonDuration) : "—"}
              </span>
              <span className="w-12 shrink-0 font-mono text-[9px] tracking-[0.1em] text-muted">
                {saveState === "saving" || isSavingProgress ? "SAVING" : saveState === "saved" ? "SAVED" : ""}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleCompleted}
                className={
                  completed
                    ? "border border-ink/15 bg-white px-3.5 py-2 text-[12px] font-semibold text-ink/70 transition hover:border-ink/30"
                    : "bg-brand px-3.5 py-2 text-[12px] font-semibold text-[#111726] transition hover:bg-brand-dark"
                }
              >
                {completed ? "مكتمل — ارجع عنه" : "علّم الدرس كمكتمل"}
              </button>

              <span className="flex-1" />

              {prev ? (
                <Link
                  href={`/learn/${course.slug}/${prev.id}`}
                  className="flex items-center gap-1.5 px-2 py-2 text-[12px] font-semibold text-ink/55 transition hover:text-brand-deep"
                >
                  <IconArrow direction="start" />
                  السابق
                </Link>
              ) : null}
              {next ? (
                <Link
                  href={`/learn/${course.slug}/${next.id}`}
                  className="flex items-center gap-1.5 px-2 py-2 text-[12px] font-semibold text-ink/70 transition hover:text-brand-deep"
                >
                  التالي
                  <IconArrow />
                </Link>
              ) : null}
            </div>
          </section>

          {/* الفصول — عمود ضيق على الشمال */}
          <aside className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-[4.5rem]">
            <div className="hidden lg:block border border-line bg-white/90">
              <div className="flex items-baseline justify-between border-b border-line px-3 py-2.5">
                <h2 className="text-[12px] font-bold text-ink">فصول الحصة</h2>
                <span className="font-mono text-[10px] text-muted tnum">
                  {pad(course.completed)}/{pad(course.total)}
                </span>
              </div>
              <div className="max-h-[calc(100vh-11rem)] overflow-y-auto p-3">
                <Chapters modules={modules} currentId={lesson.id} courseSlug={course.slug} />
              </div>
            </div>

            <details className="border border-line bg-white/90 lg:hidden">
              <summary className="flex cursor-pointer list-none items-baseline justify-between px-3 py-2.5">
                <span className="text-[12px] font-bold text-ink">فصول الحصة</span>
                <span className="font-mono text-[10px] text-muted tnum">
                  {pad(course.completed)}/{pad(course.total)} · {coursePct}%
                </span>
              </summary>
              <div className="border-t border-line p-3">
                <Chapters modules={modules} currentId={lesson.id} courseSlug={course.slug} />
              </div>
            </details>
          </aside>

          {/* الملاحظات والأسئلة — تحت الفيديو */}
          <section className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
            {/* الملاحظات */}
            <div className="border border-line bg-white">
              <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
                <h2 className="text-[13px] font-bold text-ink">ملاحظاتك على الدرس</h2>
                <span className="label-mono">
                  {notes.length > 0 ? `${pad(notes.length)} NOTES` : "EMPTY"}
                </span>
              </div>

              <form onSubmit={submitNote} className="p-4">
                <textarea
                  value={noteBody}
                  onChange={(event) => setNoteBody(event.target.value)}
                  rows={2}
                  placeholder="اكتب النقطة اللي عايز ترجع لها…"
                  className="w-full resize-y border border-line bg-paper px-3 py-2 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-ink/30 focus:border-brand/50 focus:bg-white"
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] text-muted">
                    {hasVideo ? `@ ${clock(position)}` : "LESSON NOTE"}
                  </p>
                  <button
                    type="submit"
                    disabled={isSavingNote || !noteBody.trim()}
                    className="bg-brand px-3 py-1.5 text-[11px] font-semibold text-[#111726] transition hover:bg-ink/85 disabled:opacity-35"
                  >
                    {isSavingNote ? "بيتحفظ…" : "احفظ الملاحظة"}
                  </button>
                </div>
                {noteError ? <p className="mt-2 text-[11px] font-semibold text-red-600">{noteError}</p> : null}
              </form>

              {notes.length === 0 ? (
                <p className="border-t border-line px-4 py-6 text-center text-[11px] text-muted">
                  مفيش ملاحظات على الدرس ده — الملاحظات بتتحفظ على حسابك.
                </p>
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {notes.map((note) => (
                    <li key={note.id} className="flex items-start gap-3 px-4 py-3">
                      {note.atSeconds !== null ? (
                        <button
                          type="button"
                          onClick={() => seekTo(note.atSeconds ?? 0)}
                          disabled={!hasVideo}
                          className="shrink-0 border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink/70 tnum transition hover:border-brand hover:text-brand-deep disabled:opacity-50"
                        >
                          {clock(note.atSeconds)}
                        </button>
                      ) : (
                        <span className="shrink-0 font-mono text-[9px] tracking-[0.12em] text-muted">NOTE</span>
                      )}
                      <p className="min-w-0 flex-1 whitespace-pre-line text-[13px] leading-relaxed text-ink/80">{note.body}</p>
                      <button
                        type="button"
                        onClick={() => removeNote(note.id)}
                        className="shrink-0 text-[10px] text-muted transition hover:text-red-600"
                      >
                        حذف
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* الأسئلة — سطح مختلف: حافة زرقاء، حواف حادة */}
            <div className="border border-line border-s-[3px] border-s-brand bg-white">
              <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
                <h2 className="text-[13px] font-bold text-ink">أسئلتك للمدرس</h2>
                <span className="label-mono">Q&amp;A</span>
              </div>

              <form onSubmit={submitQuestion} className="p-4">
                <textarea
                  value={questionBody}
                  onChange={(event) => setQuestionBody(event.target.value)}
                  rows={2}
                  placeholder="اكتب النقطة اللي وقفت عندها…"
                  className="w-full resize-y border border-line bg-paper px-3 py-2 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-ink/30 focus:border-brand/50 focus:bg-white"
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] text-muted">{hasVideo ? `@ ${clock(position)}` : "QUESTION"}</p>
                  <button
                    type="submit"
                    disabled={isAsking || !questionBody.trim()}
                    className="border border-brand/30 bg-brand-soft px-3 py-1.5 text-[11px] font-semibold text-brand-dark transition hover:bg-brand/10 disabled:opacity-35"
                  >
                    {isAsking ? "بيبعت…" : "ابعت السؤال"}
                  </button>
                </div>
                {questionError ? <p className="mt-2 text-[11px] font-semibold text-red-600">{questionError}</p> : null}
              </form>

              {questions.length === 0 ? (
                <p className="border-t border-line px-4 py-6 text-center text-[11px] text-muted">
                  مفيش أسئلة على الدرس ده لسه. المدرس بيرد هنا.
                </p>
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {questions.map((question) => (
                    <li key={question.id} className="px-4 py-3">
                      <div className="flex items-start gap-3">
                        {question.atSeconds !== null ? (
                          <button
                            type="button"
                            onClick={() => seekTo(question.atSeconds ?? 0)}
                            disabled={!hasVideo}
                            className="shrink-0 border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink/70 tnum transition hover:border-brand hover:text-brand-deep disabled:opacity-50"
                          >
                            {clock(question.atSeconds)}
                          </button>
                        ) : null}
                        <p className="min-w-0 flex-1 whitespace-pre-line text-[13px] leading-relaxed text-ink/80">{question.body}</p>
                        <span className="shrink-0 text-[10px] text-muted">{arWhen(question.createdAt)}</span>
                      </div>
                      {question.answer ? (
                        <div className="mt-2 border-s-2 border-brand/30 bg-brand-soft/60 px-3 py-2">
                          <p className="label-mono text-brand-dark">رد المدرس</p>
                          <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-ink/75">{question.answer}</p>
                        </div>
                      ) : (
                        <p className="mt-1.5 font-mono text-[9px] tracking-[0.12em] text-accent">AWAITING REPLY</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
