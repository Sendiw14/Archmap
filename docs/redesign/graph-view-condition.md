# ADR-0006 condition 1: Ledger Graph view at 26 nodes and 1,000 files

2026-12-06. Scripts: `docs/redesign/concepts/graph-scale.mjs` (numbers) and `render-graph.mjs` (images and in-browser label check), both fed by the app's own code
(`synthetic.ts`, `aggregate.ts`, `layout-input.ts`). Images: `concepts/out/graph-view-archmap.png`, `graph-view-1000.png`, `graph-view-1000-focus.png`.

## Correction to the condition as written

The condition said "the 26-file ARCHMAP graph". The committed demo graph has 14 file nodes, 5 external and 7 built-in nodes: **26 nodes, 14 files**. This report
tests all 26 nodes. The 1,000-node case is the synthetic generator at 1,000 files (1,046 nodes with externals and built-ins), labeled everywhere as a synthetic benchmark graph.

## Method and limits

- Canvas 1120 by 788 px (a 1440 by 900 window minus a 320 px ledger rail and a 112 px chrome budget). Light theme, 1x pixel density only: **2x displays were not tested**.
- Label minimum proposed for the quality contract: **every node label is at least 11 px as rendered**. Ledger card text is 13 px (name) and 12 px (kind or package), so the zoom floor is 11 / 12 = 0.917.
- Rendered size was measured in Chromium through `getBoundingClientRect` against the SVG text box, not computed from CSS alone.
- Layout comes from the app's own ELK options and its post-processing, in Node, on one laptop. Layout times in `out/graph-scale.json` are Node numbers, not browser numbers, and are not product claims. An unrelated first run
  that used different ELK options took 38 s for the grouped case; it was discarded because it did not match the app's configuration.
- The ungrouped 1,000-file graph was **not laid out** (ELK did not finish in 10 minutes in Node with its non-app options). Its row is an area lower bound from card footprint alone.

## Results

| Case                                           | Nodes / edges | Layout (px)           | Fit-all scale | Label at fit-all | Result at fit-all |
| ---------------------------------------------- | ------------- | --------------------- | ------------- | ---------------- | ----------------- |
| ARCHMAP demo, 188 by 44 cards                  | 26 / 47       | 1592 by 882           | 0.70          | 9.1 px           | fails 11 px       |
| ARCHMAP demo, 164 by 42 cards (rendered)       | 26 / 47       | 1400 by 857           | 0.80          | 10.4 px          | fails 11 px       |
| 1,000 files, package overview (all collapsed)  | 10 / 44       | 2412 by 322           | 0.46          | 6.0 px           | fails 11 px       |
| 1,000 files, neighborhood of the busiest file  | 17 / 23       | 984 by 575            | 1.00          | 13 px            | passes            |
| 1,000 files, directory groups (app's frontier) | 39 / 547      | 1261 by 1045 (stress) | 0.75          | 9.8 px           | fails 11 px       |
| 1,000 files, ungrouped                         | 1,046 / 3,412 | not laid out          | at most 0.22  | at most 2.9 px   | fails (bound)     |

**Fit-all does not meet the label minimum for the product's own graph or for any 1,000-file view that shows more than a neighborhood.** This is the same failure the baseline found (labels 5 to 7 px, gap G-UX-02).

With the proposed default (zoom is the larger of fit-all and the 0.917 floor) labels pass by construction, and the browser check confirmed it: smallest rendered text 11.0 px, name text 11.9 px, in both rendered frames.
The cost is coverage: 32 of 39 grouped items fit inside one frame at the floor zoom for the 1,000-file graph, and about 87 percent of the ARCHMAP graph's width fits for the 26-node graph (the right-most node is cropped, see the image).

## What the images show

1. **ARCHMAP, 26 nodes** (`graph-view-archmap.png`): labels are readable and the Ledger card works. Edges are not: seven or more arrowheads stack on `graph-schema/index.ts` and on `node:fs`, and orthogonal edges run in parallel bundles that
   cannot be told apart. Selection with dimming of unrelated edges is required, not optional. Long names need middle ellipsis (the first render cut `arch-boundaries.test.ts` to a misleading tail). Many files are named `index.ts`, so the package line is part of the label.
2. **1,000 files, directory groups, all edges** (`graph-view-1000.png`): labels are readable but **the graph is not legible**. 547 edges among 39 items form a hairball, and the app's own stress layout used above 150 edges drops left-to-right
   direction (the documented dense-overview flaw, G-UX-05). This is a density and layout failure, not a styling one.
3. **1,000 files, edges on demand** (`graph-view-1000-focus.png`): the same layout and zoom, with only the 37 edges that touch the selected group drawn. This is readable. Remaining defects: straight routes pass under cards,
   and arrowheads still stack at the hub.

## Verdict on the condition

- **26 nodes: passes, with three requirements.** Default zoom is the larger of fit-all and the label floor, framed on the first finding or selection; edges for unselected nodes dim; labels use middle ellipsis plus the package line.
- **1,000 files: the whole-graph canvas fails, and the cause is edge density, not the Ledger treatment.** Falling back to A's drafting treatment would not change the density, so ADR-0006's stated fallback does not apply as written. The workable design
  is edges on demand (selection, hover, cycle and impact paths) over a labeled node field, with the ledger and list as the primary path for exact work above the aggregation threshold. That is consistent with the prompt's own rule that the graph orients and the list is exact.
- **Not shown:** that edges on demand stays usable at 5,000 or more files, in a browser under pan and zoom, at 2x density, or with real (non-synthetic) repositories. Those belong to the P4 renderer spike and the quality contract.
