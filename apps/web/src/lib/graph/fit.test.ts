import { describe, expect, it } from "vitest";
import type { DisplayGraph, DisplayNode } from "../workspace/aggregate";
import { defaultFit, ZOOM_FLOOR } from "./fit";
import { edgesOnDemand } from "./flow";
import { NODE_WIDTH } from "./layout-input";

const node = (id: string): DisplayNode => ({
  id,
  kind: "file",
  path: id,
  displayName: id,
  package: null,
  language: null,
});
const graph = (ids: string[], edges: [string, string][]): DisplayGraph => ({
  nodes: ids.map(node),
  nodeById: new Map(ids.map((i) => [i, node(i)])),
  visibleIds: new Set(ids),
  drawn: edges.map(([source, target]) => ({
    id: `${source}>>${target}`,
    source,
    target,
    dependencyClass: "runtime",
  })) as DisplayGraph["drawn"],
  itemOf: new Map(ids.map((i) => [i, i])),
  groups: 0,
});

describe("default view (zoom floor)", () => {
  const view = { width: 1000, height: 600 };

  it("fits the whole graph when that stays at or above the floor", () => {
    const g = graph(["a", "b"], [["a", "b"]]);
    const pos = new Map([
      ["a", { x: 0, y: 0 }],
      ["b", { x: 300, y: 0 }],
    ]);
    expect(defaultFit(g, pos, view, null)).toEqual({ minZoom: 0.05 });
  });

  it("frames the neighbourhood of the most connected module when the whole graph would fall below the floor", () => {
    const ids = ["hub", "x", "y", "far1", "far2"];
    const g = graph(ids, [
      ["hub", "x"],
      ["y", "hub"],
      ["far1", "far2"],
    ]);
    const pos = new Map(ids.map((id, i) => [id, { x: i * 5000, y: 0 }]));
    const fit = defaultFit(g, pos, view, null);
    expect(fit.minZoom).toBe(ZOOM_FLOOR);
    expect(fit.nodes?.map((n) => n.id).sort()).toEqual(["hub", "x", "y"]);
  });

  it("frames the selection's neighbourhood when there is one, and breaks ties deterministically", () => {
    const g = graph(
      ["a", "b", "c"],
      [
        ["a", "b"],
        ["b", "c"],
      ],
    );
    const pos = new Map([
      ["a", { x: 0, y: 0 }],
      ["b", { x: 9000, y: 0 }],
      ["c", { x: 18000, y: 0 }],
    ]);
    expect(
      defaultFit(g, pos, view, "a")
        .nodes?.map((n) => n.id)
        .sort(),
    ).toEqual(["a", "b"]);
    expect(
      defaultFit(g, pos, view, null)
        .nodes?.map((n) => n.id)
        .sort(),
    ).toEqual(["a", "b", "c"]);
  });

  it("with no edges drawn yet, frames the most crowded screenful, not a lone module in a corner (P10 D1)", () => {
    // "a-lone" sorts first and sits far away; ten modules cluster inside one screen at the floor
    const ids = ["a-lone", ...Array.from({ length: 10 }, (_, i) => `m${i}`)];
    const g = graph(ids, []);
    const pos = new Map(
      ids.map((id, i) => [id, i === 0 ? { x: 20000, y: 0 } : { x: i * 60, y: 0 }]),
    );
    const fit = defaultFit(g, pos, view, null);
    expect(fit.minZoom).toBe(ZOOM_FLOOR);
    expect(fit.nodes).toHaveLength(10);
    expect(fit.nodes?.some((n) => n.id === "a-lone")).toBe(false);
  });

  it("is deterministic for the same input", () => {
    const ids = Array.from({ length: 30 }, (_, i) => `n${String(i).padStart(2, "0")}`);
    const g = graph(ids, []);
    const pos = new Map(ids.map((id, i) => [id, { x: (i % 6) * 700, y: Math.floor(i / 6) * 400 }]));
    expect(defaultFit(g, pos, view, null)).toEqual(defaultFit(g, pos, view, null));
  });

  it("the floor keeps the smallest card text (12 px) at 11 px", () => {
    expect(12 * ZOOM_FLOOR).toBeCloseTo(11, 5);
    expect(NODE_WIDTH).toBeGreaterThan(0);
  });
});

describe("edges on demand", () => {
  it("applies above the aggregation threshold and to dense overviews, not to small graphs", () => {
    expect(edgesOnDemand(26, 47)).toBe(false);
    expect(edgesOnDemand(401, 100)).toBe(true);
    expect(edgesOnDemand(39, 547)).toBe(true);
    expect(edgesOnDemand(400, 150)).toBe(false);
  });
});
