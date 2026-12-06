# Design direction: the Ledger

Status: proposed in Phase 3 under [ADR-0006](../adr/0006-creative-direction-ledger.md) (accepted by the owner at gate G2). Supersedes the visual layer of
[m3-demo.md](m3-demo.md); the behavior contract ([behavior-contract.md](../redesign/behavior-contract.md)) is unchanged.
Evidence behind every claim here: [creative-brief.md](../redesign/creative-brief.md), [concepts.md](../redesign/concepts.md), [graph-view-condition.md](../redesign/graph-view-condition.md).

## Thesis

A dependency is a citation. Every edge in ARCHMAP is one source statement at one file, line and column, so the page is a ledger of those statements and the graph is how you find your way
around it. The signature element of the product is a real source line, set large, with its location beside it. Nothing else on the web looks like this because nothing else can show it.

**Feeling:** clarity, calm authority, trust in evidence. The reader never wonders whether an edge is real, because the line that created it is one gesture away.

**Identity test.** Remove the logo and the text: the page is still recognisably ARCHMAP, because of the large source statement, the ruled ledger table with line and column, the paper ground and the solid versus dashed edge language.
Remove the graph: the page still communicates, because the ledger carries the evidence.

## What the design may claim, and may not

May claim: every edge cites its statement, output is deterministic, the local CLI never uploads, unresolved imports are listed and never guessed.
May not: invent numbers, show an edge without evidence, show an unresolved import as resolved, infer a relationship, say "will break" (say "potential change impact"), show a progress percentage, present fixtures or synthetic graphs as customer data. Marketing numbers come from real analyzer output or `DEFAULT_LIMITS`.

## Principles

1. **Evidence is content, not a footnote.** The statement, file, line and column are first-class elements on every surface that shows a relationship.
2. **The graph orients; the ledger proves.** Every relationship is reachable without the canvas. The two views are siblings, never parent and child.
3. **Paper, rule, ink.** A warm paper ground, hairline rules for structure, ink for text. Color means something (selection, cycle, status) and is never decoration.
4. **Never color alone.** Every state pairs color with shape, stroke pattern, a glyph or a text tag.
5. **Direction is importer to imported.** Everywhere: engine, API, ledger, graph. Edge arrowheads sit at the imported end.
6. **Motion explains.** Five purposes only (see [motion.md](motion.md)). If an animation has none, it does not exist.
7. **The workspace is a tool; marketing may perform.** Marketing pages may compose expressively and choreograph; the workspace spends its pixels on the canvas and the ledger.

## Reject list (reviewed for every major screen, RDX-020)

Rejected on sight: generic gradient hero, decorative blobs, glassmorphism, fake screenshots, stock imagery, 3D for its own sake, neon on dark, card grids with a gradient icon on each card, emoji, numbered steps without purpose, "AI-powered" framing,
confetti, count-up animations on real numbers, parallax that moves content, stat tiles with invented figures, testimonial or logo walls with no real customers.

Review method per screen: (1) logo-removal test, (2) graph-removal test, (3) list each decorative element and name the information it carries; delete any that carries none, (4) check every number against its source. Result recorded in the route spec.

## Color

Warm paper (`bg #fffdf8`, `surface #f8f4ea`, `elevated #efe9dc`), ink `#1c1a17`, secondary ink `#5a5347`. One action and selection color, ink blue `#1f3f8f`. Cycle severity and graph markers use red, teal and violet that are also distinguished by shape and stroke.
Status colors (danger, warning, success) always travel with a text tag. Decorative rules (`#d9d3c7`, 1.5:1) are never a boundary a user must perceive; control boundaries use `line-strong` (`#7a7364`, 3:1 or better on every surface).
All values are in [tokens.css](tokens.css) and are checked by `node docs/redesign/tools/contrast-check.mjs` (90 checks, 0 failing as of this writing). They are provisional until ADR-0007 accepts the palette and fonts; the spec 10.1 palette and `contrast.test.ts` are amended in Phase 5 (RDX-015).
No dark theme is specified: the first theme is verified before a second exists.

## Typography

Three families, one job each:

| Role                  | Family (proposed)                       | Use                                                                                                           |
| --------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Display and statement | Newsreader (OFL), system serif fallback | Page titles, section headings, the large source statement beside evidence. Marketing display only above 24px. |
| Interface             | Inter (OFL), already installed          | Navigation, controls, tables, form text, body copy in the workspace                                           |
| Mono                  | JetBrains Mono (OFL), already installed | Paths, ids, hashes, code, line and column, graph node names. Tabular numerals for every count.                |

Sora is retired. Font choice is confirmed or changed by the P4 font spike (bytes, layout shift, LCP on the mobile-mid profile) and recorded in ADR-0007; a rejected family does not change the roles above.
Smallest text anywhere is 12 px; smallest rendered graph label is 11 px ([quality-contract.md](../redesign/quality-contract.md)). Body measure is capped at 68ch. Display sizes are fluid; interface sizes are fixed so the workspace never reflows type.

## Signature components

- **Statement block:** the source line in mono at 15 to 18 px with a hairline left rule and `file:line:column` in a caption beneath. It appears in the inspector, the ledger, the report, the landing hero and the docs.
- **Ledger table:** ruled rows, importer then imported then statement then location, sortable, keyboard-navigable, tabular numerals. Its row is the keyboard-reachable twin of every drawn edge (graph parity).
- **Edge language:** solid line for runtime, dashed for type-only, double-tick for re-export, dotted for dynamic literal, a short hatch for require. Cycle edges add the severity color and a marker. Selection adds weight, never only color.
- **Numbered balloon:** a small numbered marker on a selected edge whose number matches the ledger row (borrowed from concept A). Applies only to the selected edge, so it never adds clutter.
- **Ledger rail:** the workspace's left panel is a ruled list, not a stack of cards.

## Where the graph ends and the ledger takes over

From [graph-view-condition.md](../redesign/graph-view-condition.md): at the product's own graph the canvas works at a legible zoom floor; at 1,000 files drawing every edge is a hairball regardless of styling.
Therefore: default zoom is the larger of fit-all and the label floor; edges for unselected nodes dim; above the aggregation threshold edges are drawn on demand (selection, hover, cycle, impact path) over a labeled node field; the ledger is the primary path for exact work.

## Open design risks

- Graph legibility at 5,000 or more files, in a browser, at 2x density, and on real repositories is unproven (P4 spike).
- The Ledger table at hundreds of rows must be shown usable by keyboard and screen reader before P6 builds on it (ADR-0006 condition 2).
- Newsreader at small sizes and its cost are unmeasured. Research for visual evidence is thin (ten sources, two of them text only); more is read before ADR-0007.
