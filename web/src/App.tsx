import { useEffect, useMemo, useState } from "react";
import { fetchCourses, isDemo } from "./api";
import { Markdown } from "./Markdown";
import { courseDuration, formatDuration, totalMinutes } from "./utils";
import type { Course } from "./types";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; courses: Course[] };

type Route = { course: string; lesson?: string } | null;

const PROGRESS_KEY = "luna-learn-progress";

function readProgress(): string[] {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

const logo = "/brand/luna-mark.svg";

function readRoute(): Route {
  const hash = window.location.hash;
  const lesson = hash.match(/^#\/([^/]+)\/([^/]+)\/?$/);
  if (lesson) {
    return { course: decodeURIComponent(lesson[1]), lesson: decodeURIComponent(lesson[2]) };
  }
  const course = hash.match(/^#\/([^/]+)\/?$/);
  return course ? { course: decodeURIComponent(course[1]) } : null;
}

function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const stored = localStorage.getItem("luna-learn-theme");
      if (stored === "light" || stored === "dark") return stored;
    } catch {
      /* storage unavailable */
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("luna-learn-theme", theme);
    } catch {
      /* storage unavailable */
    }
  }, [theme]);

  return [theme, setTheme] as const;
}

function TopBar({ theme, onToggle }: { theme: "light" | "dark"; onToggle: () => void }) {
  return (
    <header className="topbar">
      <a className="home" href="#/">
        <img src={logo} alt="" width={24} height={24} />
        Luna Learn
      </a>
      <nav className="topnav">
        <a href="#/">Catalogue</a>
        <a href="https://luna-productions.github.io/luna-docs/" target="_blank" rel="noreferrer">
          Documentation
        </a>
        <a href="https://github.com/Luna-Productions/Luna-learn" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </nav>
      <span className="spacer" />
      <button
        type="button"
        className="icon-btn"
        onClick={onToggle}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      >
        {theme === "dark" ? "Light" : "Dark"}
      </button>
    </header>
  );
}

