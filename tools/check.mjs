// A content check that runs before every deploy (and locally: `node tools/check.mjs`).
// It catches the mistakes that are easy to make when adding a project or editing text:
// a missing French string, a link to a page that doesn't exist, a project with a field left out.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = (p) => join(root, p);
const { strings } = await import(at("js/i18n.js"));
const { projects } = await import(at("projects/index.js"));
const { stories, road } = await import(at("stories/index.js"));
const { FILTERS } = await import(at("js/spiral.js"));
const about = await import(at("js/about-data.js"));

const errors = [], warnings = [];
const err = (m) => errors.push(m), warn = (m) => warnings.push(m);
const keys = (o) => Object.keys(o || {}).sort().join(",");

// Every source file the site serves.
const walk = (dir) => readdirSync(at(dir)).flatMap((f) => {
  const p = join(dir, f);
  return statSync(at(p)).isDirectory() ? walk(p) : [p];
});
const sources = ["js", "projects", "stories"].flatMap(walk).filter((f) => f.endsWith(".js"));
const text = Object.fromEntries(sources.map((f) => [f, readFileSync(at(f), "utf8")]));
const html = readFileSync(at("index.html"), "utf8");

// 1. Shared strings: English and French carry the same keys, and every key the code asks for exists.
for (const k of Object.keys(strings.en)) if (!(k in strings.fr)) err(`i18n: "${k}" has no French`);
for (const k of Object.keys(strings.fr)) if (!(k in strings.en)) err(`i18n: "${k}" has no English`);
for (const [f, src] of [...Object.entries(text), ["index.html", html]]) {
  for (const m of src.matchAll(/\bt\("([a-z0-9.\-_]+)"\)|data-i18n="([a-z0-9.\-_]+)"/g)) {
    const k = m[1] || m[2];
    if (!(k in strings.en)) err(`${f}: asks for the string "${k}", which doesn't exist`);
  }
}

// 2. Projects: every field the spiral, the map and the pages rely on.
const tags = new Set(FILTERS.filter((f) => f !== "all"));
const seen = new Set();
for (const p of projects) {
  const id = `projects/${p.slug}`;
  if (seen.has(p.slug)) err(`${id}: the slug is used twice`);
  seen.add(p.slug);
  if (!/^[a-z0-9-]+$/.test(p.slug || "")) err(`${id}: the slug must be lowercase letters, digits and dashes`);
  if (typeof p.order !== "number") err(`${id}: order must be a number`);
  if (!p.kind || !p.kind.en || !p.kind.fr) err(`${id}: kind needs en and fr`);
  if (!Array.isArray(p.tags) || !p.tags.length) err(`${id}: needs at least one tag`);
  for (const t of p.tags || []) if (!tags.has(t)) err(`${id}: unknown tag "${t}" (the filters are ${[...tags].join(", ")})`);
  if (!p.map || !(p.map.x >= 0 && p.map.x <= 1200 && p.map.y >= 0 && p.map.y <= 690)) err(`${id}: map position must sit inside 1200×690`);
  if (p.map && p.map.noteSide && !["right", "left", "above"].includes(p.map.noteSide)) err(`${id}: noteSide is right, left or above`);
  if (typeof p.landmark !== "function" || typeof p.landmark() !== "string") err(`${id}: landmark must return an SVG string`);
  if (!p.text || !p.text.en || !p.text.fr) { err(`${id}: text needs en and fr`); continue; }
  if (keys(p.text.en) !== keys(p.text.fr)) err(`${id}: text.en and text.fr don't have the same fields`);
  for (const k of ["title", "place", "note", "lede"]) if (!p.text.en[k]) err(`${id}: text.en.${k} is missing`);
  if (!p.text.en.tagline && !p.text.en.label) err(`${id}: needs a tagline or a label`);
}

// 3. About stories.
for (const s of stories) {
  const id = `stories/${s.slug}`;
  if (seen.has(s.slug) && !projects.some((p) => p.slug === s.slug)) err(`${id}: the slug is used twice`);
  if (!s.text || !s.text.en || !s.text.fr) { err(`${id}: text needs en and fr`); continue; }
  if (keys(s.text.en) !== keys(s.text.fr)) err(`${id}: text.en and text.fr don't have the same fields`);
  if (s.text.en.tallies.length !== s.text.fr.tallies.length) err(`${id}: en and fr don't have the same number of tallies`);
  for (const t of s.tags || []) if (!tags.has(t)) err(`${id}: unknown tag "${t}"`);
}

