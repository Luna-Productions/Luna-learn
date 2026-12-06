import type { Course } from "./types";

const BASE = "/api/v1";

export async function fetchCourses(signal?: AbortSignal): Promise<Course[]> {
  const response = await fetch(`${BASE}/courses`, { signal });
  if (!response.ok) {
    throw new Error(`The API answered ${response.status}.`);
  }
  return (await response.json()) as Course[];
}
