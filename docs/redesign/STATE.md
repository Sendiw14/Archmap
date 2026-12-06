# Redesign state (handoff file)

Read this first in every session. Master prompt: `ARCHMAP Master Prompt Redesign, Engineer and Release-Prepare.pdf` (owner's Downloads folder, dated
2026-12-06, 39 pages). Branch `redesign/v2` from base commit `0eeedf8`. Updated at the end of each phase.

## Current phase

**P0 to P8 complete; P9 (hardening) done as far as the repository allows, see [p9](phase-reports/p9.md); P10 (verification sweep) partly run, see [p10](phase-reports/p10.md); P11 (fix loop) done for D1, D2, D4, D5, D8 (small) and D6 in part; D3 left on purpose, see [p11](phase-reports/p11.md); **P12 (release preparation and final audit) done: verdict release candidate, verified locally**, see [p12](phase-reports/p12.md), [final-audit](final-audit.md) and `docs/status.md` (reports: [p3](phase-reports/p3.md), [p4](phase-reports/p4.md), [p5](phase-reports/p5.md), [p6](phase-reports/p6.md), [p7](phase-reports/p7.md), [p8](phase-reports/p8.md)). Gate G2 answered 2026-12-06: owner chose B (Ledger), ADR-0006 accepted with Amendment 1. The work stops here until the owner decides the items listed in `docs/status.md`.**

## What exists

| Deliverable                                           | Path                                                                                                                              | State                                               |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Baseline, measurements, critique, drift list          | `docs/redesign/baseline.md`, `docs/redesign/evidence/baseline/`                                                                   | done                                                |
| Behavior contract                                     | `docs/redesign/behavior-contract.md`                                                                                              | done, needs P5 tests                                |
| Before-screenshots, 196 at seven widths               | `docs/redesign/before/` (390 and 1440 px committed)                                                                               | done                                                |
| Capture and measurement tools                         | `docs/redesign/tools/capture.mjs`, `measure.mjs`                                                                                  | done, reusable for after-evidence                   |
| RDX register (RDX-001 to RDX-090)                     | `docs/requirements/traceability.md`, section "Redesign requirements"                                                              | done                                                |
| Gap ledger                                            | `docs/redesign/gap-ledger.md`                                                                                                     | done                                                |
| Spec and prompt section maps                          | `docs/redesign/spec-map.md`                                                                                                       | done                                                |
| Creative brief, research (10 sources), concepts       | `docs/redesign/creative-brief.md`, `concepts.md`, `concepts/`                                                                     | done                                                |
| Graph-view condition result                           | `docs/redesign/graph-view-condition.md`, `concepts/graph-*.mjs`                                                                   | done, 1x only                                       |
| Direction, system, motion, surfaces, tokens           | `docs/design/direction.md`, `system.md`, `motion.md`, `surfaces.md`, `tokens.css`                                                 | tokens built in P5; rest proposed                   |
| Tokens, fonts, primitives, gallery (P5)               | `apps/web/src/app/globals.css`, `components/ui/`, `components/gallery/`, `e2e/gallery.spec.ts`                                    | built, tested                                       |
| Workspace (P6)                                        | `apps/web/src/components/workspace/`, `apps/web/src/lib/graph/fit.ts`, `e2e/workspace-p6.spec.ts`                                 | built, tested; evidence in `evidence/p6/`           |
| Landing, docs chrome, statement block (P7)            | `apps/web/src/app/(site)/page.tsx`, `components/ui/statement-block.tsx`, `components/marketing/reveal.tsx`, `e2e/landing.spec.ts` | built, tested; evidence in `evidence/p7/`, `after/` |
| Quality contract                                      | `docs/redesign/quality-contract.md`                                                                                               | targets set; P6 results added                       |
| Spikes (renderer, animation, fonts, CSP) and evidence | `docs/redesign/spikes/`, `docs/redesign/evidence/p4/`, ADR-0007 to 0011                                                           | done; rerunnable                                    |
| Contrast checker for proposed tokens                  | `docs/redesign/tools/contrast-check.mjs`                                                                                          | 90 checks, 0 failing                                |

## Decisions so far

**G2 answered:** owner chose B (Ledger, 43/50). Condition 1 (Graph view at 26 nodes and 1,000 files) was run in P3: passes at 26 nodes with a zoom floor, fails at 1,000 files with all edges drawn; ADR-0006 Amendment 1 adopts edges on demand instead of the A fallback (owner may overrule). Condition 2 (Ledger table at hundreds of rows) is still open. C's package matrix goes on Insights. See [ADR-0006](../adr/0006-creative-direction-ledger.md).

ADR-0007 to 0011 accepted in P4 (palette and fonts amending spec 10.1; renderer; animation; CSP; versions). The palette in `docs/design/tokens.css` stays provisional until P5 wires it and the contrast test passes. No other decision needs an ADR yet. Conflict resolutions from prompt section 3 are adopted as written (new palette is an output of P2; light theme first-class;
TypeScript analyzer line stays on 6; no analytics; `packages/ui` only with a second consumer). They become ADRs at the moment they are acted on.

## Verified and unverified

