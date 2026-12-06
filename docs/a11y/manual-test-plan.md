# Accessibility manual test plan (A11Y-003)

Status: **plan only. No manual run has been performed.** A11Y-003 stays Proposed until a person runs the matrix below and records results in `docs/a11y/results/<date>.md`. Automated coverage that supports it: axe on every route (`e2e/a11y.spec.ts`) and `e2e/a11y-extended.spec.ts` (reflow at 320 px, text spacing, forced colors, keyboard traversal).

## Matrix

| Screen reader | Browser         | Platform |
| ------------- | --------------- | -------- |
| VoiceOver     | Safari          | macOS    |
| NVDA          | Firefox, Chrome | Windows  |
| TalkBack      | Chrome          | Android  |

## Flows (each in every row of the matrix)

1. Landing: read headings in order; reach the hero statement, the Import and Demo links; no content announced twice.
2. Import: fill the form with the keyboard, submit with an invalid URL, hear the error announced and focus move to it.
3. Analysis progress: start a fixture analysis; phase changes are announced politely, no percentage is spoken.
4. Workspace graph: reach the graph region, move between modules with the keyboard, select one, hear name, counts and path; open the inspector; expand a group with Enter.
5. Insights and Report: tables have headers and captions; cycle evidence rows read as file, line, specifier.
6. Dialogs (Help, Cancel, Delete): focus moves in, Escape closes, focus returns to the trigger.
7. Failed analysis: the error summary and the recovery action are announced and reachable.

## Other checks

- Zoom to 200% and 400%: nothing is lost, no horizontal page scroll (automated at 320 px; confirm visually at 400% on a desktop).
- Windows High Contrast / forced colors: edges, selection and focus remain distinguishable (automated check covers layout only, not legibility).
- Reduced motion on: no movement, state changes still visible.
- Touch targets at 390 px: at least 24 by 24 CSS px, 44 where space allows.

## Recording

For each row and flow: pass, fail or not run, the exact screen reader and browser versions, and the defect with a reproduction. Failures become gap-ledger rows.
