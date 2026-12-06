// Real analyzer output for the concept prototypes. Nothing here is invented: every number, path,
// line and statement comes from apps/web/src/demo-data/*.json (output of `pnpm demo:data`).
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "../../..");
const require = createRequire(path.join(root, "apps/web/package.json"));
const ELK = require("elkjs/lib/elk.bundled.js");
const elk = new ELK();

export const load = (name) =>
  JSON.parse(readFileSync(path.join(root, "apps/web/src/demo-data", `${name}.json`), "utf8"));

export const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

/** Package-level view of the ARCHMAP graph: aggregation of real file edges, evidence kept. */
export function packageGraph() {
  const g = load("archmap");
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const pk = (n) => (n.kind === "file" ? (n.package ?? "root") : n.displayName);
  const nodes = new Map();
  const edges = new Map();
  for (const e of g.edges) {
    const s = byId.get(e.source);
    const t = byId.get(e.target);
    if (!s || !t || s.kind !== "file" || t.kind === "builtin") continue;
    const sp = pk(s);
    const tp = pk(t);
    if (sp === tp || sp === "archmap-monorepo" || tp === "vitest") continue;
    for (const [id, n] of [
      [sp, s],
      [tp, t],
    ]) {
      if (!nodes.has(id)) nodes.set(id, { id, kind: n.kind === "file" ? "package" : "external" });
    }
    const k = `${sp}>${tp}`;
    const cur = edges.get(k) ?? {
      id: k,
      source: sp,
      target: tp,
      count: 0,
      runtime: 0,
      typeOnly: 0,
      evidence: [],
    };
    cur.count += 1;
    cur[e.dependencyClass === "type-only" ? "typeOnly" : "runtime"] += 1;
    cur.evidence.push(e.evidence);
    edges.set(k, cur);
  }
  const files = {};
  for (const n of g.nodes)
    if (n.kind === "file") files[n.package ?? "root"] = (files[n.package ?? "root"] ?? 0) + 1;
  for (const n of nodes.values()) n.files = files[n.id] ?? 0;
  return { meta: g.metadata, nodes: [...nodes.values()], edges: [...edges.values()] };
}

/** ELK layered layout, left to right (importer to the left of imported). */
export async function layout(
  nodes,
  edges,
  { w, h, between = 80, within = 28, routing = "ORTHOGONAL" },
) {
  const size = (n) => ({
    w: typeof w === "function" ? w(n) : w,
    h: typeof h === "function" ? h(n) : h,
  });
  const res = await elk.layout({
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": "RIGHT",
      "elk.edgeRouting": routing,
      "elk.layered.spacing.nodeNodeBetweenLayers": String(between),
      "elk.spacing.nodeNode": String(within),
      "elk.spacing.edgeNode": "18",
      "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
    },
    children: nodes.map((n) => ({ id: n.id, width: size(n).w, height: size(n).h })),
    edges: edges.map((e) => ({ id: e.id, sources: [e.source], targets: [e.target] })),
  });
  const pos = new Map(res.children.map((c) => [c.id, { x: c.x, y: c.y, w: c.width, h: c.height }]));
  const routes = new Map(
    res.edges.map((e) => {
      const s = e.sections[0];
      return [e.id, [s.startPoint, ...(s.bendPoints ?? []), s.endPoint]];
    }),
  );
  return { pos, routes, width: res.width, height: res.height };
}

export const polyline = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** The cycle workspace sample: fixtures/circular (a -> b -> c -> a, d unrelated). */
export function circular() {
  const g = load("circular");
  const cycle = g.findings.find((f) => f.category === "runtime-cycle");
  const edgeById = new Map(g.edges.map((e) => [e.id, e]));
  return {
    meta: g.metadata,
    nodes: g.nodes,
    edges: g.edges,
    cycle,
    cycleEdges: cycle.evidence.map((id) => edgeById.get(id)),
  };
}

/** type-cycle fixture: a -> b is type-only, b -> a is runtime. */
export const typeCycle = () => load("type-cycle");

export const REAL = {
  repo: "ARCHMAP (this repository)",
  commit: "509555bbd72b6d25a0384cf0b0cc81890fa8d03f",
  analyzer: "0.1.0",
  schema: "1.0.0",
};
