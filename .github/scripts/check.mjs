// Checks the built site in _site/. Run build.mjs first. No dependencies.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";

const OUT = "_site";
const LANES = new Set(["ui", "api", "ai", "infra"]);
const errors = [];
const fail = (file, message) => errors.push(`${file}: ${message}`);

// Exact names from the directory listing, so a wrong-case path fails on Windows too.
const files = new Set(
  readdirSync(OUT, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => posix.relative(OUT, `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/"))),
);
const read = (file) => readFileSync(`${OUT}/${file}`, "utf8");
const values = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);

function checkLocal(file, url) {
  if (/^(https?:|mailto:|data:)/i.test(url)) return;
  if (/^[a-z][a-z\d+.-]*:/i.test(url)) return fail(file, `unexpected link type "${url}"`);
  if (url.startsWith("/")) return fail(file, `"${url}" must be relative to work under a github.io subpath`);
  const path = posix.normalize(decodeURIComponent(url.split(/[?#]/)[0]));
  if (path !== "." && !files.has(path)) fail(file, `"${url}" does not exist`);
}

for (const file of [...files].filter((name) => name.endsWith(".html"))) {
  const html = read(file).replace(/<!--[\s\S]*?-->/g, "");
  const markup = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, "$1</script>");

  const ids = values(markup, /\sid="([^"]*)"/g);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) fail(file, `duplicate id "${id}"`);

  for (const url of values(markup, /\s(?:href|src)="([^"]*)"/g)) {
    if (!url) fail(file, "empty href or src");
    else if (!url.startsWith("#")) checkLocal(file, url);
    else if (url !== "#top" && !ids.includes(url.slice(1))) fail(file, `"${url}" has no matching id`);
  }

  for (const lane of values(markup, /\sdata-lanes="([^"]*)"/g).flatMap((list) => list.split(/\s+/)))
    if (lane && !LANES.has(lane)) fail(file, `unknown lane "${lane}"`);

  for (const img of markup.match(/<img\b[^>]*>/gi) ?? [])
    if (!/\salt="/.test(img)) fail(file, `image without alt text: ${img.replace(/\s+/g, " ")}`);

  if (!/<title>\s*\S/.test(markup)) fail(file, "missing <title>");
  if (!/<html[^>]*\slang="/.test(markup)) fail(file, "missing lang on <html>");
}

for (const file of [...files].filter((name) => name.endsWith(".css")))
  for (const url of values(read(file), /url\(\s*["']?([^"')]+)["']?\s*\)/g)) checkLocal(file, url);

for (const file of [...files].filter((name) => name.endsWith(".js"))) {
  try {
    execFileSync(process.execPath, ["--check", `${OUT}/${file}`], { stdio: "pipe" });
  } catch (error) {
    fail(file, `syntax error\n${error.stderr}`);
  }
}

// Privacy: no phone number on the site, no résumé source in the repository.
for (const file of [...files].filter((name) => /\.(html|css|js)$/.test(name)))
  if (/tel:|(?<![\d.-])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d-])/.test(read(file)))
    fail(file, "looks like it contains a phone number");
for (const file of execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n"))
  if (/(^|\/)(resume[^/]*\.tex|job-desciption-[^/]*|summary-[^/]*\.txt)$/i.test(file))
    fail(file, "private file is tracked by git; remove it from the repository and its history");

if (errors.length) {
  console.error(`${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`All checks passed (${files.size} files).`);
