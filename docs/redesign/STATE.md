# Redesign state (handoff file)

Read this first in every session. Master prompt: `ARCHMAP Master Prompt Redesign, Engineer and Release-Prepare.pdf` (owner's Downloads folder, dated
2026-12-06, 39 pages). Branch `redesign/v2` from base commit `0eeedf8`. Updated at the end of each phase.

## Current phase

**P0 complete. P1 complete (register and ledger), with the caveats below. Next: P2 creative direction, ending at gate G2 (the only mandatory owner pause).**

## What exists

| Deliverable                                  | Path                                                                 | State                             |
| -------------------------------------------- | -------------------------------------------------------------------- | --------------------------------- |
| Baseline, measurements, critique, drift list | `docs/redesign/baseline.md`, `docs/redesign/evidence/baseline/`      | done                              |
| Behavior contract                            | `docs/redesign/behavior-contract.md`                                 | done, needs P5 tests              |
| Before-screenshots, 196 at seven widths      | `docs/redesign/before/` (390 and 1440 px committed)                  | done                              |
| Capture and measurement tools                | `docs/redesign/tools/capture.mjs`, `measure.mjs`                     | done, reusable for after-evidence |
| RDX register (RDX-001 to RDX-090)            | `docs/requirements/traceability.md`, section "Redesign requirements" | done                              |
| Gap ledger                                   | `docs/redesign/gap-ledger.md`                                        | done                              |
| Spec and prompt section maps                 | `docs/redesign/spec-map.md`                                          | done                              |

## Decisions so far

None that need an ADR yet. Conflict resolutions from prompt section 3 are adopted as written (new palette is an output of P2; light theme first-class;
TypeScript analyzer line stays on 6; no analytics; `packages/ui` only with a second consumer). They become ADRs at the moment they are acted on.

## Verified and unverified

Verified here (executed, 2026-12-06): format, lint, typecheck, 208 unit and golden tests, web production build, 104 E2E tests, 3 perf tests, lab metrics,
per-route JavaScript size, 196 screenshots, `pnpm audit`, license list.

Unverified: everything that needs Docker (integration tests, drills, web image), Firefox and WebKit E2E (not configured), real GitHub import, screen reader,
real devices, field data, graph timings above 5,000 nodes, the 1.0 s and 45 MB grouped-render figures in `docs/benchmarks/web.md` (assertions pass; timings not recorded).

## Open items and deviations from the prompt

1. **Spec full reads not done.** Prompt P0.2 requires full reads of spec sections 0 to 2, 7 to 15 and 17 to 24, all docs in `docs/architecture/`, `docs/benchmarks/`,
   `docs/security/threat-model.md`, ADR-0001 to 0005, the PRD, `docs/api/openapi.json` and `packages/contracts`. Read so far: headings of the spec, spec 10.1 and 13.1 to 13.2,
   `status.md`, `routes.md`, `m3-demo.md`, `traceability.md`, `architecture/overview.md`, `docs/benchmarks/web.md` (partly), and the web error, poll, session and client sources.
   Finish before P3. The register rows seeded in P1 come from the prompt, not from a full spec read, so P3 may add rows.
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

P2: product truth brief, at least eight primary-source references with access dates, three or more concepts prototyped on real analyzer output, scored rubric, then
the owner picks (G2). If the owner cannot be reached, choose the highest-scoring concept that clears the veto dimensions, record ADR-0006 as provisional and flag it
at the top of the final report.
