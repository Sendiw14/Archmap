# Spec section map

Every section of `docs/spec/ARCHMAP_MASTER_SPEC.md` (2,223 lines, headings checked 2026-12-06) mapped to register ids. A section that
is already satisfied by the v1.0 implementation points at existing ids and carries no new work; RDX ids are added only where the redesign
touches it or the master prompt restates it. The master prompt requires full reads of spec sections 0 to 2, 7 to 15 and 17 to 24. In Phase 0 only the headings of all sections were
read, plus the text of section 10 through 10.1 and section 13.1 to 13.2. **The required full reads are not done** and are an open item in
STATE.md, to be completed before P3.

| Spec section                                      | Register ids                                                        | Redesign effect                                                                                     |
| ------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 0 Role, authority, principles, working behavior   | RDX-009, RDX-075, RDX-076, RDX-077                                  | Process rules carried by STATE.md and the verification protocol                                     |
| 1 Product vision, users, differentiation, success | UX-001, RDX-010                                                     | Product truth brief in P2                                                                           |
| 2 Release strategy, scope, deferred features      | RDX-082                                                             | Feature gate; deferred items stay deferred                                                          |
| 3 Discovery and requirements baseline             | RDX-002, RDX-003, RDX-006, RDX-007                                  | This phase                                                                                          |
| 4 Technology policy and architecture              | RDX-048, RDX-049, RDX-053, RDX-054, RDX-055, RDX-056, RDX-057       | ADRs per decision; analyzer stays on TypeScript 6                                                   |
| 5 Analysis engine (5.1 to 5.7)                    | ANA-001 to ANA-027, RDX-083, RDX-070                                | Unchanged; gaps ANA-026, ANA-027, ANA-016 tracked in G-TEST-04                                      |
| 6 CLI and local-first                             | CLI-001 to CLI-007, RDX-070                                         | Unchanged; wall-clock timeout added (G-SEC-06)                                                      |
| 7 Hosted architecture (7.1 to 7.5)                | SEC-003 to SEC-007, API-003, API-004, RDX-065, RDX-084              | Unchanged behavior; `tar` upgrade; egress artifacts                                                 |
| 8 API, storage, authorization, privacy            | API-001, API-002, OPS-003, RDX-057, RDX-061, RDX-063                | Unchanged contract; privacy page truthfulness                                                       |
| 9 Website (9.1 to 9.10)                           | WEB-001 to WEB-008, RDX-031 to RDX-040, RDX-042 to RDX-046          | Whole visual and interaction layer replaced; behavior contract preserved                            |
| 10 Design system and creative quality             | DES-001, DES-002, RDX-012 to RDX-030                                | 10.1 palette is an output of P2; amended by ADR (RDX-015). 10.5 and 10.6 map to RDX-011 and RDX-074 |
| 11 Interaction and motion                         | MOT-001, RDX-028, RDX-029                                           | New motion contract                                                                                 |
| 12 Responsiveness and accessibility               | A11Y-001 to A11Y-003, DES-002, RDX-032 to RDX-034, RDX-046, RDX-064 | Widths unchanged; WCAG 2.2 AA target                                                                |
| 13 Performance (13.1 to 13.4)                     | PERF-001 to PERF-003, RDX-005, RDX-047, RDX-068, RDX-089            | Lab data only; field data blocked                                                                   |
| 14 Security and privacy verification              | SEC-001, SEC-002, SEC-008, RDX-052, RDX-060, RDX-062, RDX-084       | CSP evaluation; sanitizer fuzz; audit gap                                                           |
| 15 Reliability, observability, operations         | OPS-002 to OPS-005, API-005, RDX-059, RDX-063, RDX-067, RDX-086     | Drills asserted in the UI                                                                           |
| 16 Multi-model orchestration                      | RDX-081                                                             | Treated as role guidance; CLAUDE.md updated                                                         |
| 17 Testing strategy (17.1 to 17.9)                | RDX-069, RDX-073, RDX-074, RDX-080, G-TEST-01 to G-TEST-05          | Cross-browser, visual regression, edge-case matrix                                                  |
| 18 CI/CD and deployment (18.1 to 18.4)            | OPS-001, OPS-005, OPS-006, RDX-066, RDX-069, RDX-072                | Web image; deployment stays Blocked                                                                 |
| 19 Open-source governance                         | REL-001, RDX-071                                                    | THIRD_PARTY_NOTICES.md; CHANGELOG                                                                   |
| 20 Milestones and gates                           | RDX-073                                                             | Redesign phases P0 to P12 sit on top of M0 to M7; M7 stays Blocked                                  |
| 21 Final definition of done                       | RDX-015, RDX-078, RDX-079                                           | Wording on palette amended by ADR; verdict capped at "release candidate, verified locally"          |
| 22 Final end-to-end audit                         | RDX-078                                                             | P12 audit                                                                                           |
| 23 Final output requirements                      | RDX-079                                                             | docs/status.md rewritten in this format                                                             |
| 24 Final execution directive                      | RDX-015, RDX-079                                                    | Wording on white-based identity amended by ADR                                                      |

## Master prompt sections

| Prompt section                                  | Register ids                                                                            |
| ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1 Mission, authority, priority, invariants      | RDX-083, RDX-061, RDX-019 (no emoji and voice), RDX-082                                 |
| 2 Ground truth and versions                     | RDX-002, RDX-053, RDX-054, RDX-084, RDX-085                                             |
| 3 Conflicts and their resolutions               | RDX-014, RDX-015, RDX-056, RDX-054, RDX-061, RDX-082                                    |
| 4 Phases, gates, handoff, quality contract      | RDX-001, RDX-009, RDX-014, RDX-073 (quality contract file to be added as RDX-090 in P3) |
| 5 Phases 0 and 1                                | RDX-001 to RDX-007, RDX-008                                                             |
| 6 Creative direction                            | RDX-010 to RDX-020                                                                      |
| 7 Design system and motion                      | RDX-021 to RDX-030                                                                      |
| 8 Experience specification                      | RDX-031 to RDX-040                                                                      |
| 9 Graph workspace                               | RDX-041 to RDX-047                                                                      |
| 10 Technology decisions                         | RDX-048 to RDX-054                                                                      |
| 11 Architecture, integration, security, privacy | RDX-055 to RDX-063                                                                      |
| 12 Production readiness                         | RDX-064 to RDX-072                                                                      |
| 13 Verification                                 | RDX-073 to RDX-076                                                                      |
| 14 Traceability and honest reporting            | RDX-008, RDX-077 to RDX-079                                                             |
| 15 Edge cases                                   | RDX-080                                                                                 |
| 16 Orchestration and stop conditions            | RDX-075, RDX-081, RDX-082                                                               |
| 17 Appendix: unverified items                   | RDX-053, RDX-054, RDX-050 (confirm on official pages before acting)                     |
