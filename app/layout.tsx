import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "أكاديمية الشريف — منصة دروس الفيزياء أونلاين",
  description:
    "منصة تعليمية لمدرس الفيزياء: دورات مسجلة، حصص مباشرة، واجبات وامتحانات، ومتابعة تقدم الطالب. الدفع إنستاباي أو فودافون كاش أو تحويل بنكي.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-paper text-ink">{children}</body>
    </html>
  );
}
