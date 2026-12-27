// Copies the public files into _site/. Only what is listed here is ever deployed.
// BASE_PATH is "" for a user site or custom domain, "/<repository-name>" for a project site.
import { cpSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const PUBLIC = ["index.html", "404.html", "styles.css", "script.js", "favicon.svg", "assets"];
const OUT = "_site";

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const path of PUBLIC) cpSync(path, join(OUT, path), { recursive: true });

const base = `${(process.env.BASE_PATH ?? "").replace(/\/+$/, "")}/`;
const page = join(OUT, "404.html");
const html = readFileSync(page, "utf8");
const tag = /(<meta name="site-root" content=")[^"]*(")/;
if (!tag.test(html)) throw new Error("404.html has no site-root meta tag");
writeFileSync(page, html.replace(tag, (_, open, close) => open + base + close));

console.log(`Built ${OUT}/ with site root "${base}"`);
