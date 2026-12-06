# Design system

Tokens: [tokens.css](tokens.css) (proposed; wired in Phase 5). Direction: [direction.md](direction.md). Motion: [motion.md](motion.md). Quality contract: [quality-contract.md](../redesign/quality-contract.md).
Requirements: RDX-021 to RDX-028.

## Token layers

| Layer     | What                                                                            | Rule                                                                                                        |
| --------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Primitive | `--ref-*` raw values (paper, stone, ink, blue, red, amber, teal, violet, green) | Never used in a component. Changing one is a palette change and needs ADR and contrast run.                 |
| Semantic  | `--color-*`, type, spacing, radius, z-index, density, motion                    | Components use only these. Named by role (`--color-danger`), never by hue.                                  |
| Component | `--btn-*`, `--table-*`, `--node-*` defined next to the component                | Derive from semantic tokens; exist only when a component needs a variant the semantic layer cannot express. |

Density modes: `comfortable` (default) and `compact` (workspace panels and tables). Compact changes row and control heights only (`--row-h-compact` 28 px, `--control-h-compact` 32 px). Both keep targets at or above 24 px (`--touch-min`); primary mobile controls use `--touch-primary` (44 px).
Grid: 12 columns from `md`, 4 below; page container `--container-page` (72rem), prose `--container-prose` (44rem), wide data `--container-wide` (90rem). Spacing is the 4 px base on a 4 and 8 rhythm.

## Contrast rules (RDX-022)

`apps/web/src/styles/contrast.test.ts` is kept and extended in Phase 5: every text pair at 4.5:1 or better, every graphic and control boundary at 3:1 or better, on all three surfaces, for every graph category color.
The proposed tokens pass the draft checker today (`node docs/redesign/tools/contrast-check.mjs`: 90 checks, 0 failing; tightest margin is warning text on warning-soft at 4.88). Decorative `--color-line` is 1.2 to 1.5:1 and is never the only cue for a boundary.
The existing test pins the spec 10.1 palette; Phase 5 replaces that assertion with the new palette under the ADR that amends spec 10.1, 21 and 24 (RDX-015). Forced-colors and `prefers-contrast` modes are not yet checked (added in the quality contract).

## Primitives decision (RDX-024)

Default: **harden the existing hand-written dialog, tabs, toast, tooltip and focus trap** (all tested today). No headless library is adopted unless the Phase 5 accessibility parity tests (focus return, trap, escape, aria-modal, live-region announcements, roving tabindex) fail on the existing code.
If one is adopted it is exactly one of Radix, React Aria or Base UI, chosen by test parity, bundle cost, maintenance and license; never two. New primitives needed for the redesign (popover, disclosure, bottom sheet, segmented control, combobox, sortable table) are built on the same conventions and tested the same way.

## Component inventory

Each component is documented in its own section of the gallery route and carries: purpose, variants, states (default, hover, focus-visible, pressed, selected, disabled, loading, error), props, accessibility contract and tests. "Exists" means a tested implementation exists today in `apps/web/src/components`.

| Component                     | Purpose                                                  | Variants                          | Accessibility contract (summary)                                                                                                                                                                                                     | Status            |
| ----------------------------- | -------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| Button, IconButton            | Actions. Labels start with a verb.                       | primary, secondary, quiet, danger | Native button; icon-only has an accessible name and a tooltip with the shortcut hint; 44 px on primary mobile                                                                                                                        | Restyle           |
| Shortcut chip (`Kbd`)         | Shows a keyboard shortcut next to a control              | inline, tooltip                   | `<kbd>`; never the only way to reach the action                                                                                                                                                                                      | Exists, restyle   |
| Search combobox               | Module search with highlight                             | workspace, files                  | ARIA 1.2 combobox, listbox popup, live region for result count, Esc clears                                                                                                                                                           | Exists, restyle   |
| Tabs                          | Switch views (Ledger, Graph; Explorer, View, Cycles)     | line                              | Roving tabindex, arrow keys, `aria-controls`, panels labelled                                                                                                                                                                        | Exists            |
| Segmented control             | Direction, grouping, density                             | 2 to 4 options                    | Radio group semantics, arrow keys, visible selected state not by color alone                                                                                                                                                         | New               |
| Dialog                        | Confirm, help, destructive confirmation                  | confirm, help, destructive        | Focus trap, return focus, Esc, `aria-modal`, names what will happen                                                                                                                                                                  | Exists            |
| Drawer, bottom sheet          | Panels on tablet; inspector on mobile                    | side, bottom                      | Dialog semantics when modal; drag handle is optional, a close button always exists; no mandatory dragging                                                                                                                            | Drawer exists     |
| Popover, tooltip              | Short help and hover evidence preview                    | tooltip, popover                  | Tooltip on focus and hover, dismissible with Esc; interactive content only in popovers                                                                                                                                               | Tooltip exists    |
| Toast                         | Transient feedback (copied, exported)                    | info, success, error              | Polite live region; never the only place an error appears                                                                                                                                                                            | Exists            |
| Disclosure                    | FAQ, advanced options, long evidence lists               | single                            | Native `details` or button with `aria-expanded`                                                                                                                                                                                      | Exists (FAQ)      |
| Ledger table                  | Imports, importers, cycle edges, unresolved imports      | sortable, dense                   | Real table semantics, `aria-sort`, row focus, tabular numerals, virtualized only with correct row counts announced                                                                                                                   | New (spike gate)  |
| Tree                          | Explorer                                                 | folder, package                   | ARIA tree, roving focus, type-ahead, expand and collapse by arrow                                                                                                                                                                    | Exists            |
| Module list at scale          | Large module lists                                       | list view                         | Total count and position announced; keyboard reaches every item. Today it renders the first N rows with a show-more control (`slice(0, limit)`), not windowing; windowing is decided in the P4 spike against the 5,000-node baseline | Partial           |
| Status pill, finding tag      | Job state, severity, finding category                    | status, severity                  | Text always present; color is supplementary                                                                                                                                                                                          | Restyle           |
| Callout                       | Limitations, degraded service, advisory                  | info, warning, error              | `role=note` or `role=alert` only when urgent; never blames the user; offers one recovery                                                                                                                                             | Exists            |
| Code block                    | Code and commands with copy, line-anchored evidence      | block, statement                  | Copy button with live confirmation; horizontal scroll region is focusable and labelled                                                                                                                                               | Exists, restyle   |
| Skeleton, loader, inline busy | Loading by duration                                      | skeleton, inline                  | None under about 100 ms; inline spinner to about 1 s; skeleton beyond; `aria-busy`                                                                                                                                                   | Exists            |
| Empty and error state         | Meaningful absence and failure                           | per section                       | Says what is missing and what to do next; focus moves to heading on route errors                                                                                                                                                     | Restyle           |
| Real-phase progress list      | Analysis status: queued, fetching, analyzing, persisting | in-progress                       | Ordered list, current phase marked with text, elapsed time as text, no percentage                                                                                                                                                    | Restyle           |
| Evidence row                  | One statement with location and kind                     | inspector, ledger, report         | Statement is text, copyable; location is a link to the Files row                                                                                                                                                                     | New               |
| Numbered balloon              | Marks the selected edge; number matches the ledger row   | edge only                         | Decorative on the canvas; the number is also text in the row                                                                                                                                                                         | New (graph spike) |
| Legend                        | Always-reachable key to node kinds, edge kinds, markers  | popover, panel                    | Reachable by keyboard from the graph toolbar; uses the same glyphs as the canvas                                                                                                                                                     | Exists, redo      |
| Panel splitter                | Resize left panel and inspector                          | vertical                          | Separator with `aria-valuenow`, arrow keys, Home and End, double-click reset                                                                                                                                                         | Exists            |

