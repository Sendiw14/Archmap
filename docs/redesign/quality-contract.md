# Quality contract (RDX-090)

Status: **draft for Phase 3, to be finalised before Phase 5 starts.** Every target below is one of: _baseline_ (copied from a Phase 0 measurement, not to be regressed), _requirement_ (from the WCAG or the prompt), or _proposal_ (my judgment, flagged, with its basis).
Anything marked _unset_ is intentionally not given a number until it is measured in Phase 4 or 6, because a target the hardware cannot meet is invented. If a target is later missed or moved, the change is disclosed in the phase report and the final report, never silently relaxed.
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

| Metric                                                                            | Baseline (measured)                                                         | Target                                                                                                                                                                    | Status                           |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Indexed search p95 at 1,000 nodes                                                 | 33.8 ms (34.7 ms in the baseline run)                                       | at most 150 ms (existing guardrail), do not regress                                                                                                                       | baseline                         |
| 5,000-node grouped graph first render and heap                                    | about 1.0 s and 45 MB                                                       | do not regress                                                                                                                                                            | baseline                         |
| JS shipped per route (gzip)                                                       | `/docs` 178 KiB, `/` 217, insights 233, report 239, demo 327, workspace 337 | no route more than 5 percent above its baseline without an ADR naming the cost and what it buys                                                                           | proposal (5 percent is judgment) |
| Mobile-mid LCP, static routes (`/`, `/import`, `/docs`, `/privacy`)               | 824 to 840 ms                                                               | no more than baseline plus 10 percent                                                                                                                                     | proposal                         |
| Mobile-mid LCP, workspace, demo, insights, report                                 | 2,528 to 2,936 ms                                                           | 2,500 ms or better is the goal (the "good" LCP threshold); unproven. If the P4 spike cannot reach it, the best measured value becomes the target and the gap is disclosed | proposal, unproven               |
| CLS                                                                               | at most 0.079 (import, mobile-mid)                                          | 0.1 or better on every route, fonts included                                                                                                                              | requirement (CWV good)           |
| Workspace chrome at 1440 by 900                                                   | about 247 px above the canvas                                               | 112 px or less (what the prototype assumed); measured in Phase 6                                                                                                          | proposal                         |
| Pan and zoom frame time, selection latency, layout time, memory above 5,000 nodes | not yet measured                                                            | **unset** until the P4 spike; written here before Phase 5                                                                                                                 | unset                            |
| Fonts                                                                             | three families via `next/font`                                              | total font bytes and layout shift measured in the P4 font spike; no render-blocking font request                                                                          | unset                            |

Field data does not exist and is not claimed; lab numbers are labelled as lab numbers on this machine.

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
