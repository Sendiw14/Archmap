# ADR-0014: Dense overviews of few items are packed into a grid

Status: Accepted (2026-12-06, Phase 11). Amends ADR-0006 (graph view condition 1) and ADR-0008 for one case. Web layout only; no change to the analyzer, graph schema or API.

**Finding (P10, D1).** The grouped overview of the 1,000-file graph is 39 items with 547 edges between them. ELK's layered layout turns that into a chain 8,700 px wide (6,300 px even with minimal edge spacing; wrapping strategies did not help because the graph is close to a total order). At the 11 px zoom floor one screen holds 1,090 layout px, so the first screen showed two or three groups and looked empty. P0 showed the whole graph at a size nobody could read.

**Decision.** When a layout has at most 120 items and more than 150 edges (the case where edges are drawn on demand), keep ELK's order (layer, then row) and wrap it into a grid about 1.6 times wider than tall. Routes are dropped; an edge drawn for a selection uses the existing curve fallback. The default framing (`defaultFit`) now shows the most crowded screenful at the floor instead of the neighbourhood of a single module.

**Cost.** Direction is carried by reading order and the arrowhead on a selected edge, not by position left to right as in the layered layout. This applies only to overviews where no edge is drawn until you select something. File-level graphs (more than 120 items) keep the layered layout and its direction guarantee (G-UX-05).

**Verification.** `src/lib/graph/layout-pack.test.ts` (width under 2,000 px for the 39-group case, reading order, no overlap, determinism), `fit.test.ts`, and `e2e/workspace-p6.spec.ts` (at least 12 groups fully in view at 1440 by 900 in three engines; measured 24).
