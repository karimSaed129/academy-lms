// بيانات تجريبية (placeholder) للمرحلة صفر — تتشال لما يتوصل الداتابيز الحقيقي.
// كل الأسماء والأرقام هنا وهمية ومستخدمة بس لعرض الشكل.

export type Lesson = {
  id: string;
  title: string;
  duration: string;
  isFreePreview?: boolean;
};

export type Module = {
  id: string;
  title: string;
  lessons: Lesson[];
};

export type Course = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  level: string;
  priceEgp: number;
  monthlyEgp: number;
  lessonsCount: number;
  hours: string;
  studentsCount: number;
  rating: number;
  outcomes: string[];
  modules: Module[];
};

export const teacher = {
  name: "أ. محمد الشريف",
  headline: "مدرس الفيزياء — الثانوية العامة",
  bio: "١٤ سنة في تدريس الفيزياء، ودفعة كل سنة بتخلص المنهج قبل الامتحان بشهر. المنصة دي مكان واحد لكل حاجة: شرح مسجل، حصص مباشرة، واجبات، وامتحانات بتتصحح وتتابع مستواك.",
  stats: [
    { label: "سنة خبرة", value: "١٤" },
    { label: "طالب على المنصة", value: "٢٬٤٠٠" },
    { label: "ساعة شرح مسجلة", value: "١٨٠" },
  ],
};

export const courses: Course[] = [
  {
    slug: "physics-grade-12",
    title: "الفيزياء — الصف الثالث الثانوي",
    summary: "المنهج كامل بالترتيب: شرح مسجل لكل درس، حصة مباشرة كل أسبوع، وامتحان بعد كل وحدة.",
    description:
      "الكورس ده بيغطي منهج الفيزياء كامل للصف الثالث الثانوي، مقسّم وحدات زي ما الكتاب مقسّم بالظبط. كل درس فيه فيديو شرح، ملخص PDF، وواجب قصير بيتصحح ويتقالك غلطك فين. في آخر كل وحدة امتحان شامل، وحصة مباشرة أسبوعية على Zoom للأسئلة.",
    level: "الثانوية العامة",
    priceEgp: 1200,
    monthlyEgp: 250,
    lessonsCount: 48,
    hours: "٣٢ ساعة",
    studentsCount: 1240,
    rating: 4.9,
    outcomes: [
      "تفهم كل وحدة بالترتيب من أول الكهربية لحد الحديثة",
      "تحل مسائل الامتحان بنفس نمط الأسئلة المتكررة",
      "تلاقي غلطك في الواجب قبل ما تروح للحصة",
      "تراجع بملخصات قصيرة قبل الامتحان",
    ],
    modules: [
      {
        id: "m1",
        title: "الوحدة الأولى: الكهربية الساكنة",
        lessons: [
          { id: "l1", title: "مقدمة الكورس وخطة المذاكرة", duration: "٨ د", isFreePreview: true },
          { id: "l2", title: "قانون كولوم", duration: "٢٢ د" },
          { id: "l3", title: "المجال الكهربي", duration: "٢٥ د" },
          { id: "l4", title: "واجب الوحدة الأولى", duration: "١٥ د" },
        ],
      },
      {
        id: "m2",
        title: "الوحدة الثانية: التيار الكهربي",
        lessons: [
          { id: "l5", title: "المقاومة وقانون أوم", duration: "٢٧ د" },
          { id: "l6", title: "توصيل المقاومات", duration: "٢٤ د", isFreePreview: true },
          { id: "l7", title: "حصة مباشرة: حل مسائل", duration: "٦٠ د" },
        ],
      },
      {
        id: "m3",
        title: "الوحدة الثالثة: المغناطيسية",
        lessons: [
          { id: "l8", title: "المجال المغناطيسي", duration: "٢٦ د" },
          { id: "l9", title: "امتحان الوحدة", duration: "٤٥ د" },
        ],
      },
    ],
  },
  {
    slug: "physics-revision",
    title: "مراجعة ليلة الامتحان — فيزياء",
    summary: "٦ حصص مباشرة + بنك أسئلة، للي خلّص المنهج وعايز يثبّت.",
    description:
      "مراجعة مكثفة على أهم الأفكار والمسائل المتكررة، بحصص مباشرة مسجلة تقدر ترجع لها، وبنك أسئلة بيتفتح تدريجيًا.",
    level: "الثانوية العامة",
    priceEgp: 600,
    monthlyEgp: 200,
    lessonsCount: 12,
    hours: "١٠ ساعات",
    studentsCount: 430,
    rating: 4.8,
    outcomes: ["مراجعة كل وحدة في حصة", "بنك أسئلة بنمط الامتحان", "حل امتحانات سنين سابقة"],
    modules: [
      {
        id: "r1",
        title: "المراجعة الأولى: الكهربية",
        lessons: [
          { id: "rl1", title: "مراجعة الكهربية", duration: "٥٥ د", isFreePreview: true },
          { id: "rl2", title: "حل أسئلة الكهربية", duration: "٤٠ د" },
        ],
      },
    ],
  },
];

export function getCourse(slug: string): Course | undefined {
  return courses.find((course) => course.slug === slug);
}

export const paymentMethods = [
  { id: "instapay", name: "إنستاباي", note: "تحويل فوري من تطبيق بنكك" },
  { id: "vodafone_cash", name: "فودافون كاش", note: "تحويل من المحفظة" },
  { id: "bank_transfer", name: "تحويل بنكي", note: "تحويل على حساب المدرس" },
];
