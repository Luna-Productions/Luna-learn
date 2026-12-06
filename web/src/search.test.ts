import { describe, expect, it } from "vitest";
import { searchCourses } from "./search";
import type { Course } from "./types";

const courses: Course[] = [
  {
    slug: "runtime",
    title: "Inside the runtime",
    summary: "The boundary.",
    level: "Advanced",
    lessons: [
      {
        id: "abi",
        title: "The C ABI",
        summary: "How other languages arrive.",
        minutes: 10,
        body: "The verifier runs before execution and rejects a module it cannot prove safe.",
      },
      {
        id: "opcodes",
        title: "Opcodes",
        summary: "Eight instructions.",
        minutes: 8,
        body: "A stack interpreter uses checked arithmetic and a step budget.",
      },
    ],
  },
  {
    slug: "script",
    title: "Luna Script",
    summary: "The language.",
    level: "Advanced",
    status: "Not ready",
    statusNote: "No compiler.",
    lessons: [
      {
        id: "plan",
        title: "The compiler plan",
        summary: "Pipeline and subsystems.",
        minutes: 12,
        body: "Sixteen subsystems with written boundaries, and a verifier that must accept the output.",
      },
    ],
  },
];

describe("searchCourses", () => {
  it("returns nothing for an empty query", () => {
    expect(searchCourses(courses, "")).toEqual([]);
    expect(searchCourses(courses, "   ")).toEqual([]);
  });

  it("matches lesson titles and ranks them first", () => {
    const hits = searchCourses(courses, "opcodes");

    expect(hits).toHaveLength(1);
    expect(hits[0].lesson.id).toBe("opcodes");
    expect(hits[0].field).toBe("title");
  });

  it("is case insensitive", () => {
    expect(searchCourses(courses, "VERIFIER")).toHaveLength(2);
  });

  it("matches the body and quotes the sentence around the match", () => {
    const hits = searchCourses(courses, "step budget");

    expect(hits).toHaveLength(1);
    expect(hits[0].field).toBe("body");
    expect(hits[0].snippet).toContain("step budget");
  });

  it("returns a lesson once when the term appears in several fields", () => {
    const hits = searchCourses(courses, "subsystems");

    expect(hits).toHaveLength(1);
    expect(hits[0].field).toBe("summary");
  });

  it("matches a course title across its lessons", () => {
    const hits = searchCourses(courses, "luna script");

    expect(hits).toHaveLength(1);
    expect(hits[0].field).toBe("course");
  });

  it("returns nothing when no lesson mentions the term", () => {
    expect(searchCourses(courses, "kubernetes")).toEqual([]);
  });

  it("honours the limit", () => {
    expect(searchCourses(courses, "the", 1)).toHaveLength(1);
  });
});
