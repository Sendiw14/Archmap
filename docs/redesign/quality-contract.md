# Quality contract (RDX-090)

Status: **draft; Phase 4 filled the unset targets below from measurements (ADR-0007, ADR-0008). Final once the owner has seen it, before Phase 5 starts.** Every target below is one of: _baseline_ (copied from a Phase 0 measurement, not to be regressed), _requirement_ (from the WCAG or the prompt), or _proposal_ (my judgment, flagged, with its basis).
A target is never set without a measurement behind it, because a target the hardware cannot meet is invented; any later change is disclosed. If a target is later missed or moved, the change is disclosed in the phase report and the final report, never silently relaxed.
Evidence for baselines: [baseline.md](baseline.md) and `evidence/baseline/`. Measurement method: `tools/measure.mjs` (CDP CPU throttle 4x, 1.6 Mbps, 150 ms RTT, "mobile-mid"; one laptop, Chromium 159).

## 1. Browsers and devices

| Target                                     | Status                                                                                                                                               |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chromium (current)                         | Verified in the baseline: 104 E2E pass.                                                                                                              |
| Firefox and WebKit (current)               | Installed locally, not run. Added to the E2E config in Phase 5. A browser that cannot be run is reported as unverified, not assumed.                 |
| Real iOS Safari and Android Chrome devices | Not available to me. Emulated viewport and touch only; reported as emulation. Real-device verification is an owner task.                             |
| Screen readers (VoiceOver, NVDA)           | Not available to me. Automated axe and keyboard tests only; a manual pass is an open item for the owner.                                             |
| No JavaScript                              | Marketing, docs and report content readable; the workspace shows the ledger as server-rendered text where the data is available (spec 9.5 fallback). |

## 2. Widths and zoom (requirement)

Layouts are designed and tested at 360, 390, 430, 768, 1024, 1440 and 1920 px. Also checked: 320 px reflow (WCAG 1.4.10), 200 and 400 percent zoom, landscape phones, safe areas, ultrawide (2560 px and wider capped by `--container-wide`).
No page-level horizontal scroll at any width (existing `responsive.spec.ts`, kept); scrollable regions (tables, code, the canvas) are exempt and are keyboard focusable and labelled.

## 3. Accessibility (requirement)

WCAG 2.2 AA. Text 4.5:1, large text and graphics and control boundaries 3:1, on every surface and in every theme. Target size at least 24 by 24 px for every pointer target (WCAG 2.5.8), 44 px for primary mobile controls (proposal, basis: platform guidance).
Focus visible and not obscured (2.4.11), no drag-only interaction (2.5.7), consistent help, redundant entry avoided, accessible authentication not applicable (no accounts).
Graph: every node focusable with an accessible name carrying kind, package and counts; one polite live region; for every drawn edge a keyboard-reachable ledger row with the same evidence (parity test); highlight never color-only.
axe (A and AA, 2.0 to 2.2 rule sets) on every route and key state fails the build on serious or critical violations (existing, kept). Forced-colors and `prefers-contrast: more` are checked in Phase 5 (not covered today).

## 4. Graph legibility (requirement, from the Phase 3 prototype)

- Every graph label is **at least 11 px as rendered** at default zoom. Measured in the prototype on 1x only: smallest rendered text 11.0 px, names 11.9 px (card text 13 and 12 px, zoom floor 0.917). 2x displays are _not yet measured_; the test runs at device scale factors 1 and 2 in Phase 6.
- Default zoom is the larger of fit-all and the 0.917 floor; the viewport frames the first finding or selection.
- Left-to-right importer to imported direction preserved at every drawn size, or the UI says plainly why not (G-UX-05).
- Above the aggregation threshold (400 file nodes, existing) edges are drawn on demand; the ledger is the primary path for exact work.

## 5. Performance

| Metric                                                                | Baseline (measured)                                                                                               | Target                                                                                                                                                                    | Status                                           |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Indexed search p95 at 1,000 nodes                                     | 33.8 ms (34.7 ms in the baseline run)                                                                             | at most 150 ms (existing guardrail), do not regress                                                                                                                       | baseline                                         |
| 5,000-node grouped graph first render and heap                        | about 1.0 s and 45 MB                                                                                             | do not regress                                                                                                                                                            | baseline                                         |
| JS shipped per route (gzip)                                           | `/docs` 178 KiB, `/` 217, insights 233, report 239, demo 327, workspace 337                                       | no route more than 5 percent above its baseline without an ADR naming the cost and what it buys                                                                           | proposal (5 percent is judgment)                 |
| Mobile-mid LCP, static routes (`/`, `/import`, `/docs`, `/privacy`)   | 824 to 840 ms                                                                                                     | no more than baseline plus 10 percent                                                                                                                                     | proposal                                         |
| Mobile-mid LCP, workspace, demo, insights, report                     | 2,528 to 2,936 ms                                                                                                 | 2,500 ms or better is the goal (the "good" LCP threshold); unproven. If the P4 spike cannot reach it, the best measured value becomes the target and the gap is disclosed | proposal, unproven                               |
| CLS                                                                   | at most 0.079 (import, mobile-mid)                                                                                | 0.1 or better on every route, fonts included                                                                                                                              | requirement (CWV good)                           |
| Workspace chrome at 1440 by 900                                       | about 247 px above the canvas                                                                                     | 112 px or less (what the prototype assumed); measured in Phase 6                                                                                                          | proposal                                         |
| Pan and zoom frame time, default drawn size (at most about 400 items) | 0 of 50 frames over 33 ms at 1,046 drawn nodes (p95 16.8 ms), 1x CPU, Chromium; at most 1 of 50 on the 4x profile | at most 1 frame in 50 over 33 ms per interaction on the desktop profile; p95 at or under 20 ms                                                                            | proposal from ADR-0008                           |
| Selection latency (click to two animation frames)                     | p50 27 to 30 ms at 39 items; 83 to 202 ms at 526 to 1,046 file-level nodes; 346 to 921 ms at 4x                   | p95 at or under 100 ms on the desktop profile at every size the UI draws; at or under 200 ms on the 4x profile                                                            | proposal, currently missed above about 500 nodes |
| Layout time after a user action                                       | grouped views 249 to 262 ms; file-level 0.87 s (100), 3.06 s (200), 19.8 s (500), 78 s (1,000)                    | at most 3 s; file-level drawing capped at about 200 drawn nodes unless a faster layout is adopted                                                                         | proposal; cap is tuned in Phase 6                |
| Largest size tested                                                   | browser: 5,000 files (synthetic); Node pipeline: 25,000 files                                                     | state the largest size actually tested and the limit observed in the final report; do not claim more                                                                      | requirement                                      |
| Preloaded font bytes (latin)                                          | 122,584 B (Inter, JetBrains Mono, Sora)                                                                           | at most 125,000 B; chosen set is 112,660 B (Newsreader 500 replaces Sora)                                                                                                 | proposal, ADR-0007                               |
| Font layout shift                                                     | not isolated in the baseline                                                                                      | at most 0.1 in the real app (isolated test: 0.0008 with the size-adjusted fallback); no render-blocking font request                                                      | requirement, re-measured in Phase 5              |

