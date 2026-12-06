import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { analyze } from "@archmap/analyzer";
import { MiB, PATTERNS } from "../performance/bench-parser-stress.ts";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "archmap-stress-test-"));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe("one pathological file under the size cap does not fail the analysis (ADR-0013)", () => {
  for (const pattern of ["nested parentheses", "nested arrays", "long binary chain"]) {
    it(`${pattern}: reported as a parse-error and the rest of the repository is still analyzed`, () => {
      const dir = fs.mkdtempSync(path.join(tmp, "r-"));
      fs.writeFileSync(path.join(dir, "bad.ts"), PATTERNS[pattern]!(2 * MiB - 1024));
      fs.writeFileSync(
        path.join(dir, "good.ts"),
        `import { b } from "./b";\nexport const a = b;\n`,
      );
      fs.writeFileSync(path.join(dir, "b.ts"), `export const b = 1;\n`);
      const { graph } = analyze(dir, { reproducible: true });
      expect(graph.metadata.status).toBe("completed_with_limitations");
      expect(graph.diagnostics.some((d) => d.code === "parse-error" && d.file === "bad.ts")).toBe(
        true,
      );
      expect(graph.edges.some((e) => e.source === "file:good.ts" && e.target === "file:b.ts")).toBe(
        true,
      );
    });
  }
});
