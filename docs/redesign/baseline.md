# Phase 0 baseline

Base commit `0eeedf8` on `main`, work branch `redesign/v2`, 2026-12-06. Working tree was clean at the start. No product code
has been changed in Phase 0. Everything below was run or read in this session unless marked otherwise.

Environment: Apple M4 (10 cores, 16 GB), macOS (Darwin 27.0.0), Node v24.11.1, pnpm 9.15.9, Chromium 159.0.8154.6 (Playwright 1.65.1).
Docker is not installed: every item that needs the Docker stack is **unverified** (see the end).

## Commands run

Logs are in `evidence/baseline/`. Durations are wall clock and warm (dependency store and Next build cache present).

| Command                                           | Result                                                                | Duration     | Evidence                  |
| ------------------------------------------------- | --------------------------------------------------------------------- | ------------ | ------------------------- |
| `pnpm install --frozen-lockfile`                  | pass, lockfile up to date                                             | 5 s          | `install.txt`             |
| `pnpm format`                                     | pass                                                                  | 3 s          | `format.txt`              |
| `pnpm lint`                                       | pass                                                                  | 1 s          | `lint.txt`                |
| `pnpm typecheck`                                  | pass (root and `@archmap/web`)                                        | 3 s          | `typecheck.txt`           |
| `pnpm test`                                       | 15 files passed, 1 skipped; 208 tests passed, 7 skipped               | 3 s          | `test.txt`                |
| `pnpm --filter @archmap/web build`                | pass; 17 routes (4 dynamic `/analyses/[id]*`, 13 static)              | 8 s (cached) | `web-build.txt`           |
| `pnpm --filter @archmap/web test:e2e`             | 104 passed, 59 skipped (opt-in)                                       | 67 s         | `e2e.txt`                 |
| `PERF=1 pnpm --filter @archmap/web test:e2e perf` | 3 passed                                                              | 11 s         | `perf.txt`, `perf.json`   |
| `pnpm audit --audit-level high`                   | **fail: 25 vulnerabilities (1 critical, 22 high, 1 moderate, 1 low)** | n/a          | `audit.txt`, `audit.json` |
| `pnpm licenses list --prod`                       | listed; see below                                                     | n/a          | `licenses.txt`            |

The pass counts match `docs/status.md` (208 and 7; 104 and 59). The status report's "no known vulnerabilities" line is no longer true:
see finding B-1.

## Findings that change the plan

**B-1 Dependency advisories (new since 2026-11-22).** `pnpm audit` reports advisories that were not present when `docs/status.md`
was written. Grouped by package:

| Package       | Installed | Severity                         | Fixed in                | Where it is used                                                                                             |
| ------------- | --------- | -------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `tar`         | 7.5.23    | 20 advisories, high and moderate | 8.0.0 (one needs 8.0.2) | `packages/hosted` via `apps/api` and `apps/worker`: **extracts untrusted repository archives in production** |
| `cross-spawn` | 7.0.6     | 1 critical, 2 high               | 7.1.0 and 7.1.1         | dev only (ESLint); advisories concern Windows batch-file spawning                                            |
| `minimatch`   | 11.0.x    | low                              | 11.0.10                 | tooling                                                                                                      |

The `tar` advisories include symlink containment bypass and archive resource exhaustion. `tar` is the library the hosted pipeline
uses to unpack public GitHub archives, so this touches a security boundary (ADR-0005). It is a backend dependency change, which the
prompt allows only to close a ledger gap with tests. It needs the major bump to 8.x, so it is recorded as gap G-SEC-01 and scheduled
for P9 with the adversarial archive tests re-run. Whether the pipeline's own entry filtering already prevents each advisory has not
been assessed: that is unverified, and the advisory text is not treated as proof either way.

