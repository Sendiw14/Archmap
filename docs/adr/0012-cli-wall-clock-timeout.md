# ADR-0012: CLI wall-clock timeout

Status: Accepted (2026-12-06, Phase 9). Closes gap G-SEC-06. Changes CLI behavior only; the graph contract, analyzer output and `SCHEMA_VERSION` are unchanged.

**Decision.** `archmap analyze` gains `--timeout <seconds>` (positive integer, default 600). The limit is checked cooperatively from the analyzer's per-file progress callback. When it passes, the CLI prints `error: analysis exceeded the N s time limit; ...` and exits with code 1 (analysis failed).

**Why cooperative.** The analyzer is synchronous and in-process. A child process or worker would add a second execution path to the CLI and change how the output is produced, which risks the byte-identical `--reproducible` guarantee. A callback check changes nothing in the output of a run that finishes in time.

**Known limit.** The check runs between files, so a single file can overshoot by its own parse time. One file is already bounded by `--max-file-bytes` (2 MiB by default). A hard kill of a stuck parse is not provided locally; the hosted worker already enforces a parent-side timeout on an isolated child process (`analyze-child.ts`).

**Verification.** Unit test of `deadlineCheck` with a fake clock, CLI tests for `--timeout 0` (usage error, exit 2) and for a generous `--timeout` leaving output byte-identical.