// 4. Every internal link points at a page that exists.
const routes = new Set(["#/", "#/about", "#/map", "#/code", ...projects.map((p) => `#/p/${p.slug}`), ...stories.map((s) => `#/story/${s.slug}`)]);
for (const [f, src] of [...Object.entries(text), ["index.html", html]]) {
  for (const m of src.matchAll(/["'`](#\/(?:p|story)\/[a-z0-9-]+|#\/[a-z]*)["'`]/g)) {
    if (!routes.has(m[1])) err(`${f}: links to ${m[1]}, which isn't a page`);
  }
}
for (const b of road) for (const h of [b.href, ...(b.links || []).map((l) => l[1])].filter(Boolean)) if (!routes.has(h)) err(`stories/index.js: the road links to ${h}, which isn't a page`);

// 5. The About page's data lines up.
for (const group of Object.values(about.WORK)) for (const w of group) {
  if (w.story && !stories.some((s) => s.slug === w.story)) err(`about-data: a work card points at story "${w.story}", which doesn't exist`);
  if (w.project && !projects.some((p) => p.slug === w.project)) err(`about-data: a work card points at project "${w.project}", which doesn't exist`);
}
for (const L of ["en", "fr"]) for (const [cap, vals] of about.CAPS[L]) if (vals.length !== about.CAP_COLS.length) err(`about-data: capability "${cap}" (${L}) needs ${about.CAP_COLS.length} values`);
if (about.CAPS.en.length !== about.CAPS.fr.length) err("about-data: the capability map has a different number of rows in en and fr");
if (about.FLOW.en.length !== about.FLOW.fr.length) err("about-data: the workflow has a different number of phases in en and fr");
const terms = (L) => about.VOCAB[L].reduce((n, g) => n + g.terms.length, 0);
if (terms("en") !== terms("fr")) err(`about-data: the vocabulary has ${terms("en")} terms in English and ${terms("fr")} in French`);
// The Code page: anything it links to on this site exists, and every item is written in both languages.
for (const c of about.CODE) {
  if (keys(c.text.en) !== keys(c.text.fr)) err(`about-data: code item "${c.id}" doesn't have the same fields in en and fr`);
  for (const L of ["en", "fr"]) if (c.text[L].files.length !== c.files.length) err(`about-data: code item "${c.id}" (${L}) needs one line per file`);
  for (const href of [...c.files.map((f) => f[1]), ...c.links.map((l) => l[1])]) {
    if (href.startsWith("#/")) { if (!routes.has(href)) err(`about-data: code item "${c.id}" links to ${href}, which isn't a page`); continue; }
    const m = href.match(/^https:\/\/github\.com\/AntoninLaf\/AntoninLaf\.github\.io\/blob\/main\/(.+)$/);
    const local = m ? m[1] : /^https?:/.test(href) ? null : href.split("#")[0];
    if (local && !existsSync(at(local))) err(`about-data: code item "${c.id}" points at ${local}, which isn't in the repo`);
  }
  for (const [k] of c.links) if (!(k in strings.en)) err(`about-data: code item "${c.id}" uses the string "${k}", which doesn't exist`);
}
for (const c of about.CERTS) if (c.url && !/^https:\/\//.test(c.url) && !existsSync(at(c.url))) err(`about-data: the certificate file ${c.url} is missing`);

// 6. Files the page shell points at.
for (const m of html.matchAll(/(?:href|src)="((?:css|js|assets|projects|stories)\/[^"]+)"/g)) if (!existsSync(at(m[1]))) err(`index.html: ${m[1]} is missing`);

// 7. The assistant's notes.
if (!existsSync(at("knowledge.md"))) err("knowledge.md is missing: the assistant would have nothing to answer from");
else {
  const kb = readFileSync(at("knowledge.md"), "utf8");
  if (kb.length > 600_000) warn(`knowledge.md is ${Math.round(kb.length / 1000)} KB; every question reads all of it`);
  for (const p of projects) if (!kb.includes(p.text.en.title) && !kb.includes(p.text.en.short || "\u0000")) warn(`knowledge.md never mentions "${p.text.en.title}": the assistant can't answer about it`);
}

for (const w of warnings) console.log(`warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  console.error(`\n${errors.length} problem${errors.length > 1 ? "s" : ""} to fix before this can go live.`);
  process.exit(1);
}
console.log(`All good: ${projects.length} projects, ${stories.length} stories, ${Object.keys(strings.en).length} shared strings in two languages, every internal link resolves.`);
