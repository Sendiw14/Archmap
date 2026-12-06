// Bundled by graph-scale.mjs. Uses the app's own synthetic generator, visibility, aggregation and
// ELK input code, so the prototype lays out exactly what the production workspace would.
import { makeSyntheticGraph } from "../../../apps/web/src/lib/workspace/synthetic.ts";
import { deriveVisible, DEFAULT_FILTERS } from "../../../apps/web/src/lib/graph/model.ts";
import {
  deriveDisplay,
  groupedView,
  ungroupedDisplay,
} from "../../../apps/web/src/lib/workspace/aggregate.ts";
import { buildTree } from "../../../apps/web/src/lib/workspace/tree.ts";
import { toElkGraph, toLayoutData } from "../../../apps/web/src/lib/graph/layout-input.ts";

export { toElkGraph, toLayoutData };

export function synthetic(files: number) {
  const g = makeSyntheticGraph(files);
  const vg = deriveVisible(g, DEFAULT_FILTERS);
  const grouped = groupedView(vg, "directory");
  const pkgTree = buildTree(vg.nodes, "package");
  const packages = deriveDisplay(vg, pkgTree, new Set());
  // neighborhood of the busiest drawn node: itself, its importers and its imports, from the real edges
  const deg = new Map<string, number>();
  for (const e of vg.drawn) {
    deg.set(e.source, (deg.get(e.source) ?? 0) + 1);
    deg.set(e.target, (deg.get(e.target) ?? 0) + 1);
  }
  const hub = [...deg.entries()]
    .filter(([id]) => id.startsWith("file:"))
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]![0];
  const keep = new Set([hub]);
  for (const e of vg.drawn) {
    if (e.source === hub) keep.add(e.target);
    if (e.target === hub) keep.add(e.source);
  }
  const hood = {
    nodes: vg.nodes.filter((n) => keep.has(n.id)),
    drawn: vg.drawn.filter((e) => keep.has(e.source) && keep.has(e.target)),
  };
  return {
    files: g.nodes.filter((n) => n.kind === "file").length,
    hub,
    flat: ungroupedDisplay(vg),
    grouped: grouped.display,
    packages,
    hood,
  };
}
