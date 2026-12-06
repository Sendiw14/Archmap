import type { DisplayGraph } from "../workspace/aggregate";
import { NODE_HEIGHT, NODE_WIDTH } from "./layout-input";

/**
 * Smallest zoom at which a node card's smallest text still renders at 11 px (card text is 12 px at zoom 1).
 * Below it the default view frames a neighbourhood instead of the whole graph (quality contract, ADR-0006).
 */
export const ZOOM_FLOOR = 11 / 12;
const FIT_PADDING = 0.12;

/**
 * Default view: the whole graph when it fits at or above the floor, otherwise the neighbourhood of the
 * selection, or of the most connected module when nothing is selected.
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
  let hub = selectedItem;
  if (!hub || !positions.has(hub)) {
    let best = -1;
    for (const n of display.nodes) {
      const d = degree.get(n.id) ?? 0;
      if (positions.has(n.id) && (d > best || (d === best && n.id < (hub ?? "")))) {
        best = d;
        hub = n.id;
      }
    }
  }
  if (!hub) return { minZoom: 0.05 };
  const ids = new Set([hub]);
  for (const e of display.drawn) {
    if (e.source === hub) ids.add(e.target);
    else if (e.target === hub) ids.add(e.source);
  }
  return {
    nodes: [...ids].filter((id) => positions.has(id)).map((id) => ({ id })),
    minZoom: ZOOM_FLOOR,
  };
}
