# Release checklist

A release is **verified locally** only when every row below has executed evidence. Rows marked owner need a person or real infrastructure; this repository cannot close them. Nothing is published or pushed without the owner's go.

## Repository (executed by the agent)

- [ ] `pnpm format && pnpm lint && pnpm typecheck` pass
- [ ] `pnpm test` passes (record the counts)
- [ ] `pnpm --filter @archmap/web test:e2e` passes in Chromium, Firefox and WebKit (record the counts)
- [ ] `pnpm --filter @archmap/web build` then `pnpm --filter @archmap/web check:bundle` passes
- [ ] `pnpm audit --audit-level high` reports no known vulnerabilities
- [ ] `pnpm demo:data` produces no diff (demo data is real analyzer output)
- [ ] `--reproducible` output is byte-identical across two runs (covered by `apps/cli/src/cli.test.ts`)
- [ ] `THIRD_PARTY_NOTICES.md` regenerated after any dependency change
- [ ] `CHANGELOG.md`, `docs/status.md`, `docs/redesign/STATE.md` and the gap ledger match what was executed

## Owner or infrastructure (not closable here)

- [ ] Docker: image builds for API, worker and web; `ARCHMAP_IT=1 pnpm vitest run tests/integration` passes
- [ ] Worker egress policy applied and `infrastructure/egress/verify-egress.sh` passes inside the worker
- [ ] Hosting, domain, TLS, DNS and CDN; `ARCHMAP_HTTPS_ONLY=1` build; secrets in the host's secret store
- [ ] Deployed smoke test (`docs/architecture/deployment.md`, release procedure)
- [ ] Manual accessibility run (`docs/a11y/manual-test-plan.md`) recorded in `docs/a11y/results/`
- [ ] Field Core Web Vitals, if the owner approves any measurement
- [ ] Owner decisions: ADR-0012 timeout default, LGPL libvips and EPL elkjs licenses, push, PR, merge, publish
