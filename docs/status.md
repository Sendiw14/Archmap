# Development status and release-readiness report

_Rewritten 2026-12-06 at the end of the redesign (branch `redesign/v2`, base commit `0eeedf8`, nothing pushed). Format follows spec §23. Status words are used as the prompt defines them: implemented, tested, verified, partially verified, unverified, incomplete, blocked, deferred, not applicable. "Verified" means an executed test or a recorded run. The audit behind this report is [final-audit.md](redesign/final-audit.md); per-phase detail is in [redesign/phase-reports](redesign/phase-reports); the handoff file is [redesign/STATE.md](redesign/STATE.md)._

## 19. Verdict

**Release candidate, verified locally.** Not production-ready: there is no deployment, no field performance data, no screen-reader session, no independent verifier, and live GitHub imports have not run. On 2026-12-06 and 2026-12-07 the integration tests, API-level drills, web image build, deployment smoke and one UI import run (fixtures source) did run locally; see `docs/redesign/evidence/p12/docker-layers.md`. The absence of defects found is not proof there are none.

## 1. Implementation summary

ARCHMAP v1.0 (analyzer, CLI, hosted API and worker, web app) existed at the base commit. The redesign on `redesign/v2` (49 commits, about 400 files) replaced the web design with the Ledger direction the owner chose, rebuilt the workspace for legible large graphs and phones, hardened security and operations (P9), and ran a verification and fix loop (P10, P11). Analyzer output is unchanged: the 19 golden fixtures did not change.

## 2. Repository structure

`packages/` analyzer, compiler-adapter, contracts, graph-core, graph-schema, hosted. `apps/` cli, api, worker, web (Next 16). `fixtures/` 19 golden fixtures. `infrastructure/` compose, Dockerfiles, egress artifacts. `tests/` integration, performance, security. `docs/` spec, ADRs 0001 to 0014, design, architecture, security, benchmarks, a11y, redesign (evidence, phase reports, audit). There is no `packages/ui`; UI primitives are in `apps/web/src/components/ui`.

## 3. Architecture decisions

ADR-0001 to ADR-0005 (v1), ADR-0006 Ledger direction (owner chose B), ADR-0007 palette and fonts, 0008 graph renderer (React Flow with ELK), 0009 animation, 0010 CSP, 0011 versions, state, data, icons (amended in P12), 0012 CLI wall-clock timeout, 0013 pathological file handling, 0014 dense overview packing. ADR-0012 to ADR-0014 await owner acceptance.

## 4. Feature matrix

| Feature                                                              | Status             | Evidence                                                                           |
| -------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------- |
| Static analysis: resolution, evidence per edge, runtime vs type-only | verified           | 19 golden fixtures, real-package benchmark                                         |
| Cycles, hotspots, impact, package aggregation                        | verified           | `packages/graph-core` tests                                                        |
| CLI `analyze`, JSON and Markdown, `--reproducible`, `--timeout`      | verified           | CLI tests, byte-identical packaged build                                           |
| Hosted import, queue, worker, share link, delete, retention          | partially verified | API, pipeline, contract tests and mocked E2E; real-stack runs date from 2026-11-22 |
| Workspace graph, ledger, search, inspector, groups, deep links       | verified           | E2E in three engines                                                               |
| Insights, files, report, exports (JSON, Markdown, SVG)               | verified           | E2E, unit tests                                                                    |
| Dense large-graph overview (grid, edges on demand)                   | verified           | unit and E2E (24 groups in view at 1440 by 900)                                    |
| Marketing site, docs, privacy, security                              | partially verified | axe, E2E, written review; text not machine-checked                                 |
| Arrow-key edge following, minimap, path tracing                      | deferred           | audit F-06                                                                         |
| Sitemap, social images                                               | incomplete         | audit F-08                                                                         |
| Original icon set                                                    | deferred           | audit F-07                                                                         |

## 5. Route inventory

