# Architecture overview

```mermaid
flowchart LR
  CLI[apps/cli] --> AN[packages/analyzer]
  AN --> CA[packages/compiler-adapter]
  AN --> GC[packages/graph-core]
  AN --> GS[packages/graph-schema]
  GC --> GS
  CLI --> GC
  CLI --> GS
  CA --> TS[(ts-morph / TypeScript 6)]
```

Pipeline: **scan** (root-confined walk, budgets) → **extract** (syntax-only parse per file) → **resolve** (virtual FS, nearest tsconfig) → **build graph** (sorted nodes/edges) → **algorithms** (SCC, findings) → **serialize** (JSON / Markdown).

Built: `apps/web` (Next.js) consumes graph JSON and the hosted API; `apps/api` (Fastify) and `apps/worker` (BullMQ) run the same analyzer on public GitHub archives in an isolated child process and container. Deployment is not done (see `docs/status.md`). The analyzer has no dependency on any of them.
