import { describe, expect, it } from "vitest";
import type { ArchmapGraph } from "@archmap/graph-schema";
import { toMarkdown } from "./report.ts";

const hostile = "evil`|\n# Injected [x](https://example.invalid) <img src=x>";

function graphWith(name: string): ArchmapGraph {
  return {
    metadata: {
      repository: { name, commit: null },
      status: "completed",
      analyzerVersion: "0",
      compilerVersion: "0",
      schemaVersion: "1.0.0",
      analysisId: "id",
      generatedAt: null,
      counts: { filesAnalyzed: 1, filesDiscovered: 1, filesExcluded: 0, filesSkipped: 0 },
    },
    nodes: [
      {
        id: "file:a.ts",
        kind: "file",
        path: "a.ts",
        displayName: "a.ts",
        package: null,
        language: "ts",
      },
    ],
    edges: [
      {
        id: "e1",
        source: "file:a.ts",
        target: `unresolved:${hostile}`,
        specifier: hostile,
        importKind: "import",
        dependencyClass: "runtime",
        resolution: "unresolved",
        diagnostic: hostile,
        evidence: { file: hostile, line: 1, column: 1, text: "" },
      },
    ],
    findings: [
      {
        id: "f1",
        category: "hotspot",
        severity: "info",
        nodes: [`file:${hostile}`],
        explanation: hostile,
      },
    ],
    diagnostics: [{ code: "x", severity: "warning", message: hostile, file: hostile }],
    coverage: { supportedConstructs: [], resolutions: {} },
  } as unknown as ArchmapGraph;
}

describe("toMarkdown with hostile repository text", () => {
  const md = toMarkdown(graphWith(hostile));
  const lines = md.split("\n");

  it("never lets a newline start a new block", () => {
    expect(lines.some((l) => l.startsWith("# Injected") || l.startsWith("Injected"))).toBe(false);
    expect(lines.filter((l) => l.startsWith("# "))).toHaveLength(1);
  });

  it("keeps each unresolved import on one table row with the right column count", () => {
    const row = lines.find((l) => l.startsWith("| evil"))!;
    expect(row).toBeDefined();
    expect(row.replace(/\\\|/g, "").split("|").length - 2).toBe(4);
  });

  it("escapes link and HTML syntax outside code spans", () => {
    const outside = md.replace(/(`+) .*? \1/g, "");
    expect(outside).not.toMatch(/(^|[^\\])\[x\]\(/);
    expect(outside).not.toMatch(/(^|[^\\])<img/);
  });

  it("uses a longer fence when a code span contains backticks", () => {
    expect(md).toMatch(/``[^`].*evil`/);
  });

  it("is deterministic", () => {
    expect(toMarkdown(graphWith(hostile))).toBe(md);
  });
});
