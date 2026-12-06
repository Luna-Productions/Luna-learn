import type { Course, Lesson } from "./types";

export function totalMinutes(course: Course): number {
  return course.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0);
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return "0 min";
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function courseDuration(course: Course): string {
  return formatDuration(totalMinutes(course));
}

export function pageTitle(course?: Course, lesson?: Lesson): string {
  if (course && lesson) return `${lesson.title} — ${course.title} — Luna Learn`;
  if (course) return `${course.title} — Luna Learn`;
  return "Luna Learn — Courses for the Luna ecosystem";
}