Pages: `/`, `/demo`, `/import`, `/docs`, `/docs/getting-started`, `/docs/cli`, `/docs/analysis-coverage`, `/docs/architecture`, `/docs/troubleshooting`, `/privacy`, `/security`, `/analyses/[id]`, `/analyses/[id]/insights`, `/analyses/[id]/files`, `/analyses/[id]/report` (plus the component gallery, built only with `ARCHMAP_GALLERY=1`). API: `POST /v1/analyses`, `GET` and `DELETE /v1/analyses/{id}`, `GET /v1/analyses/{id}/graph`, `/findings`, `/report`, `POST /v1/analyses/{id}/cancel`, `GET /health/live`, `/health/ready`. All pages and states are covered by axe and E2E.

## 6. Installed dependency versions

Node 24.11.1 (22.18 or newer required), pnpm 9.15.9, TypeScript 6.0.3, ts-morph 28.0.0 (analyzer stays on the TypeScript 6 line), Next 16.4.6, React 19.3.1, @xyflow/react 13.0.3, elkjs 0.12.2, Tailwind 4.3.5, lucide-react 1.77.0, motion 14.14.0 (unused), zod 4.6.7, Fastify 5.12.8, drizzle-orm 0.45.4, pg 8.23.1, BullMQ 6.7.8, ioredis 6.0.0, tar 8.1.3, Vitest 5.1.1, Playwright 1.65.1, @axe-core/playwright 4.14.0, esbuild 0.28.2, ESLint 10.15.0, Prettier 3.10.1.

## 7. Model and task ownership

Backend, analyzer, CLI, infrastructure: Opus. `apps/web` and `docs/design`: Sonnet (High). Whether Ultracode was enabled cannot be verified from inside a session. Ownership is role guidance.

## 8. Test execution report (executed 2026-12-06)

| Layer                             | Result                                                                                                                                         |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| format, lint, typecheck           | pass                                                                                                                                           |
| Unit and golden (`pnpm test`)     | 267 passed, 7 skipped (need infrastructure)                                                                                                    |
| E2E, Chromium, Firefox, WebKit    | **E2E**                                                                                                                                        |
| Bundle budget (`check:bundle`)    | pass                                                                                                                                           |
| `pnpm audit --audit-level high`   | no known vulnerabilities                                                                                                                       |
| Integration, outage drills, smoke | run 2026-12-06 and 2026-12-07: 7 integration tests passed; drills, web image, smoke and UI import run recorded in `docs/redesign/evidence/p12` |
| CI                                | not run on this branch; last remote run 2026-11-22 passed all 12 jobs                                                                          |

## 9. Analyzer correctness

19 golden fixtures with hand-written `expected.json`, unchanged by the redesign; output is byte-identical under `--reproducible`. Limits (what is not analyzed) are in `docs/architecture/analysis-coverage.md`. P9 added handling for files nested too deeply to parse (ADR-0013) and a CLI timeout (ADR-0012); both change behavior only for pathological input and await acceptance.

## 10. Security review

Fixed in P9 with regression tests: Markdown report injection (escaping), archive symlink plant, hosted configuration validation, the CSP eval error in Firefox, tar advisories. Verified: boundary tests in `tests/security`, hostile-name tests, sanitised SVG export, no analytics. CSP keeps `unsafe-inline` for scripts (ADR-0010, measured). Not done: egress isolation was prepared (`infrastructure/egress`) and never applied; a single file has no hard parse bound (audit F-15); SVG sanitiser fuzzing; SBOM.

## 11. Accessibility findings

axe reports no serious or critical violations on 19 routes and states in three engines. Also automated: reflow at 320 px, text spacing, forced colors, keyboard traversal (WebKit tab traversal skipped), a reduced-motion rerun of the full suite. **Not done:** any screen reader (VoiceOver, NVDA), real devices, prefers-contrast, arrow-key edge following. The manual plan is `docs/a11y/manual-test-plan.md`; no person has run it. This does not support a claim of full accessibility.

## 12. Performance benchmark results (lab, Apple M4, not field data)

Analyzer: 5,000 synthetic files in 0.5 s; `@aws-sdk/client-s3` (439 files, 4,570 edges) in 229 ms. Web: indexed search p95 34 ms at 1,000 nodes; 5,000-node grouped first render 1.0 s; 1.1 MB heap growth over 50 cycles. Mobile-mid lab profile (4x CPU, 1.6 Mbps, 150 ms): `/demo` LCP 0.8 s after P11, insights 2.49 s and report 2.48 s, CLS under 0.02 on the routes tested. The P10 figure of 2.79 s for the 1,000-file graph did not reproduce in P11 and its script is gone. Landing page: 14,211 px to 11,224 px at 390 px. See `docs/benchmarks` and `docs/redesign/evidence`.

