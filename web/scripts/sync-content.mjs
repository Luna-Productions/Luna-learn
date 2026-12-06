// The API owns the course content. The static build needs a copy so the site
// can run without the .NET API (demo deployments).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, "../../api/LunaLearn.Api/Content/courses.json");
const target = resolve(here, "../public/content/courses.json");

mkdirSync(dirname(target), { recursive: true });
copyFileSync(source, target);
console.log(`content synced: ${target}`);
