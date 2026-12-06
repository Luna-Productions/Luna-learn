import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, parseConfig, resolveTheme } from "./config";

describe("parseConfig", () => {
  it("falls back to the defaults when nothing is stored", () => {
    expect(parseConfig(undefined)).toEqual(DEFAULT_CONFIG);
    expect(parseConfig(null)).toEqual(DEFAULT_CONFIG);
    expect(parseConfig("nonsense")).toEqual(DEFAULT_CONFIG);
  });

  it("keeps valid fields and replaces the rest", () => {
    expect(parseConfig({ theme: "dark", textSize: "huge", reduceMotion: "yes" })).toEqual({
      theme: "dark",
      textSize: "normal",
      reduceMotion: false,
    });
  });

  it("reads a complete configuration", () => {
    expect(parseConfig({ theme: "light", textSize: "large", reduceMotion: true })).toEqual({
      theme: "light",
      textSize: "large",
      reduceMotion: true,
    });
  });
});

describe("resolveTheme", () => {
  it("follows the system when asked to", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("pins an explicit choice", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});
