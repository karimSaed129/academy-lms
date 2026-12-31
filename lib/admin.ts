import { createClient } from "@/lib/supabase/server";

export type AdminUser = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: "student" | "teacher" | "admin";
  isActive: boolean;
  createdAt: string;
};

export type AdminOrder = {
  id: string;
  number: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  studentName: string;
  courseTitle: string;
  method: string | null;
};

export type AdminCourse = {
  id: string;
  title: string;
  slug: string;
  price: number;
  currency: string;
  isPublished: boolean;
  lessons: number;
  students: number;
};

export type AdminOverview = {
  counts: { users: number; students: number; teachers: number; admins: number; activeEnrollments: number; pendingOrders: number };
  revenue: { confirmed: number; currency: string };
  users: AdminUser[];
  orders: AdminOrder[];
  courses: AdminCourse[];
  payments: { instapay: string | null; vodafone: string | null; iban: string | null; bank: string | null };
};

export async function getAdminOverview(): Promise<AdminOverview> {
  const supabase = await createClient();

  const [{ data: profiles }, { data: orders }, { data: courses }, { data: outline }, { data: enrollments }, { data: teacherRow }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, email, phone, role, is_active, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("orders")
        .select("id, order_number, amount, currency, status, created_at, student_id, course_id, courses(title), payments(method)")
        .order("created_at", { ascending: false })
        .limit(30),
      supabase.from("courses").select("id, title, slug, price, currency, is_published").order("created_at", { ascending: true }),
      supabase.from("course_outline").select("course_id, id"),
      supabase.from("enrollments").select("course_id, status, expires_at"),
      supabase.from("teacher_profiles").select("instapay_handle, vodafone_cash_number, bank_name, bank_iban").limit(1).maybeSingle(),
    ]);

  const people = profiles ?? [];
  const nameById = new Map(people.map((row) => [row.id, row.full_name]));

  const lessonsByCourse = new Map<string, number>();
  for (const row of outline ?? []) {
    lessonsByCourse.set(row.course_id, (lessonsByCourse.get(row.course_id) ?? 0) + 1);
  }

  const studentsByCourse = new Map<string, number>();
  for (const row of enrollments ?? []) {
    if (row.status !== "active") continue;
    if (row.expires_at && new Date(row.expires_at) <= new Date()) continue;
    studentsByCourse.set(row.course_id, (studentsByCourse.get(row.course_id) ?? 0) + 1);
  }

  const activeEnrollments = (enrollments ?? []).filter(
    (row) => row.status === "active" && (!row.expires_at || new Date(row.expires_at) > new Date()),
  ).length;

  const allOrders = orders ?? [];
  const confirmed = allOrders
    .filter((row) => row.status === "approved")
    .reduce((sum, row) => sum + Number(row.amount), 0);

  return {
    counts: {
      users: people.length,
      students: people.filter((row) => row.role === "student").length,
      teachers: people.filter((row) => row.role === "teacher").length,
      admins: people.filter((row) => row.role === "admin").length,
      activeEnrollments,
      pendingOrders: allOrders.filter((row) => row.status === "pending_review").length,
    },
    revenue: { confirmed, currency: allOrders[0]?.currency ?? "EGP" },
    users: people.map((row) => ({
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      role: row.role as AdminUser["role"],
      isActive: row.is_active,
      createdAt: row.created_at,
    })),
    orders: allOrders.map((row) => {
      const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
      const payment = Array.isArray(row.payments) ? row.payments[0] : row.payments;
      return {
        id: row.id,
        number: row.order_number,
        amount: Number(row.amount),
        currency: row.currency,
        status: row.status,
        createdAt: row.created_at,
        studentName: nameById.get(row.student_id) ?? "طالب",
        courseTitle: course?.title ?? "—",
        method: payment?.method ?? null,
      };
    }),
    courses: (courses ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      price: Number(row.price),
      currency: row.currency,
      isPublished: row.is_published,
      lessons: lessonsByCourse.get(row.id) ?? 0,
      students: studentsByCourse.get(row.id) ?? 0,
    })),
    payments: {
      instapay: teacherRow?.instapay_handle ?? null,
      vodafone: teacherRow?.vodafone_cash_number ?? null,
      iban: teacherRow?.bank_iban ?? null,
      bank: teacherRow?.bank_name ?? null,
    },
  };
}