**B-2 Licenses.** Production dependency licenses: MIT 119, Apache-2.0 35, ISC 15, BlueOak-1.0.0 6, BSD-3-Clause 5, 0BSD 1,
CC-BY-4.0 1 (`caniuse-lite`, data), `EPL-2.0 OR GPL-3.0-or-later` 1 (`elkjs`, dual: the EPL-2.0 option applies and is the existing
choice), `LGPL-3.0-or-later` 1 (`@img/sharp-libvips-darwin-arm64`, an optional platform binary pulled by Next image optimization, not
bundled into the app). None is new. Each needs a line in `THIRD_PARTY_NOTICES.md` (P12).

**B-3 Packages the repo does not have.** `packages/ui` is named in `CLAUDE.md` and does not exist. No other package consumes web
components, so the prompt's rule applies: correct `CLAUDE.md` (P12) rather than create it.

## Lab measurements (production build, this machine)

Method and script: `tools/measure.mjs`, cold browser context per route, `reducedMotion: reduce`, demo data only (no API). Raw:
`evidence/baseline/lab-metrics.json`. These are lab proxies, not field Core Web Vitals and not Lighthouse scores. Network
throttling and 4x CPU slowdown are applied through the Chrome DevTools Protocol on the "mobile-mid" profile (390x844, 1.6 Mbps, 150 ms RTT).
One run per cell: values vary between runs and the mobile profile has not been repeated, so treat differences under about 30 percent as noise.

| Route                             | Desktop LCP | Mobile-mid LCP | CLS desktop / mobile-mid | DOM nodes |
| --------------------------------- | ----------- | -------------- | ------------------------ | --------- |
| `/`                               | 132 ms      | 824 ms         | 0 / 0.0002               | 1,606     |
| `/demo`                           | 120 ms      | 2,936 ms       | 0 / 0                    | 1,113     |
| `/import`                         | 52 ms       | 840 ms         | 0.0132 / 0.0789          | 230       |
| `/analyses/demo-archmap`          | 128 ms      | 804 ms         | 0 / 0                    | 1,134     |
| `/analyses/demo-archmap/insights` | 120 ms      | 2,528 ms       | 0 / 0                    | 588       |
| `/analyses/demo-archmap/report`   | 112 ms      | 2,544 ms       | 0 / 0                    | 302       |
| `/analyses/demo-synthetic-1000`   | 124 ms      | 2,816 ms       | 0 / 0                    | 2,789     |
| `/docs`                           | 52 ms       | 840 ms         | 0 / 0.0006               | 179       |
| `/privacy`                        | 52 ms       | 828 ms         | 0 / 0.0014               | 158       |

Long tasks over 50 ms summed to 0 ms on desktop and 3 to 10 ms on mobile-mid. The mobile-mid `/import` CLS (0.0789) is the largest value
observed and is below the 0.1 target; its cause (probably the `/health/ready` advisory arriving after first paint) is not confirmed.
The 2.5 to 2.9 s mobile-mid LCP on the workspace, insights and report routes is above the spec's 2.5 s LCP target in this lab profile.
Whether real users see it is unknown: this is the number the redesign must improve or explain.

### JavaScript shipped per route

Deterministic method (`evidence/baseline/js-by-route.json`): sum of the same-origin `<script src>` files in each route's server HTML,
gzip level 6. Lazily loaded chunks (the ELK layout worker, route prefetch) are excluded, so the workspace number is a lower bound.

| Route                                                     | Decoded (KiB) | Gzip (KiB) |
| --------------------------------------------------------- | ------------- | ---------- |
| `/privacy`, `/security`                                   | 576           | 178        |
| `/docs`                                                   | 578           | 178        |
| `/`                                                       | 693           | 217        |
| `/import`                                                 | 707           | 217        |
| `/analyses/demo-archmap/insights`                         | 757           | 233        |
| `/analyses/demo-archmap/report`                           | 774           | 239        |
| `/demo`                                                   | 1,030         | 327        |
| `/analyses/demo-archmap`, `/analyses/demo-synthetic-1000` | 1,059         | 337        |

