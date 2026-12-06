# ADR-0010: Keep 'unsafe-inline' in script-src for now

Status: Accepted (2026-12-06, Phase 4). Evaluates RDX-052; changes nothing in the CSP.

**Context.** `next.config.ts` sets script-src `'self' 'unsafe-inline'`, style-src `'self' 'unsafe-inline'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, with connect, font, img and worker limited to same origin (and `data:` or `blob:` where needed), and no third-party sources. The prompt asks to evaluate removing `'unsafe-inline'` from script-src with nonces or hashes and to adopt only if the cost is acceptable and tests prove nothing breaks.
Evidence: `docs/redesign/spikes/csp.mjs`, `evidence/p4/csp.json`, and a local time-to-first-byte comparison (below).

**Measurements (production build).**

- The 13 prerendered HTML pages contain 42 inline scripts and 18 distinct hashes; only 2 hashes appear on more than one page (the rest are per-page framework payloads). `/` alone has 6 inline scripts (133,189 B). Static HTML pages cannot share one hash list.
- The 4 dynamic routes (`/analyses/[id]*`) are rendered per request, so their inline payload is not known at build time at all.
- Cache and latency, localhost, 40 requests each, time to first byte: static `/docs` p50 0.75 ms and `/privacy` 0.71 ms with `Cache-Control: s-maxage=31536000` (CDN cacheable); dynamic `/analyses/demo-archmap` p50 2.2 ms and its insights page 2.4 ms with `Cache-Control: private, no-cache, no-store`. The local latency gap is small. **The real cost is that nonces would force the static pages to render per request and be sent no-store, losing the CDN cache.** That is the cost the existing comment in `next.config.ts` refers to.

**Decision.** Keep `'unsafe-inline'`. A nonce policy costs the static rendering and CDN caching of every page. A hash policy cannot be set from `next.config.ts`, because the hashes exist only after the build, differ per page, and are unknowable for dynamic routes. Neither is acceptable for the benefit available today.
**Why that is tolerable.** Inline script execution matters only if an attacker can inject markup. Repository-derived text is rendered through React (escaped), exports are sanitized (SVG sanitizer, escaped Markdown), `object-src 'none'`, `base-uri 'self'` and `frame-ancestors 'none'` hold, there are no third-party sources, and production has no `eval`.
**Do not weaken.** No new third-party script, font, frame or connection source. Phase 5 fonts are self-hosted through `next/font`. style-src keeps `'unsafe-inline'` only because of framework style injection.
**Revisit when** the framework supports static-output script hashing (not verified in this phase; the Next 16.5.0 notes were not read) or a deployment target makes per-request rendering cheap. The spike script is kept so the numbers can be rerun.

**Limits.** Local, single machine; no CDN involved; not measured on a real deployment; style-src was not evaluated.
