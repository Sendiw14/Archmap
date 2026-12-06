# Surface specifications (Phase 3)

One spec per surface in prompt section 8, in the Ledger direction ([direction.md](direction.md)), using [system.md](system.md) components and [motion.md](motion.md) contracts.
Routes, query parameters, storage and API calls stay as in [behavior-contract.md](../redesign/behavior-contract.md). Each spec lists composition, states, breakpoint behavior and what must hold.
Requirements: RDX-031 to RDX-039. Implementation is Phases 6 to 8; "verified" only comes with an executed test. These are specifications, not claims about built UI.

## Breakpoint model (RDX-032)

| Width (px)              | Name          | Composition rule                                                                                                                                 |
| ----------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 320                     | reflow        | Single column, no horizontal page scroll (WCAG 1.4.10); tables and code scroll inside labelled regions                                           |
| 360, 390, 430           | mobile        | Own composition, not a shrunken desktop. Primary controls 44 px. Inspector is a bottom sheet. Graph is simplified; the ledger or list is primary |
| 768                     | tablet        | Adaptive panels: one side panel as a drawer, canvas full width, two-column prose                                                                 |
| 1024                    | small desktop | Left panel docked; inspector as a drawer or docked if width allows                                                                               |
| 1440                    | desktop       | Left panel, canvas, inspector docked; workspace chrome 112 px or less (target)                                                                   |
| 1920, 2560+             | wide          | Content capped by `--container-wide`; the canvas grows, the ledger gains columns, prose never exceeds 68ch                                       |
| landscape phone         | short         | Height under 500 px: chrome collapses to one bar, panels are drawers, safe-area insets applied                                                   |
| 200 to 400 percent zoom | zoomed        | Behaves as the 320 to 360 px composition; nothing clipped, no two-dimensional scroll except scrollable regions                                   |

## Global shell

**Composition:** marketing navigation (logo, Demo, Docs, Privacy, Import button) above marketing pages; compact app bar above the workspace (logo, repository or sample, status, Share, Export, Help). One consistent navigation model; every destination reachable by keyboard.
**Landmarks and helpers:** skip link first, `header`, `nav`, `main`, `footer`; keyboard help dialog on `?` (shortcuts `/`, `F`, `?`, `Esc` unchanged); toasts in a polite region; route and global error boundaries and the not-found page share one error layout.
**States:** menu closed and open (mobile), focus-visible on every item, dialog open (focus trapped, returned), toast shown, offline, route error (what happened, one recovery, link home), not found (search or links to demo and docs).
**Breakpoints:** menu collapses to a labelled button below `md`; app bar drops secondary actions into one menu below `md`; footer reflows from three columns to one. **Must hold:** errors never blame the user and always offer recovery; no layout shift when the menu opens.

## Landing `/`

**Composition (mobile gets its own):** the hero is ARCHMAP's own graph from committed analyzer output, server-rendered SVG, beside one large source statement with its location. Sections may merge or reorder if all spec 9.2 obligations are met:
navigation, hero, interactive graph preview, problem, how it works, features, code-to-graph, exploration, cycles and insights, CLI, privacy and trust, real product demo, FAQ, final call to action, footer.
**Required story beats, all from real fixtures:** a real import statement becomes an edge (scroll steps, position-based); a cycle closes using the `circular` fixture with runtime and type-only cycles distinguished; change impact spreads along real reverse-reachability paths, worded "potential change impact"; analysis progress shows only the real phases.
**States:** JavaScript off (graph, copy and FAQ visible); reduced motion (final poses); JavaScript failing mid-animation (failsafe reveals); slow network (text first, graph from server HTML).
**Breakpoints:** 360 to 430 package-level hero graph with the statement first and the CTA above the fold; 768 two-column how-it-works; 1440 hero graph and statement side by side; 1920 container capped. **Must hold:** every number from real data or `DEFAULT_LIMITS`; the logo-removal and graph-removal tests pass; no invisible element in the scroll test.

## Demo `/demo`