export default function App() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [route, setRoute] = useState<Route>(readRoute);
  const [visited, setVisited] = useState<string[]>(readProgress);
  const [theme, setTheme] = useTheme();

  useEffect(() => {
    const controller = new AbortController();

    fetchCourses(controller.signal)
      .then((courses) => setState({ kind: "ready", courses }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error ? error.message : "The API could not be reached.";
        setState({ kind: "error", message });
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const courses = state.kind === "ready" ? state.courses : [];

  const course = route ? courses.find((item) => item.slug === route.course) : undefined;
  const lesson = course && route ? course.lessons.find((item) => item.id === route.lesson) : undefined;

  useEffect(() => {
    if (!course || !lesson) return;
    const key = `${course.slug}/${lesson.id}`;
    setVisited((current) => (current.includes(key) ? current : [...current, key]));
    window.scrollTo(0, 0);
  }, [course, lesson]);

  useEffect(() => {
    document.title = lesson && course
      ? `${lesson.title} — ${course.title} — Luna Learn`
      : course
        ? `${course.title} — Luna Learn`
        : "Luna Learn — Courses for the Luna ecosystem";
  }, [course, lesson]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(visited));
    } catch {
      /* storage unavailable */
    }
  }, [visited]);

  const totals = useMemo(() => {
    const lessons = courses.reduce((sum, item) => sum + item.lessons.length, 0);
    const minutes = courses.reduce((sum, item) => sum + totalMinutes(item), 0);
    return { lessons, minutes };
  }, [courses]);

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  return (
    <div className="app">
      <TopBar theme={theme} onToggle={toggleTheme} />

      {state.kind === "loading" ? (
        <main className="page">
          <p className="note">Loading the catalogue…</p>
        </main>
      ) : null}

      {state.kind === "error" ? (
        <main className="page">
          <div className="notice warn">
            <div>
              <strong>The catalogue is not reachable.</strong> {state.message} Start the API with{" "}
              <code>cd api/LunaLearn.Api &amp;&amp; dotnet run</code> and reload.
            </div>
          </div>
        </main>
      ) : null}

      {state.kind === "ready" && course && lesson ? (
        <div className="reader">
          <aside className="lesson-nav">
            <a className="back" href="#/">
              ← All courses
            </a>
            <h2>{course.title}</h2>
            <p className="progress">
              {course.lessons.filter((item) => visited.includes(`${course.slug}/${item.id}`)).length} of{" "}
              {course.lessons.length} read
            </p>
            <ul className="lesson-list">
              {course.lessons.map((item, index) => {
                const key = `${course.slug}/${item.id}`;
                return (
                  <li key={item.id}>
                    <a
                      href={`#/${course.slug}/${item.id}`}
                      className={item.id === lesson.id ? "current" : undefined}
                      aria-current={item.id === lesson.id ? "page" : undefined}
                    >
                      <span className="num">{String(index + 1).padStart(2, "0")}</span>
                      <span>{item.title}</span>
                      {visited.includes(key) ? <span className="done" aria-label="read">✓</span> : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </aside>

          <article className="article">
            <div className="article-inner">
              <p className="crumb">
                <a href="#/">Courses</a> / {course.title}
              </p>
              <h1>{lesson.title}</h1>
              <div className="lesson-meta">
                <span>
                  Lesson {course.lessons.findIndex((item) => item.id === lesson.id) + 1} of{" "}
                  {course.lessons.length}
                </span>
                <span>{lesson.minutes} min</span>
                <span>{course.level}</span>
              </div>

              <Markdown source={lesson.body} />

              <nav className="pager" aria-label="Lesson navigation">
                {(() => {
                  const index = course.lessons.findIndex((item) => item.id === lesson.id);
                  const previous = index > 0 ? course.lessons[index - 1] : null;
                  const next = index < course.lessons.length - 1 ? course.lessons[index + 1] : null;
                  return (
                    <>
                      {previous ? (
                        <a href={`#/${course.slug}/${previous.id}`}>
                          <span className="dir">Previous</span>
                          {previous.title}
                        </a>
                      ) : null}
                      {next ? (
                        <a href={`#/${course.slug}/${next.id}`} className="next">
                          <span className="dir">Next</span>
                          {next.title}
                        </a>
                      ) : null}
                    </>
                  );
                })()}
              </nav>
            </div>
          </article>
        </div>
      ) : null}

      {state.kind === "ready" && course && !lesson ? (
        <main className="page">
          <p className="crumb">
            <a href="#/">Courses</a> / {course.title}
          </p>
          <h1>{course.title}</h1>
          <p className="lede">{course.summary}</p>

          <div className="course-meta">
            <span className="badge">{course.level}</span>
            <span>{course.lessons.length} lessons</span>
            <span>{courseDuration(course)}</span>
            <span>
              {course.lessons.filter((item) => visited.includes(`${course.slug}/${item.id}`)).length} of{" "}
              {course.lessons.length} read
            </span>
          </div>

          {course.lessons[0] ? (
            <a
              className="btn"
              href={`#/${course.slug}/${
                course.lessons.find((item) => !visited.includes(`${course.slug}/${item.id}`))?.id ??
                course.lessons[0].id
              }`}
            >
              {course.lessons.some((item) => visited.includes(`${course.slug}/${item.id}`))
                ? "Continue"
                : "Start course"}
            </a>
          ) : null}

          <table className="lessons">
            <thead>
              <tr>
                <th>#</th>
                <th>Lesson</th>
                <th>Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {course.lessons.map((item, index) => {
                const read = visited.includes(`${course.slug}/${item.id}`);
                return (
                  <tr key={item.id}>
                    <td className="num">{String(index + 1).padStart(2, "0")}</td>
                    <td>
                      <a href={`#/${course.slug}/${item.id}`}>{item.title}</a>
                      <span className="summary">{item.summary}</span>
                    </td>
                    <td className="num">{item.minutes} min</td>
                    <td className="status">{read ? "Read" : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </main>
      ) : null}

      {state.kind === "ready" && !course ? (
        <main className="page">
          <p className="eyebrow">Luna Productions · Education</p>
          <h1>Learn the ecosystem by building against it.</h1>
          <p className="lede">
            Short courses written from the repositories themselves. Every claim in a lesson is
            something the code does today, and the exercises run against the same interfaces the
            projects ship.
          </p>

          <div className="stats">
            <div>
              <b>{courses.length}</b>
              <span>Courses</span>
            </div>
            <div>
              <b>{totals.lessons}</b>
              <span>Lessons</span>
            </div>
            <div>
              <b>{formatDuration(totals.minutes)}</b>
              <span>Reading time</span>
            </div>
          </div>

          {isDemo ? (
            <div className="notice">
              <div>
                <strong>Demo build.</strong> The catalogue is bundled with the site, so lessons read
                normally, but the .NET API is not running: there are no accounts, and reading progress
                stays in this browser.
              </div>
            </div>
          ) : null}

          <div className="section-head">
            <h2>Courses</h2>
            <span>{courses.length} available</span>
          </div>

          <div className="courses">
            {courses.map((item) => (
              <a
                className="course"
                key={item.slug}
                href={`#/${item.slug}`}
              >
                <div className="meta">
                  <span className="badge">{item.level}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <div className="foot">
                  <span>
                    {item.lessons.length} lessons · {courseDuration(item)}
                  </span>
                  <em>Open →</em>
                </div>
              </a>
            ))}
          </div>
        </main>
      ) : null}

      <footer className="foot">
        <span>© 2026 Luna Productions</span>
        <a href="https://github.com/Luna-Productions/Luna-learn" target="_blank" rel="noreferrer">
          Source
        </a>
        <a href="https://github.com/Luna-Productions/luna-docs" target="_blank" rel="noreferrer">
          Documentation
        </a>
        <a href="https://github.com/Luna-Productions" target="_blank" rel="noreferrer">
          Luna Productions
        </a>
      </footer>
    </div>
  );
}
