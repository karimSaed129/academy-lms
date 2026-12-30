import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// عميل Supabase للسيرفر (Server Components / Server Actions).
// القراءة من الكوكيز بتخلي الجلسة تتنقل بين الصفحات.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // بيتحصل في Server Component (مش مسموح يكتب كوكيز) — الجلسة بتتجدد في الـactions.
          }
        },
      },
    },
  );
}
