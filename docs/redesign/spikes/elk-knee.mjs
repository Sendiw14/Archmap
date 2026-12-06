// How long does the app's own ELK configuration take for file-level drawing at 100 to 500 files?
// Needs out/graph-scale.bundle.mjs from docs/redesign/concepts. node --stack-size=50000 docs/redesign/spikes/elk-knee.mjs
import { writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { synthetic, toElkGraph } from "../concepts/out/graph-scale.bundle.mjs";

const root = path.resolve(import.meta.dirname, "../../..");
const elk = new (createRequire(path.join(root, "apps/web/package.json"))(
  "elkjs/lib/elk.bundled.js",
))();
const rows = [];
for (const files of [100, 200, 300, 400, 500]) {
  const { flat } = synthetic(files);
  const g = toElkGraph(flat);
  const t = performance.now();
  await elk.layout(g);
  rows.push({
    files,
    drawnNodes: flat.nodes.length,
    drawnEdges: flat.drawn.length,
    algorithm: g.layoutOptions["elk.algorithm"],
    layoutMs: Math.round(performance.now() - t),
  });
  console.log(JSON.stringify(rows.at(-1)));
}
writeFileSync(
  path.join(root, "docs/redesign/evidence/p4/elk-knee.json"),
  JSON.stringify(
    {
      method: "Node 24 main thread, app's toElkGraph options, single run per size, no rendering",
      rows,
    },
    null,
    2,
  ) + "\n",
);
