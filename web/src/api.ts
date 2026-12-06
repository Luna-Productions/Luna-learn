import type { Course } from "./types";

// Same-origin by default. Set VITE_API_BASE when the API is served from a
// different host, e.g. https://api.example.com/api/v1.
const BASE = (import.meta.env.VITE_API_BASE ?? "/api/v1").replace(/\/+$/, "");

// Demo builds bundle a copy of the catalogue (scripts/sync-content.mjs) so a
// static-only deployment still shows the courses.
export const isDemo = import.meta.env.VITE_DEMO_MODE === "1";

export async function fetchCourses(signal?: AbortSignal): Promise<Course[]> {
  const url = isDemo ? "/content/courses.json" : `${BASE}/courses`;
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(
      isDemo
        ? "The bundled catalogue could not be loaded."
        : `The API answered ${response.status}.`,
    );
  }

  return (await response.json()) as Course[];
}

export interface RemoteHit {
  courseSlug: string;
  courseTitle: string;
  lessonId: string;
  lessonTitle: string;
  minutes: number;
  field: string;
  snippet: string;
}

/**
 * Server-side search, used when the app is pointed at an API instead of the
 * bundled catalogue. The PHP service (api-php/) and the .NET API answer the
 * same shape.
 */
export async function fetchSearch(query: string, signal?: AbortSignal): Promise<RemoteHit[]> {
  const response = await fetch(`${BASE}/search?q=${encodeURIComponent(query)}`, { signal });

  if (!response.ok) {
    throw new Error(`The API answered ${response.status}.`);
  }

  const payload = (await response.json()) as { hits: RemoteHit[] };
  return payload.hits;
}
