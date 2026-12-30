import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "نيوتن — منصة دروس الفيزياء أونلاين",
  description:
    "نيوتن — منصة تعليمية لمدرس الفيزياء: دورات مسجلة، حصص مباشرة، واجبات وامتحانات، ومتابعة تقدم الطالب. الدفع إنستاباي أو فودافون كاش أو تحويل بنكي.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className="h-full">
      <head>
        <link
          rel="preload"
          href="/fonts/alexandria-arabic.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/ibm-plex-sans-arabic-arabic-400.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="flex min-h-full flex-col bg-paper text-ink">{children}</body>
    </html>
  );
}