Field data does not exist and is not claimed; lab numbers are labelled as lab numbers on this machine.

### Phase 6 measured results

Lab, Apple M4, Chromium 159.0.8154.6, production build, one run per row. Sources: `docs/redesign/evidence/p6/renderer.json`, `perf.json`; assertions in `apps/web/e2e/workspace-p6.spec.ts`, `fit.test.ts`, `workspace.test.ts`.

| Target                         | Measured in Phase 6                                                                                                                        | Against target                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| Workspace chrome, 1440 by 900  | at most 112 px on analysis routes (asserted); 125 px on `/demo` (banner is never hidden); 105 px toolbar row above the canvas at 1280 wide | met on analysis routes; not met on `/demo`     |
| Minimum rendered label         | 11 px floor in the default framing (asserted at file level)                                                                                | met at 1x; 2x density not run                  |
| Selection latency              | 1,000 files file level: p50 30.6 ms, max 120.9 ms (1x); p50 33.5 ms, max 362.9 ms (4x); 8 visible nodes per row                            | p50 well inside; p95 not claimed (8 samples)   |
| Layout after a user action     | 2.9 s at 1,046 file-level nodes; 0.24 to 0.64 s for grouped expands                                                                        | met up to 1,100 file-level nodes; cap in place |
| Pan and zoom                   | 0 of 50 frames over 33 ms in every row, including 4x                                                                                       | met                                            |
| Indexed search p95, 1,000      | 34.2 ms                                                                                                                                    | met                                            |
| 5,000 grouped first render     | 1,001 ms, heap 33.5 MB                                                                                                                     | not regressed (baseline about 1.0 s, 45 MB)    |
| Preloaded fonts, CLS, route JS | not re-measured in Phase 6                                                                                                                 | last measured in Phase 5                       |

## 6. Security and privacy requirements (requirement)

Unchanged by the redesign: analyzer never reads outside the root, never follows symlinks, never executes repository code; same-origin API only; SameSite=Strict HttpOnly management cookie; `canManage` flag in sessionStorage only; sanitized SVG export;
CSP and security headers as in the behavior contract; no credentials in URLs; no third-party scripts or requests; `/analyses/*` noindex. New fonts are self-hosted (no runtime request to a font CDN). The `tar` advisories (G-SEC-01) are fixed in Phase 9 before any release candidate.

## 7. Test layers

1. Unit (Vitest): analyzer, graph-core, contracts, web libs and component behavior. 2. Golden fixtures: byte-identical `--reproducible` output. 3. Contrast test over tokens (extended). 4. Playwright E2E on Chromium, then Firefox and WebKit. 5. axe on every route and state.
2. Keyboard flow tests for tree, list, graph navigation, dialogs, shortcuts. 7. Responsive overflow test at the seven widths. 8. Visual capture at seven widths with committed evidence; a pixel-diff baseline is added in Phase 5 once the gallery exists.
3. Performance specs (existing `PERF=1` gate) plus the lab profile script. 10. Integration against Postgres, Redis and S3-compatible storage (`ARCHMAP_IT=1`): **not runnable here (no Docker)**, reported as unverified.

## 8. Creative review dimensions

Each major screen is scored 1 to 5 on the Phase 2 rubric (originality, product truth, graph and evidence legibility, typographic craft, composition and hierarchy, motion meaning, accessibility, performance, responsive behavior, restraint), with vetoes on graph and evidence legibility and on accessibility. A screen below 3 on a veto dimension is not done.
Plus the reject-list review (direction.md): logo-removal test, graph-removal test, every decorative element names the information it carries.

## 9. What would make the strongest honest verdict

"Release candidate, verified locally" requires: all test layers that can run here green, the `tar` fix landed, the gaps in the ledger closed or disclosed, and a final report listing what was not verified (real devices, screen readers, Docker integration, field data, hosted deployment).
