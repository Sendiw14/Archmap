// P4 CSP spike: could script-src drop 'unsafe-inline' by hashing the inline scripts in the built HTML?
// node docs/redesign/spikes/csp.mjs docs/redesign/evidence/p4/csp.json   (needs a production build in apps/web/.next)
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../../..");
const dir = path.join(root, "apps/web/.next/server/app");
const out = process.argv[2] ?? path.join(root, "docs/redesign/evidence/p4/csp.json");
const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith(".html")) files.push(p);
  }
};
walk(dir);
const byHash = new Map();
const pages = files.map((f) => {
  const html = readFileSync(f, "utf8");
  const scripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    (m) => m[1],
  );
  const hashes = scripts.map((s) => createHash("sha256").update(s).digest("base64"));
  hashes.forEach((h, i) => {
    const e = byHash.get(h) ?? { bytes: scripts[i].length, pages: 0 };
    e.pages++;
    byHash.set(h, e);
  });
  return {
    page: path.relative(dir, f),
    inlineScripts: scripts.length,
    bytes: scripts.reduce((n, s) => n + s.length, 0),
  };
});
const total = pages.reduce((n, p) => n + p.inlineScripts, 0);
const summary = {
  htmlPages: pages.length,
  totalInlineScripts: total,
  distinctHashes: byHash.size,
  hashesSharedByMoreThanOnePage: [...byHash.values()].filter((v) => v.pages > 1).length,
};
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ summary, pages }, null, 2) + "\n");
console.log(JSON.stringify(summary));
console.log(pages.map((p) => `${p.page} ${p.inlineScripts} scripts ${p.bytes} B`).join("\n"));
