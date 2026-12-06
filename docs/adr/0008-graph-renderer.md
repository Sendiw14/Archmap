# ADR-0008: Keep React Flow with ELK in a Web Worker; bound file-level drawing

Status: Accepted (2026-12-06, Phase 4). Decides option A of prompt section 9. Records the measurements the prompt requires (RDX-041).

**Context.** Three options: A keep React Flow with ELK in a Web Worker; B hybrid with a Canvas or WebGL view for large aggregated graphs; C a custom renderer with a parallel accessible DOM. Default rule: keep A unless measurements show a user-visible problem that B or C solves within budget.
Method and raw data: `docs/redesign/spikes/renderer.mjs` and `evidence/p4/renderer.json` (browser), `pipeline.entry.ts` and `evidence/p4/pipeline.json` (Node data pipeline), `elk-knee.mjs`, `elk-layered-fast.mjs` and their json. Device: Apple M4, 10 cores, 16 GB, macOS (Darwin 27), Chromium 159.0.8154.6, headless 1440 by 900,
production build, fresh browser context per row, one run per row. Datasets: the app's deterministic synthetic generator (not analyzer output). "4x" rows use CDP CPU throttle 4x on the page; **the throttle does not slow the layout worker** (500 file-level layout 19.8 s unthrottled, 20.8 s at 4x), so 4x layout times are not meaningful and are not used.

**Measurements, browser (default grouped view, the app's own frontier).**

| Files                                    | Items drawn / edges | First node                                                  | Layout (worker) | Pan frames over 33 ms | Zoom frames over 33 ms | Selection p50 / max | Heap         |
| ---------------------------------------- | ------------------- | ----------------------------------------------------------- | --------------- | --------------------- | ---------------------- | ------------------- | ------------ |
| 100 (below the 400 threshold, ungrouped) | 112 / 325           | 1,478 ms (first run of the session, includes a cold server) | 952 ms          | 0 of 53               | 0 of 50                | 29 / 66 ms          | 15 to 21 MiB |
| 500                                      | 38 / 440            | 388 ms                                                      | 251 ms          | 0 of 50               | 0 of 50                | 30 / 53 ms          | 16 to 19 MiB |
| 1,000                                    | 39 / 547            | 394 ms                                                      | 249 ms          | 0 of 50               | 0 of 50                | 27 / 49 ms          | 15 to 30 MiB |
| 5,000                                    | 39 / 739            | 456 ms                                                      | 262 ms          | 0 of 50               | 0 of 50                | 30 / 51 ms          | 30 to 55 MiB |

With 4x CPU throttle: 1,000 files select p50 120 ms, first node 1,098 ms; 5,000 files select p50 23 ms, first node 1,279 ms; at most 1 of 50 frames over 33 ms.

**Measurements, file-level drawing ("Grouping: none", allowed today up to 1,500 modules).**

| Files | Items / edges | Layout (worker) | Pan frames over 33 ms | Zoom frames over 33 ms | Selection p50 / max (1x) | Selection p50 (4x) | Heap after |
| ----- | ------------- | --------------- | --------------------- | ---------------------- | ------------------------ | ------------------ | ---------- |
| 100   | 112 / 325     | 936 ms          | 0                     | 0                      | 30 / 42 ms               | n/a                | 22 MiB     |
| 500   | 526 / 1,665   | **19,849 ms**   | 0                     | 0                      | 83 / 109 ms              | 346 ms             | 87 MiB     |
| 1,000 | 1,046 / 3,412 | **78,040 ms**   | 0 (p95 16.8 ms)       | 1 of 50                | 202 / 237 ms             | 921 ms             | 204 MiB    |

Node, the app's ELK options, main thread (`elk-knee.json`): 100 files 0.87 s, 200 files 3.06 s, 300 files 6.88 s, 400 files 11.9 s, 500 files 18.8 s. Roughly quadratic.
Node data pipeline, no rendering (`pipeline.json`): generate, validate with `ArchmapGraph`, derive visible, group and index: 1,000 files 0.02 s total; 5,000 files 0.08 s; 10,000 files 0.2 s; 25,000 files 0.6 s (payload 41.7 MiB, heap 336 MiB). At 10,000 files the grouped view draws 32 items and at 25,000 files 8 items. Search 0.17 to 0.68 ms.

**What the data says.**

- Rendering and interaction are not the problem. The renderer holds 60 Hz pan and zoom at 1,046 drawn nodes and 3,412 edges on this hardware, and the default view draws at most 39 items at any size from 500 to 25,000 files. B and C solve nothing that is user-visible here.
- The user-visible problems are in **layout of file-level drawing** (3 s at 200 files, 19.8 s at 500, 78 s at 1,000, in a worker so the page stays responsive, but nothing appears) and **selection cost above about 500 drawn nodes** (83 to 202 ms unthrottled, 346 to 921 ms at 4x, because every node re-renders). Both are bounded by drawing fewer items, which is also the design requirement from the Ledger graph study.

**Decision.**

1. **Keep A**: React Flow (`@xyflow/react`) with elkjs in a Web Worker. B and C are not adopted. No new graph library.
2. **Bound file-level drawing** to about 200 drawn nodes (3 s layout in the measurement; the figure is a proposal, tuned in Phase 6) and offer larger sets only as grouped views or as the neighborhood of the selection. Today's `MAX_FILE_LEVEL_NODES` of 1,500 permits a 78 s wait. Any file remains reachable by expanding groups, so no capability is lost.
3. **Reduce selection cost** with overlay layers and memoized nodes (see motion.md), so selection no longer re-renders every node; re-measure in Phase 6. Target in the quality contract.
4. **Evaluate a cheaper layered layout** for the dense case. A measured layered configuration (polyline routing, simple placement, one sweep) lays out 200, 300 and 500 files in 0.25, 0.27 and 0.50 s (12 to 37 times faster) and keeps direction (97 to 99.7 percent of edges point right, the rest are cycle-breaking back edges), but produces drawings 12,000 to 20,000 px wide in 40 to 56 layers on the synthetic generator. Whether that is usable depends on real repository depth, so it is judged on real graphs in Phase 6; it would settle G-UX-05 if it is.
5. Take the elkjs 0.12.2 patch and `@xyflow/react` 13.0.3 after the full suite passes in Phase 5.

**Limits.** One machine, one browser, one run per row; 4x throttle does not affect the worker; no browser measurement above 5,000 files (10,000 and 25,000 are Node pipeline numbers only, rendering was not run because the default view draws a few dozen items and the synthetic route exists only for 100, 500, 1,000 and 5,000); no Firefox or WebKit; 1x pixel density; synthetic graphs are deeper and denser than ARCHMAP's own.
