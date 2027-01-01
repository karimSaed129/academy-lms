import { HomePage } from "@/components/home-page";

// معاينة خطوط على الصفحة الرئيسية الحقيقية — مش على اللايف.
export const instant = false;

const OPTIONS: Record<string, { cls: string; title: string }> = {
  "1": { cls: "font-opt-1", title: "Noto Kufi Arabic + IBM Plex Sans Arabic" },
  "2": { cls: "font-opt-2", title: "Tajawal + Almarai" },
  "3": { cls: "font-opt-3", title: "Amiri + Rubik" },
};

export default async function PreviewPage({ params }: PageProps<"/preview/[option]">) {
  const { option } = await params;
  const pick = OPTIONS[option];
  return <HomePage fontClass={pick?.cls ?? ""} />;
}
