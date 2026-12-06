# ADR-0009: CSS first for motion; Motion 14 stays; no GSAP, no smooth-scroll library, no 3D

Status: Accepted (2026-12-06, Phase 4). Covers animation, scroll storytelling, GSAP, smooth scrolling and 3D or GPU effects of prompt section 10 (RDX-048, RDX-050).

**Context.** [motion.md](../design/motion.md) specifies transform and opacity only, no scroll hijack, position-based scroll steps, one animation authority per element. The installed library is `motion` 14.14.0, used only by `Reveal` (`components/marketing/reveal.tsx`). Motion 15.0.1 exists; the prompt says to upgrade only for a concrete need.
Evidence: `docs/redesign/spikes/animation.mjs`, `evidence/p4/animation.json`.

**Measurements.** Feature detection in the three installed Playwright browsers (Chromium 159.0.8154.6, Firefox 159.0, WebKit 27.2), 2026-12-06:

| Feature                                                                                    | Chromium | Firefox | WebKit |
| ------------------------------------------------------------------------------------------ | -------- | ------- | ------ |
| `animation-timeline: view()` and `scroll()`, `animation-range`                             | yes      | yes     | yes    |
| View Transitions API (same document)                                                       | yes      | yes     | yes    |
| Cross-document view transitions                                                            | yes      | **no**  | yes    |
| `@starting-style`, Web Animations, IntersectionObserver, `scrollend`, reduced-motion query | yes      | yes     | yes    |

Frame cost of the hero contract (60 SVG groups, opacity 0 to 1, 28 ms stagger, 480 ms), two runs (the evidence file holds the second): Chromium 145 to 146 frames, p50 16.7 ms, p95 16.7 to 16.8 ms, max 16.8 ms, unchanged at 4x CPU throttle. Firefox p50 9.1 then 8.3 ms, max 16.7 then 9.2 ms.
**WebKit headless varied between runs**: the first run recorded 49 frames in 2.4 s with one 1,594 ms gap; the second recorded 141 frames, p50 17 ms, p95 18 ms, max 78 ms. The first run's gap was not reproduced and is unexplained, so no WebKit frame-time claim is made beyond "plausible at 60 Hz in one of two runs".

**Decision.**

1. **CSS keyframes and native scroll-driven animation** (`animation-timeline: view()`) drive the new marketing sequences, behind `@supports`, with the final pose as the fallback (static, complete, readable with no JavaScript). This also satisfies RDX-029 because the CSS fallback is the default state.
2. **Motion stays pinned at 14.14.0**, used only for what CSS cannot do (the existing `Reveal`, interruptible orchestration). **Motion 15 is not adopted**: there is no concrete need and its migration notes were not read in this phase. One authority per element; never both CSS and Motion on the same element.
3. **GSAP is not added.** CSS scroll-driven animation is supported in all three engines tested, so the "measured gap" condition is not met. Revisit only if a signature moment needs scrubbing that CSS and Motion cannot deliver at quality.
4. **No smooth-scroll library** (Lenis or similar): scroll hijack, input latency and accessibility risk, no owner-approved case.
5. **View Transitions are not used** for navigation: page-to-page motion is rejected in motion.md (instant is correct for a tool), and Firefox lacks cross-document support.
6. **No 3D, WebGL or shader effects.** No effect in this design carries meaning that SVG cannot (the hero graph is server-rendered SVG), so RDX-050 has nothing to satisfy. If one is proposed later it needs meaning, a static fallback, context-loss handling, offscreen pause and a reduced-motion still frame.

**Limits.** Feature detection and a synthetic opacity test, not the real hero; scroll-driven behavior in real layouts (sticky pins, steps) is judged in Phase 7; Safari on real devices is untested. The first WebKit run's gap is unexplained and was not reproduced.

## Amendment 1 (Phase 7, 2026-12-06): the CSS decision, tested in the real layout

**What changed.** `Reveal` is a plain server component that adds the class `am-reveal`. In `globals.css`, inside `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`, that class runs a scrubbed opacity and 14 px translate over `entry 0% to entry 45%`. Everywhere else the element is in its final pose. The cycle-closing sequence on the landing page uses the same mechanism per edge. No script, observer or timer is involved.

**Why it closes G-XB-01.** The animation is a function of scroll position. A section that a fast scroll skips is past its range, so it is complete; there is no event to miss and no hidden state to leave behind. The WebKit scroll test, which had been `test.fixme`, now runs in all three engines and passes.

**Consequences.** `motion` 14.14.0 has no importer left in `apps/web`. It stays in `package.json` for now because removing it changes the shared lockfile; the owner decides. The "one animation authority per element" rule is trivially met. Between the P0 baseline and now, first-load JavaScript on `/` went from 1,061.4 to 997.1 KiB decoded (337.5 to 313.7 KiB gzip), which includes earlier phases' changes, so the part due to this change is not isolated.

**Not decided here.** Scrubbed reveals read as slower on a slow scroll than a timed one; no user testing was done. `animation-range` with custom properties (the per-edge ranges) works in the three installed engines; older browsers fall back to the final pose.