A command palette is **not** in the inventory. It must pass the feature gate in prompt section 16 (a real, evidenced need that search, shortcuts and the ledger do not already meet); none is recorded, so it is deferred.

## Gallery route (RDX-025)

`/__gallery` (name provisional) renders every component in every state, in both densities, at the seven test widths, for the visual tests. It is excluded from production builds (guarded in `next.config` and by a build-time check that the route is absent from `.next` output) and disallowed in robots. Phase 5 builds it.

## Graph visual language (RDX-026)

Node kinds are told apart by shape and stroke before color:

| Kind              | Shape and stroke                             | Glyph          | Label                                     |
| ----------------- | -------------------------------------------- | -------------- | ----------------------------------------- |
| Source file       | Rectangle, 1 px ink border                   | module         | File name (middle ellipsis), package line |
| Package           | Rectangle, 2 px ink border, notched top-left | package        | Package name, module count                |
| External package  | Rectangle, dotted border, `elevated` fill    | package (open) | Package name, "external"                  |
| Node built-in     | Rounded rectangle, 1 px border               | module (open)  | `node:` name, "built-in"                  |
| Unresolved import | Rectangle, dashed amber border, `?` glyph    | unresolved     | Specifier, "unresolved" and the reason    |
| Group             | Stacked rectangle (two offset borders)       | package        | Folder or package, member count           |

Edge kinds by stroke pattern and end marker: runtime static (solid, arrowhead), type-only (dashed, arrowhead), dynamic literal (dotted, arrowhead), require (short hatch, arrowhead), re-export (solid with double tick, arrowhead).
Markers: runtime cycle (red loop glyph, thick edge), type-only cycle (teal loop glyph, dashed edge), hotspot (violet diamond), unresolved (amber `?`).
States: selected (accent border and weight 2), importer (blue incoming edges and a left tick), imported (ink outgoing edges and a right tick), impact path (violet edges with a path-order number), dimmed (opacity 0.35 for unrelated nodes and edges, labels stay readable), search match (match fill with ink text, ring).
A legend is always reachable from the toolbar and from the keyboard (`?` opens help which contains it). Direction is importer to imported; the dense-overview layout must preserve left-to-right or state plainly why not (G-UX-05).
Every label is at least 11 px as rendered at default zoom on 1x and 2x displays; this is tested in the quality contract (2x was not measured in Phase 3).

## Iconography (RDX-027)

One set of original SVG glyphs for domain concepts: module, package, cycle, impact, evidence, unresolved, runtime, type-only. Drawn on a 16 px grid with a 1.5 px stroke, square caps, no fill, so they match the Ledger's ruled look.
Utility icons (chevron, close, copy, search, external link, menu) may come from an existing icon library only if stroke weight and corner treatment match; otherwise they are drawn in the same set.
Decorative icons are `aria-hidden`; icons that convey meaning have a text label beside them or an accessible name. Provenance and licenses are logged in `docs/design/icons.md` when the set is made (Phase 5). The existing hand-drawn marketing illustrations are reviewed against the reject list in Phase 7.

## Tests per component

Unit (Vitest and Testing Library) for behavior and ARIA; Playwright plus axe for each state in the gallery; keyboard flow tests for composite widgets; contrast test for tokens; visual capture at the seven widths. Coverage per component is listed in the gallery's table when it is built; no component is marked Verified without an executed test (traceability rule).
