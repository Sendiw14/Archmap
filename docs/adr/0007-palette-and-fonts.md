# ADR-0007: Palette and fonts for the Ledger direction

Status: Accepted for implementation (2026-12-06, Phase 4). Amends spec 10.1 (base palette) and, by pointer, 10.2 (typography). Spec 21 and 24 reference the palette only through 10.1. Palette values stay provisional until Phase 5 wires them and the extended contrast test passes.

**Context.** ADR-0006 chose the Ledger. The spec's initial tokens (white `#FFFFFF`, accent `#476CF0`, Sora display) belong to the previous visual layer. Spec 10.1 asks for a white-dominant scheme and validated contrast; spec 10.2 asks for display, UI and mono families, licensed and subject to suitability.
Evidence: [tokens.css](../design/tokens.css), `docs/redesign/tools/contrast-check.mjs` (90 checks, 0 failing), `docs/redesign/evidence/p4/fonts.json`, [direction.md](../design/direction.md).

**Decision.**

- **Palette:** warm near-white paper (`#fffdf8`, `#f8f4ea`, `#efe9dc`), ink `#1c1a17`, secondary ink `#5a5347`, ink-blue action and selection `#1f3f8f`, red, teal and violet graph markers, as in tokens.css. This replaces the 10.1 values. It is still a white-dominant light scheme; the departure is a warm tint and a new accent. No dark theme until the first theme is verified.
- **Fonts:** display **Newsreader** (SIL OFL), a single static weight 500, Latin subset, through `next/font` (self-hosted, no runtime third-party request). Interface **Inter** and mono **JetBrains Mono** stay as installed. **Sora is retired.** Font weight 500 only for display; a second weight is added only with a recorded need.
- Fallback for the display face is size-adjusted (`size-adjust`, `ascent-override`, `descent-override`), which `next/font` generates for Google fonts.

**Measurements (Phase 4, `evidence/p4/fonts.json`, `docs/redesign/spikes/fonts.mjs`).**

| Item                                                                         | Bytes (latin woff2) |
| ---------------------------------------------------------------------------- | ------------------- |
| Sora variable (current, preloaded)                                           | 33,672              |
| Newsreader weight 500 static (chosen)                                        | 23,748              |
| Newsreader weight 400 to 700 variable, no optical size axis                  | 58,152              |
| Newsreader optical size and weight variable (200 to 800)                     | 131,848             |
| Inter latin (current, preloaded) / JetBrains Mono latin (current, preloaded) | 48,432 / 40,480     |

Preloaded latin fonts today: 122,584 B. With Newsreader 500 replacing Sora: 112,660 B (9,924 B less). The optical-size variable would add about 98 KB and is rejected for cost.
Layout shift in an isolated test page (Chromium, 1.6 Mbps, 150 ms RTT): 0.0141 with an unadjusted Times New Roman fallback, 0.0008 with the size-adjusted fallback (size-adjust 107.76 percent, ascent 68.21, descent 24.59 percent, derived from measured widths and the font's hhea metrics). Both are under 0.1; the adjusted fallback is kept.

**Dependency record (Newsreader).** Why: a distinct editorial serif gives the statement and headings the Ledger voice; Sora cannot. License: SIL Open Font License, per the license URL embedded in the font file (`scripts.sil.org/OFL`); the full text is re-checked from the upstream repository when the font is added in Phase 5. Maintenance: v1.003, Google Fonts v26 files. Bundle cost: 23.7 KB for one weight (above). Overlap: replaces Sora. Exit plan: change one `next/font` declaration; the roles in direction.md are family-independent.

**Limits and unverified.** The CLS test is an isolated page, not the real app; the real LCP and CLS are re-measured in Phase 5 with `measure.mjs`. Newsreader at small sizes is not used (display sizes only). The download for this spike came from Google Fonts with the owner's permission and stayed outside the repository.

**Consequences.** `contrast.test.ts` stops pinning the old palette and pins the new one (Phase 5). `docs/design/m3-demo.md` token text becomes historical. Marketing copy and imagery that assumed the blue-violet scheme are redone in Phase 7.
