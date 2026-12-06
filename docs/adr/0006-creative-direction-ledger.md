# ADR-0006: Creative direction is the Ledger (concept B)

Status: Accepted (2026-12-06), by the owner at gate G2. Not provisional. Two conditions remain open and are listed below.

**Context.** The redesign (docs/redesign) needs one visual identity before the design system is built. Phase 2 prototyped three concepts on real analyzer output and scored them against a ten-dimension rubric with vetoes on graph and evidence legibility and on accessibility feasibility. Totals out of 50: A Survey sheet 35, B Ledger 43, C Switchboard 38. All three cleared the vetoes. Evidence and scores: [concepts.md](../redesign/concepts.md), [creative-brief.md](../redesign/creative-brief.md).

**Decision.**

- The identity is B, the Ledger: a dependency is a citation. The source statement, set large with its file, line and column, is the signature element of the product. The graph orients the reader and the ledger proves the edge.
- The workspace keeps a view switch between Ledger and Graph. The Graph view opens full width, not as a margin figure.
- Borrowed from C: a package dependency matrix, placed on the Insights page as one table-like view. It is not the primary encoding.
- Borrowed from A, subject to the graph prototype below: a numbered balloon on a selected edge whose number matches the evidence row.
- Not chosen: A as the identity, and C. A remains the fallback for the workspace canvas only (see condition 1).
- The palette, type and theme are outputs of the Phase 3 design system and amend spec sections 10.1, 21 and 24 in a later ADR (RDX-015). The prototype palette values in concepts.md are provisional inputs, not decisions. Only a light theme is in scope until it is verified.

**Open conditions (owner accepted the recommendation with these).**

1. Phase 3 prototypes B's Graph view at the 26-file ARCHMAP graph and at the 1,000-node synthetic graph, at default zoom, with node labels at or above the quality-contract minimum size. If either fails, the workspace canvas falls back to A's drafting treatment. The identity stays B elsewhere. The outcome is recorded here as an amendment.
2. The Ledger table at real scale (hundreds of rows) must be shown to stay usable by keyboard and screen reader before Phase 4 builds on it.

**Consequences.**

- Behavior contract, API, graph schema and analyzer stay unchanged. This ADR concerns the visual layer only.
- The Ledger leans on text and DOM, so accessibility, performance and responsive reflow are expected to be cheaper than for the other concepts. That is a prediction from static prototypes, not a measurement.
- The Graph view remains the main risk: graph legibility above 8 nodes is unproven for every concept.
- Research is thin on visual evidence (eight sources, two text only). More sources are read before type and color decisions in Phase 3.

## Amendment 1: outcome of condition 1 (2026-12-06)

Evidence: [graph-view-condition.md](../redesign/graph-view-condition.md).

- At the product's own graph (26 nodes, of which 14 are files) the Ledger Graph view passes the 11 px label minimum when default zoom is the larger of fit-all and a 0.917 floor, with edge dimming on selection.
- At 1,000 files the whole-graph canvas is not legible with every edge drawn. The cause is edge density (547 edges among 39 grouped items, laid out by the app's stress layout), not the visual treatment. **The stated fallback to A's drafting treatment would not fix it, so it is not applied.**
- Decision for P3: the Ledger identity stands for the whole workspace. Above the aggregation threshold the canvas draws edges on demand (selection, hover, cycle and impact paths) over a labeled node field, and the ledger or list is the primary path for exact work. A's numbered balloon on a selected edge is adopted for the selection cue.
- Still unproven: edges on demand at 5,000 or more files, in a browser under pan and zoom, at 2x density, and on real repositories. These go to the P4 spike and the quality contract (RDX-090).
- Condition 2 (Ledger table at hundreds of rows, keyboard and screen reader) remains open.
