# Creative brief and research log (Phase 2, steps 1 and 2)

2026-12-06. Prototypes and scoring are in [concepts.md](concepts.md).

## Step 1: product truth brief

**Audience** (PRD personas): Priya, new team member (orientation); Marcus, maintainer (potential change impact with evidence); Lena, open-source
contributor (read-only overview, no install, shareable link); Sam, tech lead (cycles, coupling, a report for a planning document); Dr. Okafor, educator
(explorable examples, keyboard and list access).

**The feeling to produce:** clarity, calm authority, and trust in evidence. The reader should never wonder whether an edge is real, because the line that
created it is one gesture away.

**What ARCHMAP can claim that nothing else on this list can:** every edge points to the exact file, line, column and statement that created it, the output is
deterministic, the local CLI never uploads, and anything it could not analyze is listed rather than guessed. Claims about speed, scale or insight beyond what the
repository measures are not available to the design.

**Real data the interface can draw on** (all present in `ArchmapGraph`): files, packages, import edges (runtime, type-only, dynamic literal, require, re-export),
runtime and type-only cycles, unresolved imports with reasons, coupling hotspots (ADR-0004 formula), potential change impact paths from `graph-core`, findings,
diagnostics, coverage and analysis limitations, analyzer and schema versions, commit.

**What the design must not do:** invent numbers, show an edge without evidence, show an unresolved import as resolved, infer a relationship, use "will break"
(use "potential change impact"), show progress percentages, or present fixtures as customer data.

**The test any concept must pass:** remove the logo and the text; the page is still recognisably ARCHMAP. Remove the graph; the page still communicates.

## Step 2: reference research

Access date for every row: 2026-12-06, through the built-in browser. "Seen" says what was actually viewed: **page and image** means text and a screenshot at
roughly 800 px width; **text only** means only the extracted text was read, so no visual principle is claimed. Nothing is copied: layouts, type, copy and imagery stay
with their owners; only the stated principle is taken.

| #   | Source (URL)                                                                                    | Seen           | Principle taken                                                                                                                                                                                                     | Refused                                                                  |
| --- | ----------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 1   | Felt, `https://felt.com/`                                                                       | page and image | A real-looking data artifact is the hero, with a thin coordinate and projection readout strip that states the data's frame of reference. Warm neutral ground, serif display.                                        | Chat-prompt overlays, illustrated aerial imagery, carousel dots          |
| 2   | Our World in Data, `https://ourworldindata.org/co2-emissions`                                   | page and image | Editorial hierarchy for data: serif title, plain subtitle, named authors, "Cite this article" and revision statement. The page treats provenance as content.                                                        | The saturated header band, donation and cookie chrome, page-wide banners |
| 3   | Stripe documentation, `https://docs.stripe.com/payments/accept-a-payment`                       | page and image | Variants as tabs beside the code they change; breadcrumb plus left navigation that always shows where you are; "Copy" and "View as Markdown" next to the content.                                                   | Product-suite mega navigation, assistant buttons                         |
| 4   | Observable Framework, `https://observablehq.com/framework/`                                     | page and image | A monospace headline that signals the audience; a one-line install command with copy; examples shown as the real artifacts they produce.                                                                            | Dark hero with a glowing keyword, novelty display type                   |
| 5   | Vercel Geist colors, `https://vercel.com/geist/colors`                                          | page and image | Colors as documented ten-step scales per hue with stated contrast intent and P3 support; tokens are named by role, which lets themes be tested.                                                                     | Black-first presentation, brand scaffolding around the system            |
| 6   | Sourcegraph, `https://sourcegraph.com/`                                                         | page and image | Claim language built on properties that can be checked ("exact, deterministic, exhaustive", "citation-backed"). The screenshot shows a video poster only, so no visual principle is taken.                          | Perspective-grid hero, agent and AI positioning, enterprise logo wall    |
| 7   | Linear, `https://linear.app/`                                                                   | text only      | The product page is full of the product's own realistic records (an issue, its activity, linked changes). Screenshot was a blank dark frame while the page animated, so no visual principle is claimed.             | AI-era framing, dark default                                             |
| 8   | The Pudding, `https://pudding.cool/`                                                            | text only      | Each story gets a form of its own, derived from its data, under a stable site identity. Supports identity that comes from content. No visual principle is claimed.                                                  | Playful tone, ephemeral formats                                          |
| 9   | Distill, `https://distill.pub/` (read in P3)                                                    | page and image | Interactive editorial figures sit beside prose with a plain ruled index, small tag labels and no ornament; the figure is the content.                                                                               | Hiatus-era dated layout, article-heavy chrome                            |
| 10  | GOV.UK Design System colour, `https://design-system.service.gov.uk/styles/colour/` (read in P3) | page and image | Functional colours named by role, each with a stated use ("use only to indicate focus"); contrast requirement stated against WCAG 2.2; refuse to hard-code hex in components. Supports the three-layer token model. | Brand palette, cookie banner pattern                                     |

**Not read, stated plainly:** Edward Tufte's sparkline page returned 404 (`edwardtufte.com/book/beautiful-evidence-sparkline-theory-and-practice/`); the Library of Congress
HABS collection page returned a bot-verification interstitial (not bypassed); the National Park Service HABS page returned 404. **Concept A therefore rests on general
knowledge of drafting conventions, not on a primary source read in this session.** Cartographic reference is covered only by Felt. Ten sources have now been read (rows 9 and 10 in P3), two of them
text only, against the prompt's minimum of eight. An attempt to read a Datawrapper color article in P3 loaded the wrong tab and was not read; it is not claimed. Research is still thinner on typography than on color; the P4 font spike supplies measurements, not research.

## Principles the research supports (and which concepts use them)

- Provenance is content, not a footnote (2, 6, 7): used by all three concepts.
- Show the product's own real artifact as the hero (1, 4, 7): all three use ARCHMAP's own analyzer output.
- Name colors by role, document contrast (5): P3 token system.
- Variants next to the thing they change (3): inspector evidence, import and export options.
- Identity from content (8): the signature of each concept is drawn from what an import actually is.
