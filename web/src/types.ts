export interface Lesson {
  id: string;
  title: string;
  summary: string;
  minutes: number;
}

export interface Course {
  slug: string;
  title: string;
  summary: string;
  level: string;
  lessons: Lesson[];
}