A route with no interactive content (`/privacy`) ships about 178 KiB gzip of JavaScript. This is the floor set by the framework and the
shared layout (navigation, toast provider). It is the first budget the redesign can attack.

### Graph benchmarks

`perf.json` (this run): indexed search over the 1,000-module graph, 60 samples: cold first query 43.1 ms, p50 33.3 ms, p95 34.7 ms
(target at or below 150 ms; documented 33.8 ms). The two grouped-rendering tests (1,000 and 5,000 modules) passed their assertions; the
test does not record timings in `perf.json`, so the 1.0 s and 45 MB figures in `docs/benchmarks/web.md` are **not re-measured** here.
Nothing above 5,000 nodes has been measured (planned for P4).

## Visual baseline

196 screenshots (18 routes and 10 states at 360, 390, 430, 768, 1024, 1440 and 1920 px, reduced motion, tour dismissed, JPEG quality 72),
produced by `tools/capture.mjs`, listed in `before/manifest.json`. **Committed: 390 and 1440 px only**, to keep the repository small (about
10 MB); the other five widths are regenerated with
`node docs/redesign/tools/capture.mjs http://localhost:3000 docs/redesign/before`.
No capture showed page-level horizontal overflow (`horizontalOverflowPx` is 0 in all 196 entries).

Critique from viewing `home-390`, `analysis-graph-1440`, `analysis-graph-cycle-1440` and `analysis-graph-390` (other captures not yet reviewed
one by one; that review is part of P10):

- Workspace chrome: the canvas starts at about 247 px from the top at 1440x900 (site header, analysis title and status, tab row, then a
  toolbar). Confirms the roughly 245 px baseline claim. Target for the redesign is set in the quality contract.
- Graph legibility: node labels render at roughly 5 to 7 px in the ARCHMAP sample (26 modules, 47 edges). The drawing is about 590 px wide in
  a 775 px canvas, with large empty margins above and below. The four-node cycle sample floats small in the middle of the canvas. Evidence
  one gesture away works (the inspector lists the three statements for the selected cycle).
- Toolbar: Graph, List, Fit, Reset, Export SVG carry equal visual weight; the two panel toggles and full screen sit apart without labels.
- Mobile workspace: the title collapses to "AR..." beside the Share, Export and Help buttons (a defect at 390 px). The list is the first view,
  which matches the intended mobile design. About 215 px of header, status and tabs sit above the list toolbar.
- Landing at 390 px is 14,211 px tall: a long stack of same-rhythm sections.
- Brand: white surfaces, blue accent, small rounded cards and a generic header. It reads as a competent but conventional developer-tool template.

## Not run or not possible

| Item                                                       | Status     | Reason                                                                                                                     |
| ---------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| `ARCHMAP_IT=1 pnpm vitest run tests/integration`           | unverified | Docker is not installed on this machine                                                                                    |
| Local Docker stack, worker-kill and database outage drills | unverified | same                                                                                                                       |
| Firefox and WebKit E2E                                     | not run    | existing config has a Chromium project only; Firefox and WebKit browsers are installed locally, so this can be added in P5 |
| Real GitHub import through the UI                          | not run    | planned for P8; needs network and the API stack                                                                            |
| Screen reader, real devices, field data                    | not run    | need a person or real infrastructure                                                                                       |

## Documentation drift found

| Document                                    | Claim                                                       | Reality                                              |
| ------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------- |
| `docs/architecture/overview.md`             | `apps/web` is "Planned (not built)"; API and worker planned | `apps/web`, `apps/api`, `apps/worker` exist and ship |
| `docs/requirements/traceability.md` WEB-001 | implementation `apps/web/src/app/demo`                      | route is `apps/web/src/app/(app)/demo`               |
| `CLAUDE.md`                                 | frontend owned by `packages/ui`                             | package does not exist                               |
| `docs/status.md`                            | `pnpm audit --audit-level high`: no known vulnerabilities   | 25 vulnerabilities today (B-1)                       |

More drift is expected and is tracked in the gap ledger as it is found.
