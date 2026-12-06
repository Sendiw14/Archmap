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
| Web production image                                      | `docker compose --profile web up -d --build web`                                             | **Not completed**: the image build stalled at `pnpm install` inside the build (252 of 259 packages after more than 30 minutes of network download) and I stopped it. OPS-006 stays Blocked |

## Not covered

- The drills ran at the API level. The redesigned UI was not observed during them (RDX-059 asks for that).
- Worker kill happened before the job started, not during `fetching`, because the fixtures source finishes in under a second. The v1 run on 2026-11-22 killed a worker mid-fetch.
- Live GitHub imports were not rerun (real network egress, not approved here).
- The egress policy was not applied; `verify-egress.sh` was not run (needs a deployment network).