**Composition:** a guided investigation in the real workspace: find a cycle, read its evidence, see its impact, reset. Sample picker for `archmap`, `circular`, `monorepo`, `type-cycle`; synthetic stress graphs at `/analyses/demo-synthetic-*`.
**States:** loading sample (skeleton after about 1 s), load error with retry and fallback to the default sample, empty graph, layout failure with list fallback, tour step active, tour dismissed (`archmap.demo.tour-dismissed`).
**Breakpoints:** the workspace's own (below). Tour steps become a bottom card on mobile. **Must hold:** it is the same `Workspace` component as the product; a provenance banner states the data is demonstration data and gives its generating command; synthetic graphs say "Synthetic benchmark graph" and are never described as analyzer output.

## Import `/import`

**Composition:** one input for the repository, an optional ref, supported-repository guidance, a privacy statement, the limits from `DEFAULT_LIMITS`, and the CLI as the local alternative.
**States:** idle; field error (empty, foreign host, bad ref) with `aria-invalid` and focus on the field; submitting (one request, busy button); degraded or unreachable service (advisory from `/health/ready`); every `ErrorCode` (19) with a human message and exactly one recovery action; prefilled from `?repo=` and `?ref=`.
**Breakpoints:** single column at all widths below `lg`; guidance beside the form at `lg` and up. **Must hold:** validation uses the shared `parseRepositoryInput` and `CreateAnalysisRequest`; no fake preflight results; buttons start with a verb ("Analyze repository").

## Analysis status `/analyses/[id]` before the graph

**Composition:** a real-phase progress list (queued, fetching, analyzing, persisting) with elapsed time as text, repository and commit once known, and the next step for every failure.
**States:** queued, fetching, analyzing, persisting, completed, completed with limitations, failed (reason and next step), cancelled, expired (410), not found (404), not ready (409, keeps polling), stalled network (retry), reconnecting, invalid graph.
**Breakpoints:** centered column at all widths; Cancel as a full-width button on mobile. **Must hold:** real phases and elapsed time only, never a percentage or estimate; Cancel only when `canManage`; polling pauses when the tab is hidden (fixes G-REL-01) and resumes with backoff; every failure explains the reason and the next step.

## Workspace `/analyses/[id]`

**Composition:** left ledger rail (search, Explorer, View, Cycles), canvas, inspector. Two sibling views, Ledger and Graph, switched by a segmented control; selection persists between graph, list, files and report. The canvas follows [graph-view-condition.md](../redesign/graph-view-condition.md): zoom floor, edges dim on selection, edges on demand above the aggregation threshold.
**Capabilities preserved:** pan, zoom, fit, reset, selection, importer and imported highlighting, direction filters, runtime and type-only toggles, folder and package grouping with lossless aggregation above 400 file nodes, search with highlight, cycle investigation, dependency path exploration, potential change impact with paths, inspector with file:line:column evidence and statement, copy path, id and source location, open in Files, sanitized SVG export, deep links `?node=` and `?cycle=`, full screen, collapsible and resizable panels (pointer and keyboard), keyboard graph navigation, list view, shortcuts.
**Additions (each justified or dropped, per the prompt):** focus and context dimming (kept, it fixes crowding seen in the prototype); semantic zoom (kept, drives label legibility); stable layout, positions do not jump on selection (kept); sensible default zoom (kept, label floor); hover evidence preview and keyboard "follow this edge" (kept, they make evidence one gesture away); numbered balloon on the selected edge (kept, borrowed from concept A); minimap (dropped: at the ARCHMAP size it adds clutter, at scale the aggregated view serves the same purpose; revisit with P4 data).
**States:** loading, graph layout running ("Updating layout" chip, previous drawing stays), worker failure (falls back to the list), empty graph, search with no match, no selection (inspector shows the summary and the first finding), selection, cycle selected, large graph grouped, expanded group, full screen, panels collapsed.
**Breakpoints:** 360 to 430: searchable module list first, simplified graph (package level or the neighborhood of the selection), inspector as a bottom sheet, tap to select, pinch and double-tap to zoom, no mandatory precision dragging; 768: adaptive panels as drawers; 1024: left panel docked; 1440 and up: three docked panels, chrome target 112 px.
**Must hold:** graph and list parity (every drawn edge has a keyboard-reachable row with the same evidence); an edge is never shown without evidence, an unresolved import never as resolved, no inferred relationship; always "potential change impact"; the static-analysis limits stated beside impact results; one polite live region for selection, expansion, reset and full screen.

