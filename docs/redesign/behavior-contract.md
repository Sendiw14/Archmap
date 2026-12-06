# Behavior contract (baseline 0eeedf8)

The redesign replaces the visual and interaction layer. Everything below is preserved unless a
recorded decision (ADR plus an edit to this file) changes it. Each item states how it is
enforced today. "Source" is the file read in Phase 0 on 2026-12-06; "Test" names the
suite that asserts it; "none found" means no dedicated assertion was found and the item
needs one before P5.

## Routes

| Route                                                                                 | Rendering (`next build` output)                             | Notes                                                   |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------- |
| `/`                                                                                   | static                                                      | graph previews laid out with ELK at build time          |
| `/demo`                                                                               | static shell, client workspace                              | same `Workspace` component as the product               |
| `/import`                                                                             | static shell, client form                                   | `?repo=` and `?ref=` prefill                            |
| `/analyses/[id]`                                                                      | dynamic (server-rendered on demand shell, client workspace) | ids: hosted uuid, `demo-<sample>`, `demo-synthetic-<n>` |
| `/analyses/[id]/insights`, `/files`, `/report`                                        | dynamic, share one provider per analysis                    | tab switch never refetches or re-polls                  |
| `/docs`, `/docs/{getting-started,cli,architecture,analysis-coverage,troubleshooting}` | static                                                      |                                                         |
| `/privacy`, `/security`                                                               | static                                                      |                                                         |
| `/robots.txt`                                                                         | static                                                      | allow `/`, disallow `/analyses/` and `/v1/`             |
| not-found, `error.tsx`, `global-error.tsx`                                            |                                                             | recovery action on each                                 |

Samples: `archmap`, `circular`, `monorepo`, `type-cycle` (demo JSON in `apps/web/src/demo-data`).
Synthetic: `demo-synthetic-100|500|1000|5000`, labelled "Synthetic benchmark graph".

## Query parameters

| Route                  | Parameter     | Behavior                                                                                                                                     |
| ---------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `/import`              | `repo`, `ref` | prefill the two fields (source: `import-form.tsx`); validation runs on submit                                                                |
| `/analyses/[id]`       | `node`        | select a module on arrival (source: `workspace-page.tsx`); `/demo` does not read query parameters (verified by reading `demo-workspace.tsx`) |
| `/analyses/[id]`       | `cycle`       | `first` selects the first cycle, otherwise a cycle id (source: `workspace.tsx` line 384)                                                     |
| `/analyses/[id]/files` | `node`        | selected file                                                                                                                                |

Every parameter is user-controlled input: it is only compared against ids from the validated graph and never
rendered as markup. Test: `e2e/workspace.spec.ts` lines 45 to 102 (deep links on `/analyses/demo-circular`). A `?node=` value that is not in
the graph is a required edge case (prompt section 15); no dedicated test was found: needs one.

## Keyboard shortcuts

Handler: `workspace.tsx` lines 400 to 430, one `keydown` listener on `window`.

| Key      | Effect                                                            | Suppressed when                                                  |
| -------- | ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| `/`      | focus module search, opening the left panel on wide screens       | typing in a field, a `role="dialog"` is open, Ctrl/Meta/Alt held |
| `F`, `f` | fit graph (graph view only)                                       | same                                                             |
| `?`      | open help dialog                                                  | same                                                             |
| `Escape` | leave full screen, else clear selection; dialogs close themselves | search box handles its own Escape when it has a query            |

Other keyboard contracts: tabs (Arrow, Home, End), list rows (ArrowUp, ArrowDown, Home, End, Enter), explorer tree,
search combobox (ArrowUp, ArrowDown, Enter, Escape), splitter (ArrowLeft, ArrowRight, Home, End), graph nodes
(focusable, Enter or Space selects), drawer and dialog (focus trap, Escape, focus restore). Test: `e2e/workspace.spec.ts`,
`e2e/a11y.spec.ts`.

## Storage

| Key                           | Store          | Meaning                                                                                   |
| ----------------------------- | -------------- | ----------------------------------------------------------------------------------------- |
| `archmap.demo.tour-dismissed` | localStorage   | `"1"` after the demo walkthrough is dismissed                                             |
| `archmap.manage.<analysisId>` | sessionStorage | `"1"` if the create response said `canManage`; controls Cancel and Delete visibility only |

Both are wrapped in try/catch: unavailable storage hides management buttons and shows the walkthrough. Test: `lib/api/session.ts`
covered by `client.test.ts`; storage-unavailable path has no browser-level test (needs one).

## Management cookie and `canManage`

- The management capability is an HttpOnly, SameSite=Strict cookie set by the API. The page cannot read it.
- `POST /v1/analyses` returns `canManage`. The UI stores it per analysis in `sessionStorage`. The server authorizes every
  cancel and delete; a 401 clears the flag and shows a message.
- Share copies the plain URL only, never a credential.
- A reused cached result carries no management capability.
- Lost cookie means lost delete rights until the 24 h expiry. This is stated in the UI and on `/privacy`.
- Do not change HttpOnly handling except through a reviewed change.

## Same-origin API contract

