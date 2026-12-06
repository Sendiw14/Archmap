# ADR-0011: Version, state, data-loading and icon decisions

Status: Accepted (2026-12-06, Phase 4). Records the remaining rows of prompt section 10 (RDX-048, RDX-049, RDX-053, RDX-054). Upgrades happen in Phase 5 only after the full suite passes.

**Versions.** Checked against the npm registry on 2026-12-06 (metadata only; release notes were **not** read for Next 16.5.0 or Motion 15):

| Package         | Installed | Latest      | Decision                                                                                                                                    |
| --------------- | --------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `next`          | 16.4.6    | 16.5.0      | Stay unless a needed fix is found in the 16.5.0 notes (to be read in Phase 5); upgrade only with the full suite green                       |
| `react`         | 19.3.1    | not checked | stay                                                                                                                                        |
| `motion`        | 14.14.0   | 15.0.1      | Stay (ADR-0009)                                                                                                                             |
| `elkjs`         | 0.12.1    | 0.12.2      | Take the patch in Phase 5 after tests                                                                                                       |
| `@xyflow/react` | 13.0.2    | 13.0.3      | Take the patch in Phase 5 after tests                                                                                                       |
| `lucide-react`  | 1.77.0    | 1.88.0      | Patch update candidate; icon policy below                                                                                                   |
| `tailwindcss`   | 4.3.5     | 4.3.5       | current                                                                                                                                     |
| `typescript`    | 6.0.3     | not checked | Analyzer and adapter stay on the 6 line (RDX-054); TypeScript 7 only as an ADR-gated spike with byte-identical golden output, not scheduled |

**Styling and primitives.** Tailwind 4 with CSS-variable tokens through `@theme`; no second CSS framework; container queries for components. Primitives: harden the existing dialog, tabs, toast, tooltip and focus trap; adopt one headless library only if Phase 5 accessibility parity tests fail ([system.md](../design/system.md)). Phase 4 adds no dependency.
**State.** Keep local reducers and context; split `workspace.tsx` (939 lines) into feature modules (selection, filters, layout, panels, shortcuts) in Phase 6, with typed state machines only where they clarify flows; profile before adding anything.
**Data loading.** Bundled demo graphs load lazily per sample (unchanged); keep zod validation of every graph (`ArchmapGraph`). The measured pipeline cost at 25,000 files is 0.6 s in Node (ADR-0008), so no compression or streaming is justified by measurement. The 41.7 MiB payload at 25,000 files is an API and transport question and is not changed here.
**Icons.** Original SVG glyphs for domain concepts (module, package, cycle, impact, evidence, unresolved, runtime, type-only); `lucide-react` stays for utility icons only if stroke weight and corner treatment match, otherwise utility icons are drawn in the same set. Provenance and licenses are logged in `docs/design/icons.md` when the set is made.
**New dependency rule.** None added here. Any later addition records why, license, maintenance, measured bundle cost, overlap and exit plan, and `pnpm audit` plus the license check run afterward (the `tar` advisory G-SEC-01 is scheduled for Phase 9).

## Amendment (P12, 2026-12-06): icons

The original domain glyph set and `docs/design/icons.md` were not built. The application uses `lucide-react` (ISC licence) for every icon, with `aria-hidden` on decorative ones; licences are listed in `THIRD_PARTY_NOTICES.md`. Original glyphs are deferred to a later iteration (audit finding F-07).