Verified here (executed, 2026-12-06, end of P11: format, lint, typecheck, 267 unit and golden tests, 563 E2E passed across three engines, bundle budget; the P8 list that follows is older and still true): format, lint, typecheck, 219 unit and golden tests (7 skipped need infrastructure), web production build, 488 E2E tests passing
across Chromium, Firefox and WebKit, 0 failed (one unexplained WebKit failure in `hosted.spec.ts` in a partial run, not reproduced) (the P6 Firefox axe load flake did not recur; still undiagnosed; 1 `fixme` left, G-XB-02), 3 perf tests, lab metrics (unchanged by the
palette and font change), per-route JavaScript size, 196 screenshots (baseline), `pnpm audit` (baseline), license list (baseline), gallery absent from a normal build.

Unverified: everything that needs Docker (integration tests, drills, web image), real GitHub import, screen reader,
real devices, field data, graph timings above 5,000 nodes, the 1.0 s and 45 MB grouped-render figures in `docs/benchmarks/web.md` (assertions pass; timings not recorded).

## Open items and deviations from the prompt

1. **Spec full reads not done.** Prompt P0.2 requires full reads of spec sections 0 to 2, 7 to 15 and 17 to 24, all docs in `docs/architecture/`, `docs/benchmarks/`,
   `docs/security/threat-model.md`, ADR-0001 to 0005, the PRD, `docs/api/openapi.json` and `packages/contracts`. Read so far: headings of the spec, spec 10.1 and 13.1 to 13.2,
   `status.md`, `routes.md`, `m3-demo.md`, `traceability.md`, `architecture/overview.md`, `docs/benchmarks/web.md` (partly), and the web error, poll, session and client sources.
   Still open after P3 (sections 9.x and 10 were read; 0 to 2, 11 to 15 and 17 to 24 were not). The register rows seeded in P1 come from the prompt, not from a full spec read, so P3 may add rows.
2. **Written code audit is partial (RDX-006).** Done: rendering modes, routes, shortcuts, storage, deep links, error mapping, exports, workspace.tsx size. Not done: component
   duplication inventory, which E2E assertions depend on markup, dead-code search, a proposed split of `workspace.tsx`.
3. **Screenshot review is partial.** Four of 196 captures were viewed. The full written review against the rubric happens in P10; defects seen early are in the gap ledger.
4. **Committed screenshots are limited to 390 and 1440 px** to keep the repository small. The rest regenerate with the command in `baseline.md`.
5. **`.prettierignore` gained two lines** (`docs/redesign/evidence`, `docs/redesign/before`) so large raw evidence files are not format-checked. One existing register row
   (WEB-001) had its path corrected, which closes G-DOC-02.
6. **New finding that touches a security boundary:** `tar` 7.5.23 has advisories fixed in 8.x (G-SEC-01). Not changed in P0 by design. Scheduled for P9; the owner may want it earlier.

## Resume commands

```bash
git switch redesign/v2
pnpm install --frozen-lockfile
pnpm format && pnpm lint && pnpm typecheck && pnpm test
pnpm --filter @archmap/web build && pnpm --filter @archmap/web test:e2e
pnpm --filter @archmap/web start --port 3000      # then, in another shell:
node docs/redesign/tools/capture.mjs http://localhost:3000 docs/redesign/after
node docs/redesign/tools/measure.mjs http://localhost:3000 docs/redesign/evidence/after-lab-metrics.json
```

## Next

P9 (hardening): security, performance and ops work the repository can finish, including `tar` (G-SEC-01), G-XB-02 and G-XB-03. Open before P9: the owner should confirm the quality contract and the ADR-0006, ADR-0008 and ADR-0009 amendments (all unconfirmed), decide whether the unused `motion` dependency is removed (shared lockfile) and whether the server "Detail" line on failed screens stays.
P8 deviations: seven retried error codes are not in the analysis-page matrix (covered elsewhere); real-stack failure drills need Docker and were not run; RDX-063 abort-on-navigation and resume-after-reconnect not newly tested; hosted-flow docs pages not re-read against the new dialog wording.
P7 deviations: statement-to-edge story is click-driven and impact is not a landing animation (recorded in `motion.md`); phone landing is 11,456 px (G-UX-04 open); docs, privacy and security restyled only, content not re-reviewed (RDX-037, RDX-038 not claimed); sitemap, canonical URLs and social images not done (RDX-039); `motion` has no importer left.
P6 deviations: statement block in the inspector, domain glyph set, minimap, path tracing and mobile header composition (G-UX-03) not built; `workspace.tsx` still about 690 lines (G-DEBT-01); selection p95 at 4x not claimed; toolbar floats only at 1,400 px and wider; `/demo` chrome is 125 px because of the banner.
P5 deviations: Next 16.5.0 and Motion 15 release notes were not read and neither was upgraded; `next/font/google` fetches Newsreader at build time (the earlier permission covered only a scratch download); the absence check is not yet in CI (shared file).
P2 caveats: prototypes are static HTML with system fonts, hand-placed cycle layouts, no interaction, no accessibility testing; graph legibility is unproven above 8 nodes for every concept; the cartographic seed was rejected on paper only.