## Insights `/analyses/[id]/insights`

**Composition:** metrics, runtime and type-only cycles with evidence, coupling hotspots (ADR-0004 formula, shown with its terms), package relationships as a **package dependency matrix** (borrowed from concept C; a real table with row and column headers, each filled cell links to its evidence), unresolved imports with reasons, diagnostics, methodology and limitations.
**States:** every section has a meaningful empty state ("No runtime cycles found in the files that were analyzed"), never a blank; loading skeleton; limitations visible when coverage is partial.
**Breakpoints:** sections stack below `lg`; the matrix scrolls inside a labelled region and falls back to a sorted list of package pairs at 390 px and below. **Must hold:** the matrix is a table with `scope` headers; numbers come from the graph and `graph-core`, never recomputed in the UI.

## Files `/analyses/[id]/files`

**Composition:** searchable tree; per file, tabs or sections for imports, re-exports, importers and unresolved imports, each row an evidence row; a link to the graph node. States plainly that symbols and named exports are not extracted.
**States:** no selection, file selected, file with no imports, search with no match, very large directory. **Breakpoints:** tree and detail side by side from `lg`; below it the tree is a full-screen list and the detail replaces it with a back control. **Must hold:** deep link `?node=` selects and scrolls to the file.

## Report `/analyses/[id]/report`

**Composition:** print-first: the report is the ledger in document form (title block, summary, cycles, hotspots, unresolved imports, methodology) with exports as JSON, Markdown and sanitized SVG.
**States:** loading, ready, export in progress, export error. **Breakpoints:** reads at 360 to 1920; the print stylesheet hides chrome, keeps statement blocks together, and prints URLs of links. **Must hold:** Markdown is labelled as server-built or browser-built; exported text is escaped; SVG export passes the existing sanitizer.

## Management workflows

**Share:** copies the plain URL only, never a credential; toast confirms. **Export:** goes to Report. **Cancel and delete:** a dialog names what will happen ("Delete this analysis and its result now. This cannot be undone.") and confirms; shown only when `canManage`; a 401 clears the flag and explains.
**Others holding the link** see a clear message when an analysis is cancelled, deleted or expired. **Lost cookie:** the explanation says delete and cancel rights are lost until the 24 h expiry, stated plainly. **Must hold:** destructive actions are confirmed and name their effect; nothing here claims a recovery that does not exist.

## Docs `/docs/*`

**Composition:** left navigation with the current page marked, prose at 68ch, code blocks with copy, tables generated from `@archmap/contracts` (error codes, job states, limits) so they cannot drift; the CLI guide is checked against real `--help` output in a test.
**States:** page, long table (scrolls in a labelled region), search not offered (no need recorded). **Breakpoints:** navigation becomes a disclosure below `lg`. **Must hold:** every code block has a copy button; examples run as written.

## Privacy and security `/privacy`, `/security`

**Composition:** plain statements derived from the threat model and `docs/security`, separating controls **enforced in code** (named, with the test that proves each) from controls a **deployment must enforce** (egress policy, TLS, retention jobs). **Must hold:** no invented legal text (policy wording is flagged for the owner's review); every claim has a source in the repository; stated limits match `DEFAULT_LIMITS`.

## System feedback

Dialogs, toasts, tooltips, loaders, empty and error states, offline and reconnecting follow system.md. **Loaders by duration:** nothing under about 100 ms; an inline indicator up to about 1 s; a skeleton beyond. **Errors** never blame the user, say what happened and what to do, and offer one recovery. Offline and reconnecting show a persistent, polite notice with the retry action, and resume on their own.

## Metadata and SEO

Titles and descriptions per route (written, not templated from the route name), canonical URLs, `sitemap.xml` and `robots.txt` (the gallery and `/analyses/*` excluded; `/analyses/*` also `noindex` in header and meta, as today), Open Graph and Twitter images that are original or generated from real analyzer output at build time (a rendered ledger or graph of ARCHMAP itself, never a stock image). No analytics or third-party tags.

## Reject-list review log

Recorded per surface when it is implemented (RDX-020): logo-removal result, graph-removal result, each decorative element and the information it carries, every number and its source. Not yet run: no surface is built.
