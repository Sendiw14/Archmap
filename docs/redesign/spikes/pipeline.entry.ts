// Node-side data pipeline cost for large synthetic graphs: generate, validate, derive, group. No rendering.
import { makeSyntheticGraph } from "../../../apps/web/src/lib/workspace/synthetic.ts";
import { deriveVisible, DEFAULT_FILTERS } from "../../../apps/web/src/lib/graph/model.ts";
import { groupedView } from "../../../apps/web/src/lib/workspace/aggregate.ts";
import { buildSearchIndex, searchPaths } from "../../../apps/web/src/lib/graph/search.ts";
import { ArchmapGraph } from "@archmap/graph-schema";

const ms = (f: () => unknown) => {
  const t = performance.now();
  const v = f();
  return [performance.now() - t, v] as const;
};
export function pipeline(files: number) {
  const [gen, g] = ms(() => makeSyntheticGraph(files));
  const json = JSON.stringify(g);
  const [parse, _] = ms(() => ArchmapGraph.parse(JSON.parse(json)));
  void _;
  const [vis, vg] = ms(() => deriveVisible(g, DEFAULT_FILTERS));
  const [grp, view] = ms(() => groupedView(vg, "directory"));
  const [idx, index] = ms(() => buildSearchIndex(g.nodes));
  const [q] = ms(() => searchPaths(index, "module-0123"));
  return {
    files,
    nodes: g.nodes.length,
    edges: g.edges.length,
    jsonMiB: +(json.length / 2 ** 20).toFixed(1),
    generateMs: Math.round(gen),
    zodParseMs: Math.round(parse),
    deriveVisibleMs: Math.round(vis),
    groupMs: Math.round(grp),
    drawnItems: view.display.nodes.length,
    drawnEdges: view.display.drawn.length,
    indexBuildMs: Math.round(idx),
    searchMs: +q.toFixed(2),
    heapMiB: Math.round(process.memoryUsage().heapUsed / 2 ** 20),
  };
}
