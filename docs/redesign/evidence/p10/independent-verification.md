# Independent verification of P10 (rerun, 2026-12-06, commit 896204b)

**Limit of independence.** The same agent that built the work reran these commands, in the same session, at the owner's request. It is a rerun with fresh evidence, not a verification by someone who did not build it. RDX-075 stays open until a fresh session or person repeats it. Method: rerun every command, measure in a real browser, do not read the builder's numbers.

| Step | Ran | Result | Verdict |
| --- | --- | --- | --- |
| 1 Static, unit | `pnpm format`, `pnpm lint` (exit 0), `pnpm typecheck` (exit 0), `pnpm audit --audit-level high`, `pnpm test` | format clean; audit "No known vulnerabilities found"; 261 passed, 7 skipped | AGREE |
| 2 Analyzer | each of 19 fixtures run twice with `--reproducible`; `git diff 0eeedf8 --stat -- fixtures packages/analyzer packages/compiler-adapter packages/graph-schema` | 19 of 19 byte-identical; only `packages/analyzer/src/index.ts` (+19/-1, the ADR-0013 try/catch) and a new `coverage.test.ts` changed | AGREE |
| 3 E2E | `pnpm exec playwright test --reporter=line`, three engines, no retries | 548 passed, 0 failed, 66 skipped (4.3 min). The Firefox axe "Page crashed" did **not** occur this run | AGREE with the numbers; the crash is intermittent (it hit 2 of 3 earlier full runs and 0 of this one), so a single green run does not clear G-XB-02 |
| 4a Large graph | built-in browser, 1440x900, `/analyses/demo-synthetic-1000`, count `.react-flow__node` inside the viewport after 5 s | 39 drawn, 6 in view; screenshot shows a near-empty canvas with one full and one cropped group | AGREE (defect D1 is real) |
| 4b Mobile header | 390x844, `/analyses/demo-archmap` | header 200 px tall; action buttons sit on two rows (Share, Export, Details, then Help alone), under a title and status row | PARTLY DISAGREE: the builder wrote "three rows"; it is two button rows in a three-tier header. The 200 px height is correct |
| 4c Overflow, heights at 390 | `/`, `/import`, `/privacy`, `/demo`, workspace | no horizontal overflow on any; home 11,455 px (builder 11,456) | AGREE |
| 4d Text pages | `git diff 0eeedf8 --stat` on the privacy and security page sources and docs components | privacy and security sources unchanged; docs chrome 2 lines in 2 files | AGREE (D3: only palette and type changed; the visible difference is global styling) |
| 5 Register and ledger | scripted check of all 14 RDX rows marked Verified, plus existence of cited test files | every Verified row cites evidence and a test; every cited file exists | AGREE, with two flags below |

## Flags (disagreements and risks)

1. **G-SEC-06 was moved to "closed" too generously.** The CLI timeout only fires between files, and the stress benchmark covers seven patterns. A single file that makes the TypeScript parser run for minutes would still hang the CLI. The hosted path is bounded by its child-process timeout, the local CLI is not. Suggest reopening it as "partly closed: no hard per-file bound".
2. **Commit 896204b has a misleading message.** It describes a test-timing fix and an `E2E_REDUCED_MOTION` switch, but also contains the whole P10 evidence set (66 files). Content is correct; the message is not. Not rewritten because the commit is local and history rewrites need your say-so.
3. **Mobile default view is the list ("Ledger"), not the graph.** The builder's screenshots show it; the P10 report does not say so. The "IMPORTED BY" column header wraps to two lines at 390 px (cosmetic).
4. **Review depth.** The builder's written visual review covered 8 of 196 captures, and this rerun looked at 3 more live pages. Nothing here reviews the other widths (360, 430, 768, 1024, 1920).

## Not covered by this rerun

Docker layers, integration tests, drills, deployment smoke, real devices, screen readers, field data, pixel-diff baselines, animation-frame and layout-shift checks, graph benchmarks above 5,000 nodes.
