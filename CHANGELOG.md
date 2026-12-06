# Changelog

All notable changes. Dates are 2026. The analyzer and graph schema (`SCHEMA_VERSION` 1.0.0) are unchanged by the redesign unless stated.

## Unreleased: redesign (branch `redesign/v2`, not merged, not published)

### Security

- `tar` 7.5.23 to 8.1.3 in the hosted extraction path; `minimatch` and `cross-spawn` pinned to patched versions. `pnpm audit` is clean.
- Markdown reports neutralize newlines, brackets, backslashes and backticks from repository-controlled text.
- A pathological file under the size cap (deep nesting) now yields a `parse-error` diagnostic instead of failing the whole analysis (ADR-0013).

### Added

- CLI `--timeout <seconds>` (default 600), checked between files (ADR-0012).
- Ledger visual direction across the site and workspace: statement block, ruled lists, serif display type, CSS scroll-driven reveals.
- Hosted flow: cancel confirmation, recovery actions for failed jobs, polling that pauses in hidden tabs, one E2E test per error code.
- Web production image (`infrastructure/Dockerfile.web`), compose `web` profile, worker egress isolation artifacts (`infrastructure/egress/`). The web image has since been built and run locally (2026-12-07); the egress artifacts have not been applied.
- Accessibility: automated reflow, text-spacing, forced-colors and keyboard checks; manual test plan (not yet run by a person).
- Bundle-size budget check (`pnpm --filter @archmap/web check:bundle`), memory-growth test, parser stress benchmark.
- `THIRD_PARTY_NOTICES.md`.

### Changed

- The web app no longer triggers a CSP `eval` violation in Firefox: zod's parser compiler is turned off (G-XB-03).
- Dense grouped overviews of large graphs open as a packed grid with many groups in view (ADR-0014); edges appear when a module is selected.
- On phones the workspace header actions fit one row, the workspace placeholder keeps its height, and the import page shows the service-health notice below the form, so the page no longer shifts while loading. The demonstration banner is part of the server HTML.

### Documentation

- `docs/status.md` rewritten; final audit in `docs/redesign/final-audit.md`; README numbers and screenshots refreshed.

### Known limits

- No production deployment, no screen-reader run, no field performance data. See `docs/redesign/gap-ledger.md` and `docs/status.md`.
