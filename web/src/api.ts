import type { Course } from "./types";

// Same-origin by default. Set VITE_API_BASE when the API is served from a
// different host, e.g. https://api.example.com/api/v1.
const BASE = (import.meta.env.VITE_API_BASE ?? "/api/v1").replace(/\/+$/, "");

export async function fetchCourses(signal?: AbortSignal): Promise<Course[]> {
  const response = await fetch(`${BASE}/courses`, { signal });
  if (!response.ok) {
    throw new Error(`The API answered ${response.status}.`);
  }
  return (await response.json()) as Course[];
}
