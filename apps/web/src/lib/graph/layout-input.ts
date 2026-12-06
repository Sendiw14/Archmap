import type { ElkEdgeSection, ElkNode } from "elkjs/lib/elk-api";
import type { DrawnEdge } from "./model";

export const NODE_WIDTH = 208;
export const NODE_HEIGHT = 52;

export const ELK_OPTIONS = {
  "elk.algorithm": "layered",
  // Importers on the left, imported modules on the right.
  "elk.direction": "RIGHT",
  "elk.layered.spacing.nodeNodeBetweenLayers": "72",
  "elk.spacing.nodeNode": "22",
  "elk.spacing.componentComponent": "48",
  "elk.layered.cycleBreaking.strategy": "DEPTH_FIRST",
  // ELK routes every edge (including cycle-closing back edges) so nothing crosses a node.
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.spacing.edgeEdge": "10",
  "elk.layered.spacing.edgeNodeBetweenLayers": "18",
  "elk.layered.spacing.edgeEdgeBetweenLayers": "10",
} as const;

export interface Point {
  x: number;
  y: number;
}
export type Positions = Map<string, Point>;
/** Polyline per drawn-edge id, from ELK's own edge routing. */
export type Routes = Map<string, Point[]>;
export interface LayoutData {
  positions: Positions;
  routes: Routes;
}

export type LayoutDirection = "RIGHT" | "DOWN";

/** Orthogonal routing and full crossing minimisation get slow on big edge sets; trade polish for speed. */
export const FAST_LAYOUT_EDGES = 150;

/**
 * Dense profile (ADR-0008, measured in P4 and P6): still layered, so importers stay left of the modules
 * they import (97 to 100 percent of file-level edges at 200 to 500 files; the rest close real cycles),
 * with polyline routes, simple placement and one sweep. 0.25 s at 200 files, 1.2 s at 700, 2.8 s at 1,000.
 * The earlier stress layout was compact but lost direction (G-UX-05).
 */
const FAST_LAYERED = {
  "elk.edgeRouting": "POLYLINE",
  "elk.layered.nodePlacement.strategy": "SIMPLE",
  "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
  "elk.layered.thoroughness": "1",
  "elk.layered.cycleBreaking.strategy": "GREEDY",
} as const;

interface LayoutInput {
  nodes: readonly { id: string }[];
  drawn: readonly DrawnEdge[];
}

export interface LayoutSize {
  width: number;
  height: number;
  /** Space between layers; tighter for small previews. */
  layerSpacing?: number;
}

export function toElkGraph(
  vg: LayoutInput,
  direction: LayoutDirection = "RIGHT",
  size: LayoutSize = { width: NODE_WIDTH, height: NODE_HEIGHT },
): ElkNode {
  const fast = vg.drawn.length > FAST_LAYOUT_EDGES;
  return {
    id: "root",
    layoutOptions: {
      ...ELK_OPTIONS,
      "elk.direction": direction,
      ...(size.layerSpacing
        ? { "elk.layered.spacing.nodeNodeBetweenLayers": String(size.layerSpacing) }
        : {}),
      ...(fast ? FAST_LAYERED : {}),
    },
    children: vg.nodes.map((n) => ({ id: n.id, width: size.width, height: size.height })),
    edges: vg.drawn.map((e) => ({ id: e.id, sources: [e.source], targets: [e.target] })),
  };
}

export function toPositions(laid: ElkNode): Positions {
  const out: Positions = new Map();
  for (const c of laid.children ?? []) out.set(c.id, { x: c.x ?? 0, y: c.y ?? 0 });
  return out;
}

export function toRoutes(laid: ElkNode): Routes {
  const out: Routes = new Map();
  for (const e of laid.edges ?? []) {
    const sec = (e as { sections?: ElkEdgeSection[] }).sections?.[0];
    if (!sec) continue;
    out.set(e.id, [sec.startPoint, ...(sec.bendPoints ?? []), sec.endPoint]);
  }
  return out;
}

/** Overviews up to this many items are packed into a grid when their edges are drawn on demand. */
export const PACK_MAX_ITEMS = 120;
const PACK_GAP_X = 48;
const PACK_GAP_Y = 36;
/** Width over height of the packed block; close to a wide screen, so one screenful shows many items. */
const PACK_ASPECT = 1.6;

/**
 * A dense overview of few items (a grouped large graph) lays out as one long chain, 6,000 to 9,000 px wide
 * for 39 groups, so one screen at the zoom floor shows two or three of them (P10 defect D1). Its edges are
 * drawn only on demand, so the drawing is orientation, not routing: keep ELK's order (layer, then row, which
 * keeps importers before the modules they import) and wrap it into a grid. Routes are dropped; an edge
 * drawn for a selection falls back to a curve between the two items. See ADR-0014.
 */
export function packDenseOverview(positions: Positions): Positions {
  const ordered = [...positions.entries()].sort(
    (a, b) => a[1].x - b[1].x || a[1].y - b[1].y || (a[0] < b[0] ? -1 : 1),
  );
  const cellW = NODE_WIDTH + PACK_GAP_X;
  const cellH = NODE_HEIGHT + PACK_GAP_Y;
  const cols = Math.max(1, Math.ceil(Math.sqrt((ordered.length * PACK_ASPECT * cellH) / cellW)));
  const out: Positions = new Map();
  ordered.forEach(([id], i) =>
    out.set(id, { x: (i % cols) * cellW, y: Math.floor(i / cols) * cellH }),
  );
  return out;
}

export function toLayoutData(laid: ElkNode): LayoutData {
  const nodes = laid.children?.length ?? 0;
  const edges = laid.edges?.length ?? 0;
  if (nodes > 1 && nodes <= PACK_MAX_ITEMS && edges > FAST_LAYOUT_EDGES)
    return { positions: packDenseOverview(toPositions(laid)), routes: new Map() };
  return { positions: toPositions(laid), routes: toRoutes(laid) };
}

/** Identity of a layout problem: re-layout only when this changes. */
export function layoutKey(vg: LayoutInput, direction: LayoutDirection = "RIGHT"): string {
  return `${direction}\n${vg.nodes.map((n) => n.id).join("\n")}\n--\n${vg.drawn.map((e) => e.id).join("\n")}`;
}
