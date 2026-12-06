import { describe, expect, it } from "vitest";
import { courseDuration, formatDuration, totalMinutes } from "./utils";
import type { Course } from "./types";

const course: Course = {
  slug: "example",
  title: "Example",
  summary: "",
  level: "Introductory",
  lessons: [
    { id: "a", title: "A", summary: "", minutes: 12, body: "" },
    { id: "b", title: "B", summary: "", minutes: 10, body: "" },
  ],
};

describe("formatDuration", () => {
  it("handles zero", () => {
    expect(formatDuration(0)).toBe("0 min");
  });

  it("keeps minutes under an hour", () => {
    expect(formatDuration(45)).toBe("45 min");
  });

  it("drops the minute part on whole hours", () => {
    expect(formatDuration(120)).toBe("2 h");
  });

  it("combines hours and minutes", () => {
    expect(formatDuration(95)).toBe("1 h 35 min");
  });
});

describe("course duration", () => {
  it("sums lesson minutes", () => {
    expect(totalMinutes(course)).toBe(22);
    expect(courseDuration(course)).toBe("22 min");
  });
});
