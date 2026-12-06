// Contrast checker for the proposed tokens: node docs/redesign/tools/contrast-check.mjs
// Resolves var() chains in docs/design/tokens.css and checks the declared pairs (WCAG 2.2 relative luminance).
// Rules: text 4.5:1, graphics and control boundaries 3:1. Decorative rules are listed as "info" and never gate.
import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.resolve(import.meta.dirname, "../../design/tokens.css"), "utf8");
const raw = new Map(
  [...css.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
);
const resolve = (name, depth = 0) => {
  const v = raw.get(name);
  if (!v || depth > 6) throw new Error(`token ${name} not found`);
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(v);
  return ref ? resolve(ref[1], depth + 1) : v;
};
const hex = (name) => {
  const v = resolve(`color-${name}`);
  if (!/^#[0-9a-fA-F]{6}$/.test(v)) throw new Error(`${name} is not a hex colour: ${v}`);
  return v;
};
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  const ch = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * ch(n >> 16) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const SURFACES = ["bg", "surface", "elevated"];
const TEXT = [
  "ink",
  "muted",
  "accent",
  "danger",
  "warning",
  "success",
  "cycle-runtime",
  "cycle-type",
  "hotspot",
  "node-unresolved",
];
const GRAPHIC = [
  "line-strong",
  "edge",
  "edge-active",
  "edge-importer",
  "edge-impact",
  "cycle-runtime",
  "cycle-type",
  "hotspot",
  "node-unresolved",
  "node-external",
  "node-file",
  "focus",
  "selection",
  "danger",
  "warning",
  "success",
  "accent",
];
const checks = [];
for (const s of SURFACES) {
  for (const t of TEXT) checks.push({ kind: "text", fg: t, bg: s, min: 4.5 });
  for (const g of GRAPHIC) checks.push({ kind: "graphic", fg: g, bg: s, min: 3 });
}
for (const [fg, bg, min, kind] of [
  ["on-accent", "accent", 4.5, "text"],
  ["ink", "accent-soft", 4.5, "text"],
  ["accent", "accent-soft", 4.5, "text"],
  ["danger", "danger-soft", 4.5, "text"],
  ["warning", "warning-soft", 4.5, "text"],
  ["success", "success-soft", 4.5, "text"],
  ["ink", "match", 4.5, "text"],
  ["muted", "match", 4.5, "text"],
  ["line-strong", "accent-soft", 3, "graphic"],
])
  checks.push({ kind, fg, bg, min });

let fail = 0;
const rows = checks.map((c) => {
  const r = ratio(hex(c.fg), hex(c.bg));
  const ok = r >= c.min;
  if (!ok) fail++;
  return { kind: c.kind, fg: c.fg, bg: c.bg, ratio: +r.toFixed(2), min: c.min, ok };
});
const info = [
  ["line", "bg"],
  ["line", "surface"],
  ["line", "elevated"],
].map(([f, b]) => `${f} on ${b}: ${ratio(hex(f), hex(b)).toFixed(2)} (decorative only)`);
console.log(
  rows
    .filter((r) => !r.ok)
    .map((r) => `FAIL ${r.kind} ${r.fg} on ${r.bg}: ${r.ratio} < ${r.min}`)
    .join("\n") || "no failures",
);
console.log(`${rows.length} checks, ${fail} failing`);
console.log(info.join("\n"));
if (process.argv.includes("--json")) console.log(JSON.stringify(rows));
process.exitCode = fail ? 1 : 0;
