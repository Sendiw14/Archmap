import type { DisplayGraph } from "../workspace/aggregate";
import { NODE_HEIGHT, NODE_WIDTH } from "./layout-input";

/**
 * Smallest zoom at which a node card's smallest text still renders at 11 px (card text is 12 px at zoom 1).
 * Below it the default view frames a neighbourhood instead of the whole graph (quality contract, ADR-0006).
 */
export const ZOOM_FLOOR = 11 / 12;
const FIT_PADDING = 0.12;

/**
 * Default view: the whole graph when it fits at or above the floor, otherwise one screenful at the floor:
 * the modules around the selection, or around the most crowded spot when nothing is selected, plus the
 * selected or most connected module's own neighbours.
 */
export function defaultFit(
  display: DisplayGraph,
  positions: Map<string, { x: number; y: number }>,
  size: { width: number; height: number },
  selectedItem: string | null,
): { nodes?: { id: string }[]; minZoom: number } {
  let maxX = 0;
  let maxY = 0;
  for (const p of positions.values()) {
    maxX = Math.max(maxX, p.x + NODE_WIDTH);
    maxY = Math.max(maxY, p.y + NODE_HEIGHT);
  }
  const fitAll = Math.min(
    (size.width * (1 - 2 * FIT_PADDING)) / Math.max(maxX, 1),
    (size.height * (1 - 2 * FIT_PADDING)) / Math.max(maxY, 1),
  );
  if (fitAll >= ZOOM_FLOOR) return { minZoom: 0.05 };
  const degree = new Map<string, number>();
  for (const e of display.drawn) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  }
  // A window of layout space that one screen shows at the zoom floor.
  const winW = (size.width * (1 - 2 * FIT_PADDING)) / ZOOM_FLOOR;
  const winH = (size.height * (1 - 2 * FIT_PADDING)) / ZOOM_FLOOR;
  const centre = (id: string) => {
    const p = positions.get(id)!;
    return { x: p.x + NODE_WIDTH / 2, y: p.y + NODE_HEIGHT / 2 };
  };
  const inWindow = (of: string) => {
    const c = centre(of);
    return display.nodes.filter((n) => {
      if (!positions.has(n.id)) return false;
      const q = centre(n.id);
      return Math.abs(q.x - c.x) <= winW / 2 && Math.abs(q.y - c.y) <= winH / 2;
    });
  };
  let hub = selectedItem;
  if (!hub || !positions.has(hub)) {
    // Most crowded window first, then most connected, then id. When edges are drawn on demand every degree
    // is 0 at first, and a lone group in an empty corner is a poor first screen (P10 defect D1).
    const candidates = display.nodes.filter((n) => positions.has(n.id));
    const crowded = candidates.length <= 1500;
    let best: { id: string; count: number; deg: number } | null = null;
    for (const n of candidates) {
      const cand = {
        id: n.id,
        count: crowded ? inWindow(n.id).length : 0,
        deg: degree.get(n.id) ?? 0,
      };
      if (
        !best ||
        cand.count > best.count ||
        (cand.count === best.count &&
          (cand.deg > best.deg || (cand.deg === best.deg && cand.id < best.id)))
      )
        best = cand;
    }
    hub = best?.id ?? null;
  }
  if (!hub) return { minZoom: 0.05 };
  const ids = new Set(inWindow(hub).map((n) => n.id));
  ids.add(hub);
  for (const e of display.drawn) {
    if (e.source === hub) ids.add(e.target);
    else if (e.target === hub) ids.add(e.source);
  }
  return {
    nodes: [...ids].filter((id) => positions.has(id)).map((id) => ({ id })),
    minZoom: ZOOM_FLOOR,
  };
}
