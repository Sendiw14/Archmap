// Can a cheaper layered configuration lay out the dense file-level graph and keep left-to-right direction?
// node --stack-size=50000 docs/redesign/spikes/elk-layered-fast.mjs
import { writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { synthetic, toElkGraph } from "../concepts/out/graph-scale.bundle.mjs";

const root = path.resolve(import.meta.dirname, "../../..");
const elk = new (createRequire(path.join(root, "apps/web/package.json"))(
  "elkjs/lib/elk.bundled.js",
))();
const FAST = {
  "elk.algorithm": "layered",
  "elk.edgeRouting": "POLYLINE",
  "elk.layered.nodePlacement.strategy": "SIMPLE",
  "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
  "elk.layered.thoroughness": "1",
  "elk.layered.cycleBreaking.strategy": "GREEDY",
};
const rows = [];
for (const files of [200, 300, 500]) {
  const { flat } = synthetic(files);
  const g = toElkGraph(flat);
  g.layoutOptions = { ...g.layoutOptions, ...FAST };
  delete g.layoutOptions["elk.stress.desiredEdgeLength"];
  const t = performance.now();
  const laid = await elk.layout(g);
  const ms = Math.round(performance.now() - t);
  const xs = laid.children.map((c) => c.x);
  const w = Math.max(...laid.children.map((c) => c.x + c.width)),
    h = Math.max(...laid.children.map((c) => c.y + c.height));
  const pos = new Map(laid.children.map((c) => [c.id, c.x]));
  const fwd = flat.drawn.filter((e) => pos.get(e.source) < pos.get(e.target)).length;
  rows.push({
    files,
    drawnNodes: flat.nodes.length,
    drawnEdges: flat.drawn.length,
    layoutMs: ms,
    widthPx: Math.round(w),
    heightPx: Math.round(h),
    edgesPointingRight: fwd,
    share: +(fwd / flat.drawn.length).toFixed(3),
    layers: new Set(xs.map((x) => Math.round(x))).size,
  });
  console.log(JSON.stringify(rows.at(-1)));
}
writeFileSync(
  path.join(root, "docs/redesign/evidence/p4/elk-layered-fast.json"),
  JSON.stringify(
    {
      options: FAST,
      method:
        "Node 24 main thread, single run, no rendering; share = edges whose importer is left of the imported module",
      rows,
    },
    null,
    2,
  ) + "\n",
);
