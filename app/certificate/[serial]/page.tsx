import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { getCertificate } from "@/lib/certificates";

export const instant = false;

const AR_DATE = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric" });

export async function generateMetadata({ params }: PageProps<"/certificate/[serial]">) {
  const { serial } = await params;
  const certificate = await getCertificate(decodeURIComponent(serial));
  return { title: certificate ? `شهادة ${certificate.student_name} — نيوتن` : "شهادة غير موجودة — نيوتن" };
}

export default async function CertificatePage({ params }: PageProps<"/certificate/[serial]">) {
  const { serial } = await params;
  const clean = decodeURIComponent(serial);
  const certificate = await getCertificate(clean);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-4 pb-20 pt-10 sm:pt-14">
        {!certificate ? (
          <div className="border border-line bg-white px-6 py-14 text-center">
            <p className="label-mono">CERTIFICATE · NOT FOUND</p>
            <h1 className="mt-3 text-xl font-bold text-ink">مفيش شهادة بالرقم ده</h1>
            <p className="mt-2 font-mono text-[12px] text-muted">{clean}</p>
            <p className="mt-4 text-[13px] text-ink/70">راجع الرقم مع المدرس، أو ابعت اللينك اللي وصلك زي ما هو.</p>
            <Link href="/" className="mt-6 inline-block border border-brand/50 px-4 py-2 text-[12px] font-bold text-brand-deep transition hover:bg-brand/10">
              الرئيسية
            </Link>
          </div>
        ) : (
          <>
            <p className="label-mono">VERIFIED · شهادة موثّقة</p>

            <article className="relative mt-4 overflow-hidden border border-brand/45 bg-[#fffdf7] px-6 py-10 shadow-[0_24px_60px_-40px_rgba(15,26,43,0.45)] sm:px-12 sm:py-14">
              <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-brand/70 to-transparent" />
              <span className="pointer-events-none absolute -left-24 -top-24 size-64 rounded-full bg-brand/15 blur-3xl" />

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="label-mono">NEWTON · الفيزياء</p>
                  <p className="mt-1 text-[11px] text-muted">منصة نيوتن للفيزياء — الثانوية العامة</p>
                </div>
                <div className="text-end">
                  <p className="label-mono">SERIAL</p>
                  <p className="mt-1 font-mono text-[13px] tracking-[0.14em] text-brand-deep">{certificate.serial}</p>
                </div>
              </div>

              <p className="mt-10 text-[12px] text-muted sm:mt-14">تشهد المنصة بأن</p>
              <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-[42px]">{certificate.student_name}</h1>

              <div className="mt-6 h-px w-24 bg-brand/60" />

              <p className="mt-6 text-[13px] leading-relaxed text-ink/75">
                أتمّ بنجاح منهج دورة
                <span className="mx-1 font-bold text-ink">{certificate.course_title}</span>
                على منصة نيوتن، واجتاز متطلباتها.
              </p>

              <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-line pt-6 sm:grid-cols-4">
                <div>
                  <dt className="label-mono">ISSUED</dt>
                  <dd className="mt-1 text-[12px] text-ink/85">{AR_DATE.format(new Date(certificate.issued_at))}</dd>
                </div>
                <div>
                  <dt className="label-mono">SCORE</dt>
                  <dd className="mt-1 font-mono text-[13px] text-ink/85">{certificate.score === null ? "—" : `${certificate.score} / 100`}</dd>
                </div>
                <div>
                  <dt className="label-mono">TEACHER</dt>
                  <dd className="mt-1 text-[12px] text-ink/85">نيوتن</dd>
                </div>
                <div>
                  <dt className="label-mono">STATUS</dt>
                  <dd className="mt-1 text-[12px] text-brand-deep">سارية</dd>
                </div>
              </dl>

              <div className="mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-6">
                <p className="max-w-sm text-[11px] leading-relaxed text-muted">
                  للتحقق من الشهادة، افتح اللينك ده وادخل الرقم المسلسل:
                  <span className="mt-1 block break-all font-mono text-[10px] text-ink/70">
                    academy-lms-nine.vercel.app/certificate/{certificate.serial}
                  </span>
                </p>
                <span className="grid size-14 place-items-center rounded-full border border-brand/50 font-display text-lg text-brand-deep">ن</span>
              </div>
            </article>

            <p className="mt-4 text-center text-[11px] text-muted">
              الشهادة مربوطة بالرقم المسلسل، ولو الرقم اتغيّر مش هتلاقيها.
            </p>
          </>
        )}
      </main>
    </>
  );
}
