// أنواع مشتركة بين السيرفر والمتصفح لمشغل الحصة.

export type PlayerLesson = {
  id: string;
  title: string;
  description: string | null;
  kind: string;
  durationSeconds: number | null;
  isFreePreview: boolean;
  videoProvider: string | null;
  videoAssetId: string | null;
  moduleTitle: string;
};

export type ChapterLesson = {
  id: string;
  title: string;
  kind: string;
  durationMinutes: number | null;
  locked: boolean;
  completed: boolean;
  isFreePreview: boolean;
};

export type ChapterModule = {
  id: string;
  title: string;
  lessons: ChapterLesson[];
};

export type PlayerNote = {
  id: string;
  body: string;
  atSeconds: number | null;
  createdAt: string;
};

export type PlayerQuestion = {
  id: string;
  body: string;
  atSeconds: number | null;
  createdAt: string;
  answer: string | null;
};

export type LessonPlayerData = {
  course: { slug: string; title: string; completed: number; total: number };
  lesson: PlayerLesson;
  modules: ChapterModule[];
  prev: { id: string; title: string } | null;
  next: { id: string; title: string } | null;
  notes: PlayerNote[];
  questions: PlayerQuestion[];
  initialPosition: number;
  initialCompleted: boolean;
  bunnyLibraryId: string | null;
};
