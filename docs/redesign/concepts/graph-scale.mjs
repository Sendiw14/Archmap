// Condition 1 of ADR-0006: how legible is a Ledger-style Graph view at default zoom?
// Rebuild the bundle first:
//   npx esbuild docs/redesign/concepts/graph-scale.entry.ts --bundle --platform=node --format=esm \
//     --outfile=docs/redesign/concepts/out/graph-scale.bundle.mjs
// Run: node --stack-size=50000 docs/redesign/concepts/graph-scale.mjs   (CASE=<substring> runs one case)
// Layout uses the app's own ELK options and post-processing (layout-input.ts); timings are Node on
// one laptop, not browser numbers, and are not product claims.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { load } from "./shared.mjs";
import { synthetic, toElkGraph, toLayoutData } from "./out/graph-scale.bundle.mjs";

const root = path.resolve(import.meta.dirname, "../../..");
const ELK = createRequire(path.join(root, "apps/web/package.json"))("elkjs/lib/elk.bundled.js");
const elk = new ELK();

const CANVAS = { w: 1440 - 320, h: 900 - 112 }; // 320 px ledger rail, 112 px chrome budget
const BASE_PX = 13; // Ledger node label at zoom 1
const MIN_PX = 11; // proposed quality-contract minimum rendered label size
const SIZE = { width: 188, height: 44, layerSpacing: 72 };
const ONLY = process.env.CASE;

async function measure(name, vg) {
  if (ONLY && !name.includes(ONLY)) return null;
  const t0 = performance.now();
  const laid = await elk.layout(toElkGraph(vg, "RIGHT", SIZE));
  const { positions } = toLayoutData(laid, SIZE);
  let maxX = 0;
  let maxY = 0;
  for (const p of positions.values()) {
    maxX = Math.max(maxX, p.x + SIZE.width);
    maxY = Math.max(maxY, p.y + SIZE.height);
  }
  const fit = Math.min(1, CANVAS.w / maxX, CANVAS.h / maxY);
  return {
    name,
    algorithm: laid.layoutOptions["elk.algorithm"],
    nodes: vg.nodes.length,
    edges: vg.drawn.length,
    layoutW: Math.round(maxX),
    layoutH: Math.round(maxY),
    fitScale: +fit.toFixed(3),
    labelPxAtFit: +(BASE_PX * fit).toFixed(1),
    passAtFit: BASE_PX * fit >= MIN_PX,
    layoutMsNode: Math.round(performance.now() - t0),
  };
}

const g = load("archmap");
const seen = new Map();
for (const e of g.edges)
  if (e.target)
    seen.set(`${e.source}>>${e.target}`, {
      id: `${e.source}>>${e.target}`,
      source: e.source,
      target: e.target,
    });
const s = synthetic(1000);
const cases = [
  [
    "ARCHMAP demo, all 26 nodes (14 files, 5 external, 7 built-in)",
    { nodes: g.nodes, drawn: [...seen.values()] },
  ],
  ["Synthetic 1,000 files: package overview (every package collapsed)", s.packages],
  ["Synthetic 1,000 files: neighborhood of the busiest file", s.hood],
  ["Synthetic 1,000 files: directory groups, initial frontier", s.grouped],
];
const rows = [];
for (const [n, vg] of cases) {
  const r = await measure(n, vg);
  if (r) rows.push(r);
}
{
  const n = 1000 + 46;
  const area = n * (SIZE.width + SIZE.layerSpacing) * (SIZE.height + 22);
  const fit = Math.min(1, Math.sqrt((CANVAS.w * CANVAS.h) / area));
  rows.push({
    name: "Synthetic 1,000 files ungrouped: area lower bound, no layout run",
    nodes: n,
    edges: 3412,
    fitScale: +fit.toFixed(3),
    labelPxAtFit: +(BASE_PX * fit).toFixed(1),
    passAtFit: BASE_PX * fit >= MIN_PX,
  });
}
console.table(rows);
if (!ONLY)
  writeFileSync(
    path.join(import.meta.dirname, "out/graph-scale.json"),
    JSON.stringify(
      { canvas: CANVAS, basePx: BASE_PX, minPx: MIN_PX, node: SIZE, hub: s.hub, rows },
      null,
      2,
    ) + "\n",
  );
