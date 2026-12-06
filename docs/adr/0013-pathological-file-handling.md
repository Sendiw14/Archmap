# ADR-0013: A pathological file reports a diagnostic instead of failing the analysis

Status: Accepted (2026-12-06, Phase 9). Closes the crash half of G-SEC-06. Changes analyzer behavior for one class of input only. `SCHEMA_VERSION` is unchanged because the graph shape is unchanged.

**Finding.** `tests/performance/bench-parser-stress.ts` generated single files just under the 2 MiB cap. Deeply nested parentheses, arrays and a long binary chain made the parser or the reference walker throw `RangeError: Maximum call stack size exceeded`, which escaped `analyze()`. One such file in a repository failed the whole local analysis (exit 1) and a hosted job (`internal`).

**Decision.** `analyze()` catches `RangeError` around the per-file reference extraction, records a `parse-error` warning for that file (status becomes `completed_with_limitations`) and continues. Any other error still propagates, because it would be a real defect.

**Not decided here.** Time is not bounded per file: `many import lines` (about 87,000 imports in one 2 MiB file) takes about 8 s and yields 87,338 edges, which is correct output. The CLI `--timeout` (ADR-0012) and the hosted child-process timeout bound it. A per-file time limit would need a worker thread and is not scheduled.

**Verification.** `tests/security/parser-stress.test.ts` (executed). Timings in `docs/benchmarks/parser-stress.md`.