## 13. Deployment status

**Blocked.** No hosting, DNS, TLS, credentials or paid services exist or were approved. The web image builds and passes a local smoke test; the egress policy is prepared and untested. Owner actions: choose hosting, set secrets, apply the egress policy and run `verify-egress.sh`, deploy and run the smoke test, set `NEXT_PUBLIC_SITE_URL`. Checklist: `docs/release-checklist.md`.

## 14. Documentation status

README (numbers and hero updated), CHANGELOG, CONTRIBUTING, SECURITY, release checklist, operations and deployment guides, THIRD_PARTY_NOTICES, 14 ADRs, API document, this report, before-after report. Link check on 2026-12-06 found no broken relative link in tracked Markdown files. `docs/design/screenshots` was regenerated.

## 15. Unimplemented and deferred

Deferred: keyboard edge following, minimap, path tracing (F-06); original icon set (F-07); visual-regression baselines and CI job (F-14); register evidence checker (RDX-008). Incomplete: sitemap and social images (F-08); written edge-case matrix (F-04).

## 16. Outstanding bugs

None known beyond the findings: Firefox axe crash about 1 in 140 runs (F-11); the privacy and security pages keep the old structure (F-09); the landing page is long on phones.

## 17. Remaining risks

Hosted paths ran on a real local stack only with the fixtures source after P9; live GitHub imports and the egress policy were not exercised (F-13). The web image built only after two latent defects were fixed (empty web sources in the build context; corepack write in a read-only container), so the image path had never worked before 2026-12-07. No field data (F-10). A hostile file can occupy a worker up to its job limit (F-15). Quotas key on client IP behind shared NAT. Management cookies are bearer capabilities. `archmap.json` demo data is a pinned snapshot. The audit and verification were done by the builder (F-03).

## 18. Recommended next iteration

1. Run live GitHub imports (real network egress) and observe the UI during the outage drills.
2. Run the independent verifier in a fresh session; run the manual accessibility plan with a screen reader.
3. Push, let CI run, fix what it finds.
4. Write the edge-case matrix; add sitemap and social images; decide on arrow-key edge following.
5. Deploy, collect field Core Web Vitals.

## Before and after

Evidence: [redesign/before-after.md](redesign/before-after.md) (56 side-by-side sheets) and `docs/redesign/before/`.

| Measure                                | Base (P0)                           | Now                                               |
| -------------------------------------- | ----------------------------------- | ------------------------------------------------- |
| Workspace canvas top at 1440 by 900    | about 247 px                        | at most 112 px (125 px on `/demo`, banner)        |
| Large graph (1,000 files) first screen | whole graph, labels about 5 to 7 px | 24 groups fully in view, labels at least 11 px    |
| Mobile workspace header                | title cut to "AR...", about 230 px  | full title, one row of actions, under 180 px      |
| Landing page at 390 px                 | 14,211 px                           | 11,224 px                                         |
| Mobile CLS on workspace and import     | 0                                   | under 0.02 (0.047 and 0.079 at P10, fixed in P11) |
| Mobile LCP on `/demo` (lab)            | 2.89 s at P10                       | 0.8 s                                             |
| Unit and E2E tests                     | 208 unit, 104 E2E                   | 267 unit, **E2ECOUNT** E2E across three engines   |

## Owner decisions needed

1. Accept or change ADR-0012 (CLI timeout), ADR-0013 (pathological files), ADR-0014 (dense overview packing).
2. Say whether to run live GitHub imports (real network egress), and whether to stop the Docker stack (`docker compose -f infrastructure/docker-compose.yml down`, `colima stop`).
3. Choose a fresh session as the independent verifier (RDX-075) and a person to run the screen-reader plan.
4. Review the LGPL libvips and EPL elkjs licences; decide whether to remove the unused `motion` dependency (lockfile change).
5. D3 and D8: whether to restyle Privacy, Security and Docs, and whether to cut landing sections.
6. Push, open a pull request, merge, deploy, choose hosting and the npm package name. None of these was done or approved.
