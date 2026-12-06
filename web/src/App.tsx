import { useEffect, useState } from "react";
import { fetchCourses } from "./api";
import { courseDuration } from "./utils";
import type { Course } from "./types";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; courses: Course[] };

export default function App() {
  const [state, setState] = useState<State>({ kind: "loading" });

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

  return (
    <div className="app">
      <header className="masthead">
        <div className="mark" aria-hidden="true" />
        <div>
          <h1>Luna Learn</h1>
          <p>Courses for the Luna ecosystem</p>
        </div>
      </header>

      {state.kind === "loading" ? <p className="note">Loading the catalogue…</p> : null}

      {state.kind === "error" ? (
        <div className="panel warn">
          <h2>The catalogue is not reachable</h2>
          <p>{state.message}</p>
          <p className="note">
            Start the API with <code>cd api/LunaLearn.Api &amp;&amp; dotnet run</code> and reload.
          </p>
        </div>
      ) : null}

      {state.kind === "ready" ? (
        <>
          <p className="note">
            {state.courses.length} courses · seeded catalogue, no persistence yet
          </p>
          <div className="grid">
            {state.courses.map((course) => (
              <article className="card" key={course.slug}>
                <div className="row">
                  <h2>{course.title}</h2>
                  <span className="badge">{course.level}</span>
                </div>
                <p>{course.summary}</p>
                <ul>
                  {course.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <strong>{lesson.title}</strong>
                      <span>{lesson.summary}</span>
                      <em>{lesson.minutes} min</em>
                    </li>
                  ))}
                </ul>
                <footer>
                  {course.lessons.length} lessons · {courseDuration(course)}
                </footer>
              </article>
            ))}
          </div>
        </>
      ) : null}

      <footer className="page-foot">
        <a href="https://github.com/Luna-Productions/Luna-learn" target="_blank" rel="noreferrer">
          Source ↗
        </a>
        <a href="https://github.com/Luna-Productions/luna-docs" target="_blank" rel="noreferrer">
          Documentation ↗
        </a>
      </footer>
    </div>
  );
}
