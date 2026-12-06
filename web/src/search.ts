import type { Course, Lesson } from "./types";

export type MatchField = "title" | "summary" | "course" | "body";

export interface SearchHit {
  course: Course;
  lesson: Lesson;
  field: MatchField;
  snippet: string;
}

const RANK: Record<MatchField, number> = { title: 0, summary: 1, course: 2, body: 3 };
const BEFORE = 60;
const AFTER = 110;

function plain(text: string): string {
  return text.replace(/[#*_`>]/g, "").replace(/\s+/g, " ").trim();
}

function excerpt(text: string, needle: string): string {
  const body = plain(text);
  const index = body.toLowerCase().indexOf(needle);

  if (index < 0) {
    const head = body.slice(0, BEFORE + AFTER);
    return body.length > head.length ? `${head.trim()}…` : head;
  }

  const start = Math.max(0, index - BEFORE);
  const end = Math.min(body.length, index + needle.length + AFTER);
  return `${start > 0 ? "…" : ""}${body.slice(start, end).trim()}${end < body.length ? "…" : ""}`;
}

/**
 * Searches lesson titles, summaries and bodies. A title match ranks above a
 * summary match, which ranks above a body match; the order is otherwise the
 * catalogue order, so results stay stable between keystrokes.
 */
export function searchCourses(courses: Course[], query: string, limit = 20): SearchHit[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return [];

  const hits: SearchHit[] = [];

  for (const course of courses) {
    const inCourse = course.title.toLowerCase().includes(needle);

    for (const lesson of course.lessons) {
      const inTitle = lesson.title.toLowerCase().includes(needle);
      const inSummary = lesson.summary.toLowerCase().includes(needle);
      const inBody = lesson.body.toLowerCase().includes(needle);
      if (!inTitle && !inSummary && !inBody && !inCourse) continue;

      const field: MatchField = inTitle
        ? "title"
        : inSummary
          ? "summary"
          : inBody
            ? "body"
            : "course";

      hits.push({
        course,
        lesson,
        field,
        snippet: inBody ? excerpt(lesson.body, needle) : lesson.summary,
      });
    }
  }

  return hits.sort((a, b) => RANK[a.field] - RANK[b.field]).slice(0, limit);
}
