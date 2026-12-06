// Usage: node tests/performance/bench-parser-stress.ts
// Pathological single files near the 2 MiB default cap. Records wall time and outcome per pattern.
// The same patterns, smaller, run as a regression test in tests/security/parser-stress.test.ts.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { analyze } from "@archmap/analyzer";

export const MiB = 1024 * 1024;
export const PATTERNS: Record<string, (bytes: number) => string> = {
  "nested parentheses": (b) => `export const x = ${"(".repeat(b / 2)}1${")".repeat(b / 2)};`,
  "nested arrays": (b) => `export const x = ${"[".repeat(b / 2)}1${"]".repeat(b / 2)};`,
  "long binary chain": (b) => `export const x = 1${"+1".repeat(b / 2)};`,
  "many import lines": (b) =>
    Array.from({ length: Math.floor(b / 24) }, (_, i) => `import "./m${i}";`).join("\n"),
  "one huge string": (b) => `export const s = "${"a".repeat(b)}";`,
  "unterminated template": (b) => `export const s = \`${"${".repeat(b / 2)}`,
  "long comment": (b) => `/* ${"x".repeat(b)} */ export const y = 1;`,
};

export function run(pattern: string, bytes: number) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "archmap-stress-"));
  try {
    fs.writeFileSync(path.join(dir, "f.ts"), PATTERNS[pattern]!(bytes));
    const t = performance.now();
    let outcome = "ok";
    try {
      const { graph } = analyze(dir, { reproducible: true });
      outcome = `${graph.metadata.status}, ${graph.edges.length} edges, ${graph.diagnostics.map((d) => d.code).join("+") || "no diagnostics"}`;
    } catch (err) {
      outcome = `threw ${(err as Error).constructor.name}: ${(err as Error).message.slice(0, 60)}`;
    }
    return { ms: Math.round(performance.now() - t), outcome };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  console.log("| pattern | size | ms | outcome |\n| --- | --- | --- | --- |");
  for (const p of Object.keys(PATTERNS)) {
    const r = run(p, 2 * MiB - 1024);
    console.log(`| ${p} | 2 MiB minus 1 KiB | ${r.ms} | ${r.outcome} |`);
  }
}
