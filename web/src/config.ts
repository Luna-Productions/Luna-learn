export type Theme = "light" | "dark" | "system";
export type TextSize = "normal" | "large";

export interface Config {
  theme: Theme;
  textSize: TextSize;
  reduceMotion: boolean;
}

export const DEFAULT_CONFIG: Config = {
  theme: "system",
  textSize: "normal",
  reduceMotion: false,
};

const KEY = "luna-learn-config";

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

function isTextSize(value: unknown): value is TextSize {
  return value === "normal" || value === "large";
}

/** Unknown or partial stored values fall back to the defaults, one field at a time. */
export function parseConfig(raw: unknown): Config {
  if (typeof raw !== "object" || raw === null) return DEFAULT_CONFIG;
  const record = raw as Record<string, unknown>;

  return {
    theme: isTheme(record.theme) ? record.theme : DEFAULT_CONFIG.theme,
    textSize: isTextSize(record.textSize) ? record.textSize : DEFAULT_CONFIG.textSize,
    reduceMotion:
      typeof record.reduceMotion === "boolean" ? record.reduceMotion : DEFAULT_CONFIG.reduceMotion,
  };
}

export function readConfig(): Config {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseConfig(JSON.parse(raw)) : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function writeConfig(config: Config): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(config));
  } catch {
    /* storage unavailable */
  }
}

export function resolveTheme(theme: Theme, prefersDark: boolean): "light" | "dark" {
  if (theme === "system") return prefersDark ? "dark" : "light";
  return theme;
}

export function prefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyConfig(config: Config): void {
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(config.theme, prefersDark());
  root.dataset.textSize = config.textSize;
  root.dataset.motion = config.reduceMotion ? "reduced" : "full";
}
