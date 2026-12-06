import { useEffect, useMemo, useState } from "react";
import { fetchCourses, fetchSearch, isDemo } from "./api";
import { Markdown } from "./Markdown";
import { applyConfig, readConfig, writeConfig } from "./config";
import type { Config, TextSize, Theme } from "./config";
import { searchCourses } from "./search";
import type { SearchHit } from "./search";
import { courseDuration, formatDuration, pageTitle, totalMinutes } from "./utils";
import type { Course } from "./types";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; courses: Course[] };

type Route =
  | { view: "catalogue" }
  | { view: "search" }
  | { view: "settings" }
  | { view: "course"; course: string; lesson?: string };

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
  if (/^#\/search\/?$/.test(hash)) return { view: "search" };
  if (/^#\/settings\/?$/.test(hash)) return { view: "settings" };

  const lesson = hash.match(/^#\/([^/]+)\/([^/]+)\/?$/);
  if (lesson) {
    return { view: "course", course: decodeURIComponent(lesson[1]), lesson: decodeURIComponent(lesson[2]) };
  }

  const course = hash.match(/^#\/([^/]+)\/?$/);
  return course ? { view: "course", course: decodeURIComponent(course[1]) } : { view: "catalogue" };
}

function TopBar({
  view,
  theme,
  onToggleTheme,
}: {
  view: Route["view"];
  theme: Theme;
  onToggleTheme: () => void;
}) {
  const tab = (href: string, label: string, key: Route["view"]) => (
    <a
      href={href}
      className={view === key ? "active" : undefined}
      aria-current={view === key ? "page" : undefined}
    >
      {label}
    </a>
  );

  return (
    <header className="topbar">
      <a className="home" href="#/">
        <img src={logo} alt="" width={24} height={24} />
        Luna Learn
      </a>
      <nav className="topnav">
        {tab("#/", "Catalogue", "catalogue")}
        {tab("#/search", "Search", "search")}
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
        onClick={onToggleTheme}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      >
        {theme === "dark" ? "Light" : "Dark"}
      </button>
      <a
        href="#/settings"
        className={`icon-btn${view === "settings" ? " active" : ""}`}
        aria-current={view === "settings" ? "page" : undefined}
      >
        Settings
      </a>
    </header>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={option.value === value ? "on" : undefined}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

type SearchResult = {
  courseSlug: string;
  courseTitle: string;
  lessonId: string;
  lessonTitle: string;
  field: string;
  snippet: string;
};

function toResult(hit: SearchHit): SearchResult {
  return {
    courseSlug: hit.course.slug,
    courseTitle: hit.course.title,
    lessonId: hit.lesson.id,
    lessonTitle: hit.lesson.title,
    field: hit.field,
    snippet: hit.snippet,
  };
}

function SearchPage({ courses }: { courses: Course[] }) {
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<SearchResult[] | null>(null);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const local = useMemo(() => searchCourses(courses, query).map(toResult), [courses, query]);
  const lessonCount = courses.reduce((sum, course) => sum + course.lessons.length, 0);

  // With an API configured, the service does the filtering; the bundled
  // catalogue stays as the fallback so search never goes blank.
  useEffect(() => {
    if (isDemo) return;

    const term = query.trim();
    if (term === "") {
      setRemote(null);
      setRemoteError(null);
      return;
    }

    const controller = new AbortController();
    setRemote(null);

    const timer = window.setTimeout(() => {
      fetchSearch(term, controller.signal)
        .then((hits) => {
          setRemote(hits);
          setRemoteError(null);
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setRemoteError(
            error instanceof TypeError
              ? "No answer from the API."
              : error instanceof Error
                ? error.message
                : "The search service could not be reached.",
          );
        });
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const results = remote ?? local;

  return (
    <main className="page narrow">
      <p className="eyebrow">Search</p>
      <h1>Find a topic</h1>
      <p className="lede">
        Every lesson title, summary and body, across {courses.length} courses and {lessonCount} lessons.
      </p>

      <div className="search">
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="verifier, opcodes, capability report…"
          aria-label="Search lessons"
          autoFocus
        />
        {query === "" ? null : (
          <button type="button" className="clear" onClick={() => setQuery("")}>
            Clear
          </button>
        )}
      </div>

      {remoteError ? (
        <div className="notice warn">
          <div>
            <strong>The search service is unreachable.</strong> {remoteError} These results come from
            the bundled catalogue instead.
          </div>
        </div>
      ) : null}

      {query.trim() === "" ? (
        <p className="note">
          Type a word. Each result names the course and lesson, and shows the sentence around the match.
        </p>
      ) : results.length === 0 ? (
        <div className="notice warn">
          <div>
            <strong>No lesson mentions “{query.trim()}”.</strong> Try a shorter word, or browse the
            catalogue.
          </div>
        </div>
      ) : (
        <>
          <div className="section-head">
            <h2>
              {results.length} {results.length === 1 ? "result" : "results"}
            </h2>
            <span>for “{query.trim()}”</span>
          </div>
          <ul className="results">
            {results.map((result) => (
              <li key={`${result.courseSlug}/${result.lessonId}`}>
                <a href={`#/${result.courseSlug}/${result.lessonId}`}>
                  <span className="result-course">{result.courseTitle}</span>
                  <strong>{result.lessonTitle}</strong>
                  <span className="result-snippet">{result.snippet}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

function SettingsPage({
  config,
  onChange,
  onClearProgress,
  readCount,
  lessonCount,
}: {
  config: Config;
  onChange: (patch: Partial<Config>) => void;
  onClearProgress: () => void;
  readCount: number;
  lessonCount: number;
}) {
  return (
    <main className="page narrow">
      <p className="eyebrow">Configuration</p>
      <h1>How the site behaves</h1>
      <p className="lede">
        These settings are stored in this browser. There is no account and nothing is sent anywhere.
      </p>

      <section className="settings">
        <div className="setting">
          <div className="setting-copy">
            <h2>Appearance</h2>
            <p>Follow the operating system, or pin one theme.</p>
          </div>
          <Segmented<Theme>
            label="Appearance"
            value={config.theme}
            onChange={(theme) => onChange({ theme })}
            options={[
              { value: "system", label: "System" },
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
        </div>

        <div className="setting">
          <div className="setting-copy">
            <h2>Text size</h2>
            <p>Scales lesson text, not the whole interface.</p>
          </div>
          <Segmented<TextSize>
            label="Text size"
            value={config.textSize}
            onChange={(textSize) => onChange({ textSize })}
            options={[
              { value: "normal", label: "Normal" },
              { value: "large", label: "Large" },
            ]}
          />
        </div>

        <div className="setting">
          <div className="setting-copy">
            <h2>Reduce motion</h2>
            <p>Removes the small transitions on hover and focus.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.reduceMotion}
            aria-label="Reduce motion"
            className={`switch${config.reduceMotion ? " on" : ""}`}
            onClick={() => onChange({ reduceMotion: !config.reduceMotion })}
          >
            <span />
          </button>
        </div>

        <div className="setting">
          <div className="setting-copy">
            <h2>Reading progress</h2>
            <p>
              {readCount} of {lessonCount} lessons marked read in this browser.
            </p>
          </div>
          <button
            type="button"
            className="btn secondary"
            onClick={onClearProgress}
            disabled={readCount === 0}
          >
            Clear progress
          </button>
        </div>
      </section>
    </main>
  );
}

function StatusNotice({ course }: { course: Course }) {
  if (!course.status) return null;
  return (
    <div className="notice warn" role="status">
      <div>
        <strong>{course.status}.</strong> {course.statusNote}
      </div>
    </div>
  );
}

export default function App() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [route, setRoute] = useState<Route>(readRoute);
  const [visited, setVisited] = useState<string[]>(readProgress);
  const [config, setConfig] = useState<Config>(readConfig);

  useEffect(() => {
    const controller = new AbortController();

    fetchCourses(controller.signal)
      .then((courses) => setState({ kind: "ready", courses }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "The API could not be reached.";
        setState({ kind: "error", message });
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    applyConfig(config);
    writeConfig(config);
  }, [config]);

  useEffect(() => {
    if (config.theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyConfig(config);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [config]);

  const courses = state.kind === "ready" ? state.courses : [];
  const lessonCount = courses.reduce((sum, course) => sum + course.lessons.length, 0);
  const readCount = courses.reduce(
    (sum, course) =>
      sum + course.lessons.filter((item) => visited.includes(`${course.slug}/${item.id}`)).length,
    0,
  );

  const course =
    route.view === "course" ? courses.find((item) => item.slug === route.course) : undefined;
  const lesson =
    course && route.view === "course" && route.lesson
      ? course.lessons.find((item) => item.id === route.lesson)
      : undefined;

  useEffect(() => {
    if (!course || !lesson) return;
    const key = `${course.slug}/${lesson.id}`;
    setVisited((current) => (current.includes(key) ? current : [...current, key]));
    window.scrollTo(0, 0);
  }, [course, lesson]);

  useEffect(() => {
    document.title =
      route.view === "search"
        ? "Search — Luna Learn"
        : route.view === "settings"
          ? "Settings — Luna Learn"
          : pageTitle(course, lesson);
  }, [route.view, course, lesson]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(visited));
    } catch {
      /* storage unavailable */
    }
  }, [visited]);

  const totals = useMemo(() => {
    const minutes = courses.reduce((sum, item) => sum + totalMinutes(item), 0);
    return { lessons: lessonCount, minutes };
  }, [courses, lessonCount]);

  const updateConfig = (patch: Partial<Config>) =>
    setConfig((current) => ({ ...current, ...patch }));

  const clearProgress = () => {
    setVisited([]);
    try {
      localStorage.removeItem(PROGRESS_KEY);
    } catch {
      /* storage unavailable */
    }
  };

  return (
    <div className="app">
      <TopBar
        view={route.view}
        theme={config.theme}
        onToggleTheme={() => updateConfig({ theme: config.theme === "dark" ? "light" : "dark" })}
      />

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

      {state.kind === "ready" && route.view === "search" ? <SearchPage courses={courses} /> : null}

      {state.kind === "ready" && route.view === "settings" ? (
        <SettingsPage
          config={config}
          onChange={updateConfig}
          onClearProgress={clearProgress}
          readCount={readCount}
          lessonCount={lessonCount}
        />
      ) : null}

      {state.kind === "ready" && route.view === "course" && course && lesson ? (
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
                      {visited.includes(key) ? (
                        <span className="done" aria-label="read">
                          ✓
                        </span>
                      ) : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </aside>

          <article className="article">
            <div className="article-inner">
              <p className="crumb">
                <a href="#/">Courses</a> / <a href={`#/${course.slug}`}>{course.title}</a>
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

              <StatusNotice course={course} />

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

      {state.kind === "ready" && route.view === "course" && course && !lesson ? (
        <main className="page">
          <p className="crumb">
            <a href="#/">Courses</a> / {course.title}
          </p>
          <h1>{course.title}</h1>
          <p className="lede">{course.summary}</p>

          <div className="course-meta">
            <span className="badge">{course.level}</span>
            {course.status ? <span className="badge status">{course.status}</span> : null}
            <span>{course.lessons.length} lessons</span>
            <span>{courseDuration(course)}</span>
            <span>
              {course.lessons.filter((item) => visited.includes(`${course.slug}/${item.id}`)).length} of{" "}
              {course.lessons.length} read
            </span>
          </div>

          <StatusNotice course={course} />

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

      {state.kind === "ready" && route.view === "course" && !course ? (
        <main className="page">
          <p className="eyebrow">Not found</p>
          <h1>That course is not in the catalogue</h1>
          <p className="lede">
            The address <code>#/{route.view === "course" ? route.course : ""}</code> does not match a
            course. It may have been renamed.
          </p>
          <p>
            <a className="btn" href="#/">
              Back to the catalogue
            </a>
          </p>
        </main>
      ) : null}

      {state.kind === "ready" && route.view === "catalogue" ? (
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
            <div>
              <b>{readCount}</b>
              <span>Read</span>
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
              <a className="course" key={item.slug} href={`#/${item.slug}`}>
                <div className="meta">
                  <span className="badge">{item.level}</span>
                  {item.status ? <span className="badge status">{item.status}</span> : null}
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
        <a href="#/search">Search</a>
        <a href="#/settings">Settings</a>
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
