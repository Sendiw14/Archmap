# Docker layers, run 2026-12-06 and 2026-12-07

Environment: colima VM started by `colima start` (Docker 29.5.2), Apple M4, compose stack from `infrastructure/docker-compose.yml` with `ARCHMAP_SOURCE=fixtures` (no GitHub egress): Postgres 17.6, Redis 7.4, SeaweedFS 3.97, API and worker images rebuilt from commit f296aa7 (hardened: read-only root FS, `cap_drop: ALL`, `no-new-privileges`).

## Results

| Layer                                                    | Command                                                                                      | Result                                                                                                  |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Stack build and start                                    | `docker compose -f infrastructure/docker-compose.yml up -d --build`                           | all five services healthy; API `/health/ready` 200                                                      |
| Integration tests against the real stack                 | `ARCHMAP_IT=1 ARCHMAP_API_URL=http://127.0.0.1:4100 pnpm vitest run tests/integration`        | 7 passed                                                                                                 |
| Postgres stopped                                          | `docker compose stop postgres` (see `drills.sh`, `drills.log`)                               | `/health/ready` 503, `/health/live` 200, `POST /v1/analyses` 503 `service_unavailable` with `retry-after: 30`; recovered to 200 after start; API and worker restarts 0 |
| Redis restarted                                           | `docker compose restart redis`                                                               | readiness back to 200; next submission completed                                                         |
| Worker killed, job submitted while down, worker restarted | `docker kill archmap-worker-1`, then submit, then `docker compose start worker`             | job stayed `queued` while the worker was down, then `completed`                                         |
| Management capability                                     | `DELETE` and `POST .../cancel` without the cookie                                            | 401 for both; the analysis stays readable (200). Delete with the cookie is covered by the integration test, not by this script |
| Web production image | `docker compose --profile web up -d --build web` | Built on the third attempt (2026-12-07). Attempt 1 stalled at `pnpm install` (252 of 259 packages, slow network) and was stopped. Attempt 2 failed at `next build` (defect 1 below). Attempt 3 built; the container then crash-looped (defect 2 below) until fixed, and is healthy. OPS-006 stays Blocked (no deployment) |
| Deployment smoke through the web origin | `curl` against `http://localhost:3000` | all page routes 200; security headers present; `POST /v1/analyses` through the web origin rewrite returned 202 and the analysis completed; container runs as uid 1000; `touch /app/x` fails with read-only file system |
| Real UI import path (RDX-058) | Playwright script driving the redesigned UI at `http://localhost:3000` against the fixtures source | submitted `archmap-fixtures/barrel` from the import form, reached `/analyses/<id>`, workspace showed 4 modules, Insights, Files and Report tabs rendered, Delete then Delete permanently returned 200, reloading the deleted analysis no longer showed the workspace, 0 console errors. Repository was a fixture, not a public GitHub repository |

## Defects found by the image run

1. `.dockerignore` at the repository root excluded `apps/web/*` and only re-included `package.json`, so the image build copied no web sources and `next build` failed with "Couldn't find any `pages` or `app` directory". Fixed by re-including `apps/web/src`, `next.config.ts`, `tsconfig.json` and `postcss.config.mjs`. Nobody had built the image before, so CI's web-image job (added in P9, never run) would have failed the same way.
2. The final stage of `infrastructure/Dockerfile.web` started the server through `pnpm exec`, which makes corepack write to `/home/node/.cache`; the container is non-root with a read-only filesystem, so it crash-looped on `ENOENT mkdir`. Fixed by running `node node_modules/next/dist/bin/next start` directly.

## Origin note

The same UI script timed out when pointed at `http://127.0.0.1:3000`: the compose default `WEB_ORIGINS` is `http://localhost:3000`, and the API answers 401 to a state-changing request from any other origin (checked with `curl`: 401 for `127.0.0.1`, 202 for `localhost`). This is the intended origin check, not a defect; use `localhost` or set `WEB_ORIGINS`.

## Not covered

- The drills ran at the API level. The redesigned UI was not observed during them (RDX-059 asks for that). The UI run above was a normal import, not an outage.
- Worker kill happened before the job started, not during `fetching`, because the fixtures source finishes in under a second. The v1 run on 2026-11-22 killed a worker mid-fetch.
- The UI run used the fixtures source, so a real public GitHub repository was not imported. Live GitHub imports were not rerun (real network egress, not approved here).
- The egress policy was not applied; `verify-egress.sh` was not run (needs a deployment network).
