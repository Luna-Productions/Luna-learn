# PHP data service

The catalogue as PHP sees it: load `courses.json`, organise it, filter it, answer
over HTTP. PHP does no rendering here. The interface is React and TypeScript in
`web/`; this service only decides which data comes back.

## Run it

```bash
php -S localhost:8080 -t api-php/public api-php/public/index.php
```

Then point the web app at it:

```bash
cd web
VITE_DEMO_MODE=0 VITE_API_BASE=http://localhost:8080/api/v1 npm run build
```

Under Apache or nginx, set the document root to `api-php/public` and route every
request to `index.php`. No rewrite rules are needed beyond that.

Requirements: PHP 8.2 or newer with `mbstring`. There are no Composer
dependencies.

## Endpoints

| Method | Path | Returns |
| --- | --- | --- |
| GET | `/api/v1/health` | `{"status":"ok","courses":4}` |
| GET | `/api/v1/courses` | the catalogue, as a bare array |
| GET | `/api/v1/courses?level=Advanced&status=Not%20ready&q=compiler` | the same array, filtered |
| GET | `/api/v1/courses/{slug}` | one course, or 404 |
| GET | `/api/v1/courses/{slug}/lessons/{id}` | one lesson, or 404 |
| GET | `/api/v1/search?q=opcodes&limit=20` | ranked lesson hits with snippets |
| GET | `/api/v1/catalogue` | counts by level and status, for a filter interface |

`/courses` returns a bare array, not an envelope, because that is what the .NET
API returns and the React client accepts either backend unchanged.

Search ranks a lesson title above its summary, above its course title, above its
body. The same order is implemented in `web/src/search.ts`, so a result does not
move when the client switches between local and server-side filtering.

## Content

The service reads `api/LunaLearn.Api/Content/courses.json` — the same file the
.NET API embeds, so there is one copy of the lessons. Override the path with
`LUNA_COURSES_PATH` when the file lives elsewhere.

## Tests

```bash
php api-php/tests/run.php
```

Sixteen assertions over loading, lookup, filtering, ranking, snippets, multibyte
text and the facet counts. They run in CI, in a job separate from the .NET and
React ones.

## Deployment

This needs a host that runs PHP: shared hosting, a VPS, a container. Cloudflare
Pages serves static files and runs JavaScript in its Functions runtime, so it
cannot execute this code, and the `pages.dev` deployment does not use it. The
static build bundles the catalogue instead and filters in the browser.

What a PHP host buys you is one place to filter: the browser downloads only the
lessons it shows, and the catalogue can grow without the bundle growing with it.
