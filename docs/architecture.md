# Architecture

## Boundary

Luna Learn is two programs in one repository:

- `web/` — a static single-page application. It knows how to talk to one HTTP API
  and nothing else.
- `api/` — a stateless HTTP service. It owns the catalogue and, later, learner
  records.

The split exists so the teaching material can be published as a static site while
the API grows independently. It also means the front end can be replaced without
touching the data model.

## Decisions

### ASP.NET Core minimal API, not controllers

The surface is four endpoints. Controllers would add files without adding
clarity. If the API grows past roughly a dozen endpoints, revisit this.

### In-memory catalogue first

Persistence is the part of a learning platform most likely to be redesigned.
Shipping an in-memory catalogue keeps the first version honest: there is no
migration story to maintain while the shape of a course is still moving.

The planned next step is EF Core with SQLite for local development and PostgreSQL
for deployment. The catalogue interface is deliberately small so that swap stays
local to one class.

### Versioned routes

Every route lives under `/api/v1`. Breaking changes get `/api/v2`, not a silent
change to `/api/v1`.

### Lesson content as embedded JSON

Lessons live in `api/LunaLearn.Api/Content/courses.json`, embedded into the API
assembly at build time. One file, versioned with the code that serves it, so a
content edit and the tests that check it land in the same commit.

Markdown bodies are rendered client-side. That is only safe because the content
is authored in this repository and served by our own API; a second authoring
surface would need sanitisation or server-side rendering.

The cost of this choice is that editing a lesson requires a build and a deploy.
When the catalogue grows past a few dozen lessons, split it into one file per
lesson and load them from disk, keeping the API shape unchanged.

### No authentication yet

Progress tracking without identity is a lie. Identity is a prerequisite, not a
follow-up, so neither is in the first version.

## What comes next

1. Persist courses and lessons (EF Core + SQLite).
2. Add a learner identity and progress records.
3. Add exercise types with server-side checking.
4. Publish the front end as a static site.
