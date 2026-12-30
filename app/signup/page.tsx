import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";

// الصفحات دي بتقرأ الكوكيز (جلسة المستخدم) فمحتاجة تتنفذ وقت الطلب مش وقت الـbuild.
export const instant = false;

export const metadata = { title: "إنشاء حساب — نيوتن" };

export default async function SignupPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/account");

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 shadow-sm">
        <Link href="/" className="mb-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-bold text-[#111726]">ن</span>
          <span className="text-base font-bold text-ink">نيوتن</span>
        </Link>
        <h1 className="text-2xl font-extrabold text-ink">إنشاء حساب طالب</h1>
        <p className="mb-6 mt-1 text-sm text-ink/70">حساب واحد لكل حاجة: الدورات، الواجبات، والاشتراك.</p>
        <AuthForm mode="signup" />
      </div>
    </main>
  );
}
