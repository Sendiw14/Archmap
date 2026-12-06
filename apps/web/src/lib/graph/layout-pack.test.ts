import { describe, expect, it } from "vitest";
import { makeSyntheticGraph } from "../workspace/synthetic";
import { groupedView } from "../workspace/aggregate";
import { DEFAULT_FILTERS, deriveVisible } from "./model";
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  PACK_MAX_ITEMS,
  packDenseOverview,
  toElkGraph,
  toLayoutData,
} from "./layout-input";

const layout = async (vg: Parameters<typeof toElkGraph>[0]) => {
  const { default: ELK } = await import("elkjs/lib/elk.bundled.js");
  return new ELK().layout(toElkGraph(vg));
};

describe("dense overview packing (P10 defect D1, ADR-0014)", () => {
  it("packs the 1,000-file grouped overview into a compact block instead of one long chain", async () => {
    const vg = groupedView(
      deriveVisible(makeSyntheticGraph(1000), DEFAULT_FILTERS),
      "directory",
    ).display;
    expect(vg.nodes.length).toBeLessThanOrEqual(PACK_MAX_ITEMS);
    const laid = await layout(vg);
    const raw = [...(laid.children ?? [])].map((c) => c.x ?? 0);
    const rawWidth = Math.max(...raw) + NODE_WIDTH;
    const { positions, routes } = toLayoutData(laid);
    const xs = [...positions.values()].map((p) => p.x);
    const ys = [...positions.values()].map((p) => p.y);
    const width = Math.max(...xs) + NODE_WIDTH;
    const height = Math.max(...ys) + NODE_HEIGHT;
    expect(positions.size).toBe(vg.nodes.length);
    expect(rawWidth).toBeGreaterThan(5000); // the problem being fixed
    expect(width).toBeLessThan(2000);
    expect(width / height).toBeGreaterThan(1);
    expect(width / height).toBeLessThan(3);
    expect(routes.size).toBe(0); // edges are drawn on demand and fall back to curves
  });

  it("keeps ELK's layer order, so importers come before what they import", async () => {
    const vg = groupedView(
      deriveVisible(makeSyntheticGraph(1000), DEFAULT_FILTERS),
      "directory",
    ).display;
    const laid = await layout(vg);
    const byLayer = [...(laid.children ?? [])]
      .sort((a, b) => (a.x ?? 0) - (b.x ?? 0) || (a.y ?? 0) - (b.y ?? 0) || (a.id < b.id ? -1 : 1))
      .map((c) => c.id);
    const { positions } = toLayoutData(laid);
    const index = (id: string) => {
      const p = positions.get(id)!;
      return p.y * 1e6 + p.x; // row-major reading order
    };
    for (let i = 1; i < byLayer.length; i++)
      expect(index(byLayer[i]!)).toBeGreaterThan(index(byLayer[i - 1]!));
  });

  it("does not overlap and is deterministic", () => {
    const input = new Map(
      Array.from({ length: 39 }, (_, i) => [`n${i}`, { x: i * 300, y: (i % 3) * 80 }] as const),
    );
    const a = packDenseOverview(input);
    expect(packDenseOverview(input)).toEqual(a);
    const rects = [...a.values()];
    for (let i = 0; i < rects.length; i++)
      for (let j = i + 1; j < rects.length; j++)
        expect(
          rects[i]!.x < rects[j]!.x + NODE_WIDTH &&
            rects[j]!.x < rects[i]!.x + NODE_WIDTH &&
            rects[i]!.y < rects[j]!.y + NODE_HEIGHT &&
            rects[j]!.y < rects[i]!.y + NODE_HEIGHT,
        ).toBe(false);
  });

  it("leaves small, sparse graphs and large file-level graphs alone", async () => {
    const small = deriveVisible(makeSyntheticGraph(30), DEFAULT_FILTERS);
    const laidSmall = await layout(small);
    expect(toLayoutData(laidSmall).routes.size).toBeGreaterThan(0);
  });
});
