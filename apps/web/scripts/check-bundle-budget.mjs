// Usage: node scripts/check-bundle-budget.mjs [--update]
// Sums the gzip size of every script a prerendered route loads (from .next/server/app/*.html) and compares it
// with bundle-budget.json. Dynamic routes (/analyses/*) have no prerendered HTML and are not covered here;
// they stay under the browser measurement in docs/redesign/tools/measure.mjs. Lab number, not field data.
// --update rewrites the budgets to measured size plus 5 percent (rounded up); do that only with an ADR or a note.
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const root = path.resolve(import.meta.dirname, "..");
const appDir = path.join(root, ".next/server/app");
const budgetFile = path.join(root, "bundle-budget.json");
const SKIP = new Set(["gallery", "_not-found", "_global-error"]);

function htmlFiles(dir, prefix = "") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return htmlFiles(path.join(dir, e.name), `${prefix}${e.name}/`);
    return e.name.endsWith(".html") ? [`${prefix}${e.name.slice(0, -5)}`] : [];
  });
}

const measured = {};
for (const route of htmlFiles(appDir)
  .filter((r) => !SKIP.has(r))
  .sort()) {
  const html = fs.readFileSync(path.join(appDir, `${route}.html`), "utf8");
  const srcs = new Set(
    [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]),
  );
  let gzip = 0;
  for (const s of srcs)
    gzip += gzipSync(fs.readFileSync(path.join(root, ".next", s.replace("/_next/", "")))).length;
  measured[route === "index" ? "/" : `/${route}`] = Math.round((gzip / 1024) * 10) / 10;
}

if (process.argv.includes("--update")) {
  const budgets = Object.fromEntries(
    Object.entries(measured).map(([r, k]) => [r, Math.ceil(k * 1.05)]),
  );
  fs.writeFileSync(
    budgetFile,
    `${JSON.stringify({ unit: "KiB gzip, first-load scripts", budgets }, null, 2)}\n`,
  );
  console.log("budgets written", budgets);
  process.exit(0);
}

const { budgets } = JSON.parse(fs.readFileSync(budgetFile, "utf8"));
let failed = false;
for (const [route, kib] of Object.entries(measured)) {
  const limit = budgets[route];
  const status = limit === undefined ? "NO BUDGET" : kib > limit ? "OVER" : "ok";
  if (status !== "ok") failed = true;
  console.log(
    `${status.padEnd(9)} ${route.padEnd(28)} ${String(kib).padStart(7)} KiB  budget ${limit ?? "-"}`,
  );
}
process.exit(failed ? 1 : 0);
