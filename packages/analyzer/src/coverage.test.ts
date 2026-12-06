import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { analyze } from "./index.ts";

const FIXTURES = path.resolve(import.meta.dirname, "../../../fixtures");
const dirs = fs
  .readdirSync(FIXTURES)
  .filter((d) => fs.existsSync(path.join(FIXTURES, d, "expected.json")));
const run = (d: string) =>
  analyze(path.join(FIXTURES, d), { reproducible: true, exclude: ["expected.json"] }).graph;
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

describe("coverage block", () => {
  for (const d of dirs)
    it(`${d}: counts add up to the edges and diagnostics actually present`, () => {
      const g = run(d);
      expect(sum(g.coverage.importKinds)).toBe(g.edges.length);
      expect(sum(g.coverage.resolutions)).toBe(g.edges.length);
      expect(g.coverage.unsupportedExpressions).toBe(
        g.diagnostics.filter((x) => x.code === "unsupported-expression").length,
      );
      expect(g.coverage.filesWithParseErrors).toBe(
        new Set(g.diagnostics.filter((x) => x.code === "parse-error").map((x) => x.file)).size,
      );
    });

  it("reports parse errors and unsupported expressions where the fixtures have them", () => {
    expect(run("malformed").coverage.filesWithParseErrors).toBeGreaterThan(0);
    expect(run("unsupported-expressions").coverage.unsupportedExpressions).toBeGreaterThan(0);
    expect(run("circular").coverage.filesWithParseErrors).toBe(0);
  });
});
