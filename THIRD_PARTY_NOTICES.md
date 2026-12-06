# Third-party notices

Production dependencies of the workspace, generated from `pnpm licenses list --prod --json` on 2026-12-06. Regenerate on every dependency change. This list is a record of declared licenses, **not legal advice**; full license texts ship with each package in `node_modules`.

## Needs owner attention

- `@img/sharp-libvips-*` (LGPL-3.0-or-later): a dynamically linked native library used by Next.js image optimization. Review before distributing a bundled image.
- `elkjs` (EPL-2.0 OR GPL-3.0-or-later): used under EPL-2.0. Confirm the choice of EPL-2.0 is acceptable.
- `caniuse-lite` (CC-BY-4.0): browser-support data used by the build toolchain; attribution is satisfied by this notice.

## Fonts and icons

| Asset                      | Source       | License                   | How it ships                                                                     |
| -------------------------- | ------------ | ------------------------- | -------------------------------------------------------------------------------- |
| Newsreader (display serif) | Google Fonts | SIL Open Font License 1.1 | fetched at build time by `next/font/google` and self-hosted from the site origin |
| Inter (interface)          | Google Fonts | SIL Open Font License 1.1 | same                                                                             |
| JetBrains Mono (code)      | Google Fonts | SIL Open Font License 1.1 | same                                                                             |
| `lucide-react` icons       | npm package  | ISC                       | bundled SVG components                                                           |

The OFL licenses of the three typefaces were taken from the Google Fonts catalogue and the font families' public listings; they were not re-read from the font files in this phase. The build needs network access to Google Fonts (ADR-0007).

## All production packages

