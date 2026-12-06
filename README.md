# Luna Learn

[![CI](https://github.com/Luna-Productions/Luna-learn/actions/workflows/ci.yml/badge.svg)](https://github.com/Luna-Productions/Luna-learn/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](web/package.json)
[![.NET](https://img.shields.io/badge/.NET-8.0-512BD4.svg)](api/)

The learning platform for the **Luna Ecosystem**. Courses, lessons and progress,
built as a React front end against a .NET API.

**Live:** [luna-learn.pages.dev](https://luna-learn.pages.dev)

Part of [Luna Productions](https://github.com/Luna-Productions) ·
Documented at [luna-docs](https://github.com/Luna-Productions/luna-docs)

## Status

**Early.** This repository contains a working React application, a working
ASP.NET Core API, and CI that builds and tests both. Four courses with thirteen
written lessons ship in `api/LunaLearn.Api/Content/courses.json`, including a
course on Luna Script that states plainly that the language is not ready.

What exists:

- a React 18 + TypeScript front end that lists courses, expands a lesson and
  renders its markdown, and degrades gracefully when the API is not running;
- an ASP.NET Core 8 minimal API with a versioned route (`/api/v1`), a health
  endpoint, a course catalogue and lesson lookup;
- thirteen lessons about the Luna ecosystem, written from the organisation's own
  documentation and served as markdown;
- full-text search over every lesson, and a configuration panel for theme, text
  size, motion and reading progress;
- xUnit tests for the catalogue and Vitest tests for the front-end helpers;
- a CI workflow that builds and tests both halves.

What does not exist yet:

- authentication, or any notion of a learner;
- persistence — the catalogue is embedded in the API assembly at build time;
- server-side progress tracking, grading and interactive exercises (reading
  progress is kept in the browser);
- a server-side search index (the catalogue is small enough to search in the
  browser).

Nothing here claims to be a finished product. The scope is deliberately narrow so
that the first version can be read in one sitting.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Front end | React 18 + TypeScript | The ecosystem documents itself in React; contributors already know it. |
| Build | Vite 6 | Fast dev server, static output, no server needed to host the UI. |
| API | ASP.NET Core 8 minimal API | Small surface, first-class C#, no framework ceremony. |
| Data service | PHP 8.2+ (`api-php/`) | Organises and filters the catalogue; no rendering, no templates. |
| Data | JSON catalogue embedded in the API assembly | One source of truth, versioned with the code, no database in the first version. EF Core + SQLite is the planned next step. |
| Tests | Vitest, xUnit | Each half tests itself with the tool its developers already run. |
| CI | GitHub Actions | Build and test both halves on every push. |

## Layout

```
api/
  LunaLearn.Api/            minimal API: Program.cs, CourseCatalog, models
  LunaLearn.Api/Content/    courses.json — the lessons, as markdown
  LunaLearn.Api.Tests/      xUnit tests for the catalogue
api-php/
  public/index.php          front controller: routing, JSON, CORS
  src/Catalog.php           load, filter, rank, count
  tests/run.php             assertions over the same catalogue
web/
  src/                      React application
  src/api.ts                typed client for /api/v1
docs/
  architecture.md           boundaries, decisions, and what comes next
```

## Running it locally

Requirements: .NET 8 SDK and Node.js 20 or newer.

```bash
# API — http://localhost:5000
cd api/LunaLearn.Api
dotnet run

# Web — http://localhost:5173
cd web
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:5000`, so the front end
needs no configuration. If the API is not running, the UI says so instead of
failing silently.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Liveness and version. |
| `GET` | `/api/v1/courses` | All courses with their lessons. |
| `GET` | `/api/v1/courses/{slug}` | One course, or `404`. |
| `GET` | `/api/v1/courses/{slug}/lessons/{lessonId}` | One lesson including its markdown body, or `404`. |

## Tests

```bash
cd api && dotnet test
cd web && npm test
php api-php/tests/run.php
```

All three run in CI on every push, as separate jobs.

## Deploying to Cloudflare Pages

The site is a static bundle, so it deploys to Cloudflare Pages' free plan without a server. The .NET
API is not part of that deployment: the build bundles a copy of the catalogue, and the site labels
itself as a demo build so nobody mistakes it for a full platform.

First run, with your own Cloudflare account:

```bash
cd web
npx wrangler login                                   # browser OAuth (or CLOUDFLARE_API_TOKEN)
npx wrangler pages project create luna-learn \
  --production-branch main                           # once, creates the project
npm run deploy                                       # builds with VITE_DEMO_MODE=1, then uploads
```

Later deploys are just `npm run deploy`. A custom domain is added in the Pages project settings or
through the Cloudflare API — the installed Wrangler version has no `pages domain` command.

The project name is `luna-learn` (`web/wrangler.jsonc`), so the site appears at
`https://luna-learn.pages.dev`. Free-plan limits: 500 builds per month, one concurrent build,
unlimited requests and bandwidth for static assets.

**Custom domain:** `learn.lunalp.com` is not available (see the domain report); until a domain is
secured, the `pages.dev` hostname is the public address. Adding a domain later is a Pages project
setting, not a code change.

**Continuous deployment:** the Pages project is connected to this repository, so every push to
`main` builds and deploys by itself; a change is live about thirty seconds after the push. The
build command is `npm ci && npm run build` with `VITE_DEMO_MODE=1` and the output directory `web/dist`.
`npm run deploy` is the manual path for a machine that has Wrangler credentials.

There is deliberately no deploy workflow in `.github/workflows`: a second path to the same project
would race with the Git integration and can only fail without Cloudflare secrets.

### Demo mode

`VITE_DEMO_MODE=1` makes the SPA read `public/content/courses.json` instead of calling the API. The
file is generated by `web/scripts/sync-content.mjs` from the API's own content, so there is one source
of truth. Without demo mode the app calls `VITE_API_BASE` (default `/api/v1`) as before.

## Two backends, one contract

The catalogue can be served by either backend, and the client does not change:

- `api/LunaLearn.Api` — ASP.NET Core 8. The default for local development.
- `api-php/` — PHP 8.2+. The data service: it loads the same `courses.json` and
  does the organising and filtering — by level, by status, by free text, and a
  ranked search with snippets.

PHP is used only for data. Nothing in `web/` is generated or rendered by PHP; the
interface is React and TypeScript, and the two meet at JSON over `/api/v1`.

```bash
php -S localhost:8080 -t api-php/public api-php/public/index.php   # data service
cd web && VITE_DEMO_MODE=0 VITE_API_BASE=http://localhost:8080/api/v1 npm run build
```

`/api/v1/courses` returns a bare array from both backends, so `VITE_API_BASE` is
the only thing that has to change.

The deployed `pages.dev` build uses neither backend: Cloudflare Pages serves static
files and runs JavaScript in Functions, so it cannot execute PHP or .NET. With
`VITE_DEMO_MODE=1` the catalogue is bundled and filtered in the browser. Point
`VITE_API_BASE` at a PHP or .NET host and the search page asks
`/api/v1/search` instead, falling back to the bundled catalogue if that host does
not answer.

## Search and configuration

- `web/src/search.ts` ranks lesson title matches above summary matches above body
  matches, and returns a snippet around the match. It is a pure function with its
  own tests, and it mirrors the ranking in `api-php/src/Catalog.php`.
- `web/src/config.ts` holds the configuration (theme, text size, reduce motion)
  and applies it as `data-*` attributes on `<html>`; the values persist in
  `localStorage`.

## Contributing

Open an issue before a large pull request. Keep changes small enough to review in
one sitting, and update `docs/architecture.md` when a decision changes.

## Licence

[MIT](LICENSE) © 2026 Luna Productions.
