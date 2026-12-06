# Parser stress benchmark

Pathological single files at 2 MiB minus 1 KiB, run on 2026-12-06 (Apple M4, Node 24.11.1) with `node tests/performance/bench-parser-stress.ts`. Lab figures for one machine, not a guarantee. Before ADR-0013, the first three patterns threw `RangeError` out of `analyze()`.

| pattern               | size              | ms   | outcome                                                 |
| --------------------- | ----------------- | ---- | ------------------------------------------------------- |
| nested parentheses    | 2 MiB minus 1 KiB | 4    | completed_with_limitations, 0 edges, parse-error        |
| nested arrays         | 2 MiB minus 1 KiB | 1    | completed_with_limitations, 0 edges, parse-error        |
| long binary chain     | 2 MiB minus 1 KiB | 444  | completed_with_limitations, 0 edges, parse-error        |
| many import lines     | 2 MiB minus 1 KiB | 7880 | completed_with_limitations, 87338 edges, no diagnostics |
| one huge string       | 2 MiB minus 1 KiB | 4    | completed, 0 edges, no diagnostics                      |
| unterminated template | 2 MiB minus 1 KiB | 1328 | completed_with_limitations, 0 edges, parse-error        |
| long comment          | 2 MiB minus 1 KiB | 10   | completed, 0 edges, no diagnostics                      |