`next.config.ts` rewrites `/v1/:path*` and `/health/:path*` to `ARCHMAP_API_URL` (default `http://localhost:4000`). Rewrites are
fixed at build time. The browser only talks to its own origin, which keeps the cookie and the API Origin check working.
`credentials: "same-origin"` on every call.

| Call                                          | Used for                                          |
| --------------------------------------------- | ------------------------------------------------- |
| `POST /v1/analyses`                           | create; body validated by `CreateAnalysisRequest` |
| `GET /v1/analyses/:id`                        | poll summary                                      |
| `GET /v1/analyses/:id/graph`                  | graph, validated with `ArchmapGraph` (zod)        |
| `GET /v1/analyses/:id/report?format=markdown` | server-built Markdown                             |
| `POST /v1/analyses/:id/cancel`                | cancel (only when `canManage`)                    |
| `DELETE /v1/analyses/:id`                     | delete (only when `canManage`)                    |
| `GET /health/ready`                           | degraded-service advisory on `/import`            |

Polling (`lib/api/poll.ts`): first poll immediate; then `min(5000, 1000 + polls * 500)` ms; after a failure
`min(15000, 2000 * 2^(failures-1))` ms; stalls after `MAX_FAILURES = 5` consecutive failures with a retry action; stops on
result and terminal states. In-flight requests are aborted on unmount (`provider.tsx`). No `visibilitychange` handling exists in
`provider.tsx`: polling continues in a hidden tab (prompt section 11 requires visibility handling; seeded as gap G-REL-01). Test: `lib/api/poll.test.ts`,
`e2e/errors.spec.ts`.

## Analysis states

Queued, fetching, analyzing, persisting (real phases, elapsed time, no percentage), completed, completed with limitations,
failed (reason and next step), cancelled, expired (HTTP 410), not found (404), not ready (409, keeps polling), stalled network
(retry), invalid graph (recoverable screen, CLI named). Test: `e2e/errors.spec.ts`, `e2e/a11y.spec.ts` (axe on every state).

## Error-code mapping

`ERROR_COPY: Record<ErrorCode, ErrorCopy>` in `apps/web/src/lib/api/errors.ts`: one title, one message and exactly one
recovery action (`retry`, `edit`, `wait`, `cli`, `none`) per code. The `Record` type makes a new contract code a compile error.
Codes at baseline (19): invalid_request, invalid_repository, unsupported_provider, repository_not_found,
repository_not_public, ref_not_found, rate_limited, github_unavailable, imports_disabled, queue_full, service_unavailable,
not_found, expired, not_ready, unauthorized, conflict, limit_exceeded, analysis_timeout, internal. Plus client-side network
failure. 429 uses `Retry-After`; 503 `service_unavailable` is retryable. Test: `e2e/errors.spec.ts`, `e2e/import.spec.ts`.

## Exports and provenance labels

| Export   | Filename                    | Provenance                                                                                                                                                                        |
| -------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JSON     | `archmap-<stem>-graph.json` | the validated graph as received                                                                                                                                                   |
| Markdown | `archmap-<stem>-report.md`  | "Source: ARCHMAP service" (server) or "generated in this browser" (same renderer, `toMarkdown`); on demo data or server failure the browser path is used and the source is stated |
| SVG      | `archmap-<stem>-graph.svg`  | built from layout data; the sanitizer refuses script, foreignObject, style, event attributes, hrefs, data: URLs, DOCTYPE                                                          |

Exported text is escaped. A dedicated test that Markdown reports escape `|`, backtick, `<`, `>` does not exist (partial only); it
is a seeded gap. Test: `lib/workspace/workspace.test.ts` (sanitizer with hostile names).

## Indexing and metadata

- Everything under `/analyses/` is noindex three ways: `robots` metadata in `app/(app)/analyses/[id]/layout.tsx`, the
  `X-Robots-Tag: noindex, nofollow` header, and the robots.txt disallow.
- Security headers on every path: CSP (script-src `'self' 'unsafe-inline'`, no third-party sources, `worker-src 'self' blob:`,
  `frame-ancestors 'none'`), Referrer-Policy, nosniff, X-Frame-Options DENY, Permissions-Policy, COOP same-origin; HSTS and
  `upgrade-insecure-requests` only when `ARCHMAP_HTTPS_ONLY=1`. The redesign keeps the policy at least this strict.

## Graph semantics the UI must keep

Edge direction is importing module to imported module. Pan, zoom, fit, reset, selection, importer and imported highlighting,
direction filters, runtime and type-only toggles, folder and package grouping (lossless aggregation above 400 file nodes), search
with highlight, cycle investigation, `dependencyPath` and `potentialImpact` from `graph-core`, inspector with
file:line:column evidence and statement, copy path, id and location, open in Files, sanitized SVG export, deep links, full screen,
resizable panels, keyboard graph navigation, list view. The UI never shows an edge without evidence, never shows an unresolved
import as resolved, never infers a relationship. Wording: "potential change impact", never "will break". Demo data is labelled
demonstration data with its generating command; synthetic graphs are never presented as analyzer output.