| Package                                         | Version      | License                     |
| ----------------------------------------------- | ------------ | --------------------------- |
| @aws-sdk/checksums                              | 3.1002.6     | Apache-2.0                  |
| @aws-sdk/client-s3                              | 3.1175.0     | Apache-2.0                  |
| @aws-sdk/core                                   | 3.981.1      | Apache-2.0                  |
| @aws-sdk/credential-provider-env                | 3.972.85     | Apache-2.0                  |
| @aws-sdk/credential-provider-http               | 3.972.87     | Apache-2.0                  |
| @aws-sdk/credential-provider-ini                | 3.973.31     | Apache-2.0                  |
| @aws-sdk/credential-provider-login              | 3.972.93     | Apache-2.0                  |
| @aws-sdk/credential-provider-node               | 3.972.98     | Apache-2.0                  |
| @aws-sdk/credential-provider-process            | 3.972.85     | Apache-2.0                  |
| @aws-sdk/credential-provider-sso                | 3.973.29     | Apache-2.0                  |
| @aws-sdk/credential-provider-web-identity       | 3.972.91     | Apache-2.0                  |
| @aws-sdk/middleware-sdk-s3                      | 3.972.91     | Apache-2.0                  |
| @aws-sdk/nested-clients                         | 3.998.4      | Apache-2.0                  |
| @aws-sdk/signature-v4-multi-region              | 3.996.52     | Apache-2.0                  |
| @aws-sdk/token-providers                        | 3.1175.0     | Apache-2.0                  |
| @aws-sdk/types                                  | 3.975.1      | Apache-2.0                  |
| @aws-sdk/xml-builder                            | 3.972.43     | Apache-2.0                  |
| @aws/lambda-invoke-store                        | 0.3.0        | Apache-2.0                  |
| @fastify/ajv-compiler                           | 4.0.8        | MIT                         |
| @fastify/cookie                                 | 11.1.5       | MIT                         |
| @fastify/deepmerge                              | 3.2.4        | MIT                         |
| @fastify/error                                  | 4.3.0        | MIT                         |
| @fastify/fast-json-stringify-compiler           | 5.2.0        | MIT                         |
| @fastify/forwarded                              | 3.1.2        | MIT                         |
| @fastify/helmet                                 | 13.2.0       | MIT                         |
| @fastify/merge-json-schemas                     | 0.2.2        | MIT                         |
| @fastify/proxy-addr                             | 5.1.3        | MIT                         |
| @fastify/rate-limit                             | 11.3.0       | MIT                         |
| @img/colour                                     | 1.1.0        | MIT                         |
| @img/sharp-darwin-arm64                         | 0.35.5       | Apache-2.0                  |
| @img/sharp-libvips-darwin-arm64                 | 1.3.4        | LGPL-3.0-or-later           |
| @ioredis/commands                               | 2.0.0        | MIT                         |
| @isaacs/nonrecursive-glob-match                 | 1.1.0        | BlueOak-1.0.0               |
| @lukeed/ms                                      | 2.0.2        | MIT                         |
| @msgpackr-extract/msgpackr-extract-darwin-arm64 | 3.0.7        | MIT                         |
| @next/env                                       | 16.4.6       | MIT                         |
| @next/swc-darwin-arm64                          | 16.4.6       | MIT                         |
| @pinojs/redact                                  | 0.4.0        | MIT                         |
| @playwright/test                                | 1.65.1       | Apache-2.0                  |
| @smithy/core                                    | 3.41.0       | Apache-2.0                  |
| @smithy/credential-provider-imds                | 4.5.2        | Apache-2.0                  |
| @smithy/fetch-http-handler                      | 5.8.1        | Apache-2.0                  |
| @smithy/node-http-handler                       | 4.14.2       | Apache-2.0                  |
| @smithy/signature-v4                            | 5.7.5        | Apache-2.0                  |
| @smithy/types                                   | 4.20.0       | Apache-2.0                  |
| @swc/helpers                                    | 0.5.23       | Apache-2.0                  |
| @ts-morph/common                                | 0.29.1       | MIT                         |
| @types/d3-color                                 | 3.1.3        | MIT                         |
| @types/d3-drag                                  | 3.0.7        | MIT                         |
| @types/d3-interpolate                           | 3.0.4        | MIT                         |
| @types/d3-selection                             | 3.0.12       | MIT                         |
| @types/d3-transition                            | 3.0.9        | MIT                         |
| @types/d3-zoom                                  | 3.0.9        | MIT                         |
| @types/node                                     | 24.19.2      | MIT                         |
| @types/pg                                       | 8.23.1       | MIT                         |
| @types/react                                    | 19.3.0       | MIT                         |
| @types/react-dom                                | 19.3.0       | MIT                         |
| @xyflow/react                                   | 13.0.3       | MIT                         |
| @xyflow/system                                  | 1.0.1        | MIT                         |
| abstract-logging                                | 2.0.1        | MIT                         |
| ajv                                             | 8.20.0       | MIT                         |
| ajv-formats                                     | 3.0.1        | MIT                         |
| atomic-sleep                                    | 1.0.0        | MIT                         |
| avvio                                           | 9.3.1        | MIT                         |
| balanced-match                                  | 4.0.4        | MIT                         |
| baseline-browser-mapping                        | 2.11.39      | Apache-2.0                  |
| bowser                                          | 2.15.0       | MIT                         |
| brace-expansion                                 | 5.0.13       | MIT                         |
| bullmq                                          | 6.7.8        | MIT                         |
| caniuse-lite                                    | 1.0.30001826 | CC-BY-4.0                   |
| classcat                                        | 5.0.5        | MIT                         |
| client-only                                     | 0.0.1        | MIT                         |
| cluster-key-slot                                | 1.1.1        | Apache-2.0                  |
| code-block-writer                               | 13.0.3       | MIT                         |
| commander                                       | 15.1.0       | MIT                         |
| cookie                                          | 2.0.2        | MIT                         |
| cron-parser                                     | 5.10.6       | MIT                         |
| csstype                                         | 3.2.4        | MIT                         |
| d3-color                                        | 3.1.1        | ISC                         |
| d3-dispatch                                     | 3.0.2        | ISC                         |
| d3-drag                                         | 3.0.1        | ISC                         |
| d3-ease                                         | 3.0.2        | BSD-3-Clause                |
| d3-interpolate                                  | 3.0.2        | ISC                         |
| d3-selection                                    | 3.0.1        | ISC                         |
| d3-timer                                        | 3.0.2        | ISC                         |
| d3-transition                                   | 3.0.2        | ISC                         |
| d3-zoom                                         | 3.0.1        | ISC                         |
| debug                                           | 4.4.3        | MIT                         |
| denque                                          | 2.1.0        | Apache-2.0                  |
| dequal                                          | 2.0.3        | MIT                         |
| detect-libc                                     | 2.1.2        | Apache-2.0                  |
| drizzle-orm                                     | 0.45.4       | Apache-2.0                  |
| elkjs                                           | 0.12.2       | EPL-2.0 OR GPL-3.0-or-later |
| fast-decode-uri-component                       | 1.0.1        | MIT                         |
| fast-deep-equal                                 | 3.1.3        | MIT                         |
| fast-json-stringify                             | 7.3.9        | MIT                         |
| fast-querystring                                | 1.1.2        | MIT                         |
| fast-uri                                        | 3.1.9        | BSD-3-Clause                |
| fast-uri                                        | 4.2.3        | BSD-3-Clause                |
| fastify                                         | 5.12.8       | MIT                         |
| fastify-plugin                                  | 6.0.1        | MIT                         |
| fastq                                           | 1.20.3       | ISC                         |
| fdir                                            | 6.5.0        | MIT                         |
| find-my-way                                     | 9.10.2       | MIT                         |
| framer-motion                                   | 14.14.0      | MIT                         |
| helmet                                          | 8.3.0        | MIT                         |
| ioredis                                         | 6.0.0        | MIT                         |
| ip-address                                      | 10.7.6       | MIT                         |
| ipaddr.js                                       | 2.5.0        | MIT                         |
| json-schema-ref-resolver                        | 3.0.1        | MIT                         |
| json-schema-traverse                            | 1.0.0        | MIT                         |
| light-my-request                                | 6.8.1        | BSD-3-Clause                |
| lucide-react                                    | 1.77.0       | ISC                         |
| luxon                                           | 3.7.2        | MIT                         |
| minimatch                                       | 11.0.10      | BlueOak-1.0.0               |
| motion                                          | 14.14.0      | MIT                         |
| motion-dom                                      | 14.14.0      | MIT                         |
| motion-utils                                    | 14.7.0       | MIT                         |
| ms                                              | 2.1.3        | MIT                         |
| msgpackr                                        | 2.1.4        | MIT                         |
| msgpackr-extract                                | 3.0.7        | MIT                         |
| nanoid                                          | 3.3.20       | MIT                         |
| next                                            | 16.4.6       | MIT                         |
| node-abort-controller                           | 3.1.1        | MIT                         |
| node-gyp-build-optional-packages                | 5.2.2        | MIT                         |
| on-exit-leak-free                               | 2.1.2        | MIT                         |
| path-browserify                                 | 1.0.1        | MIT                         |
| pg                                              | 8.23.1       | MIT                         |
| pg-cloudflare                                   | 1.4.1        | MIT                         |
| pg-connection-string                            | 2.14.1       | MIT                         |
| pg-int8                                         | 1.0.1        | ISC                         |
| pg-pool                                         | 3.14.0       | MIT                         |
| pg-protocol                                     | 1.16.1       | MIT                         |
| pg-types                                        | 2.2.0        | MIT                         |
| pgpass                                          | 1.0.5        | MIT                         |
| picocolors                                      | 1.1.1        | ISC                         |
| picomatch                                       | 4.0.7        | MIT                         |
| pino                                            | 10.4.0       | MIT                         |
| pino-abstract-transport                         | 3.0.0        | MIT                         |
| pino-std-serializers                            | 7.1.0        | MIT                         |
| playwright                                      | 1.65.1       | Apache-2.0                  |
| playwright-core                                 | 1.65.1       | Apache-2.0                  |
| postcss                                         | 8.5.23       | MIT                         |
| postgres-array                                  | 2.0.0        | MIT                         |
| postgres-bytea                                  | 1.0.1        | MIT                         |
| postgres-date                                   | 1.0.7        | MIT                         |
| postgres-interval                               | 1.2.0        | MIT                         |
| process-warning                                 | 5.1.1        | MIT                         |
| quick-format-unescaped                          | 4.0.4        | MIT                         |
| react                                           | 19.3.1       | MIT                         |
| react-compiler-runtime                          | 1.0.0        | MIT                         |
| react-dom                                       | 19.3.1       | MIT                         |
| real-require                                    | 1.0.0        | MIT                         |
| redis-errors                                    | 1.2.0        | MIT                         |
| require-from-string                             | 2.0.2        | MIT                         |
| ret                                             | 0.5.1        | MIT                         |
| reusify                                         | 1.1.0        | MIT                         |
| rfdc                                            | 1.4.1        | MIT                         |
| safe-regex2                                     | 5.1.2        | MIT                         |
| safe-stable-stringify                           | 2.5.0        | MIT                         |
| scheduler                                       | 0.28.0       | MIT                         |
| secure-json-parse                               | 4.1.1        | BSD-3-Clause                |
| semver                                          | 7.8.6        | ISC                         |
| set-cookie-parser                               | 3.2.3        | MIT                         |
| sharp                                           | 0.35.5       | Apache-2.0                  |
| sonic-boom                                      | 4.2.1        | MIT                         |
| source-map-js                                   | 1.2.4        | BSD-3-Clause                |
| split2                                          | 4.2.0        | ISC                         |
| standard-as-callback                            | 2.1.0        | MIT                         |
| styled-jsx                                      | 5.1.6        | MIT                         |
| tar                                             | 8.1.3        | BlueOak-1.0.0               |
| thread-stream                                   | 4.2.1        | MIT                         |
| tinyglobby                                      | 0.2.17       | MIT                         |
| toad-cache                                      | 3.7.4        | MIT                         |
| ts-morph                                        | 28.0.0       | MIT                         |
| tslib                                           | 2.9.1        | 0BSD                        |
| undici-types                                    | 7.24.6       | MIT                         |
| xtend                                           | 4.0.2        | MIT                         |
| zod                                             | 4.6.7        | MIT                         |
| zustand                                         | 5.1.0        | MIT                         |
