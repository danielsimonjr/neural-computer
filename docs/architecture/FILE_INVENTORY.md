<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `repo-tools map`. -->

# Complete File Inventory

This report lists each source file that the map census finds, with a disposition. The census reads the files that git tracks. Outside a git work tree, it walks the folder. The census skips tool state, dependency folders and build output (for example `.git/`, `node_modules/`, `dist/` and `target/`), and `obj/` and `bin/` for C#.

**Language**: typescript

**Total files**: 72

## Disposition counts

| Disposition   |  Count | Meaning                                                                       |
| ------------- | -----: | ----------------------------------------------------------------------------- |
| `reachable`   |     39 | A `src`-area file that an entry root reaches.                                 |
| `build-entry` |      4 | A `src`-area file that is an entry root.                                      |
| `test-only`   |      1 | A `src`-area file that only a test reaches.                                   |
| `orphan`      |      0 | A `src`-area file that nothing reaches. Delete it, or wire it to a root.      |
| `test`        |     25 | A file in a `test/` or `tests/` folder, or a `*.test.ts` or `*.spec.ts` file. |
| `tool`        |      1 | A file in a `tools/` or `scripts/` folder outside `src/`.                     |
| `config`      |      2 | A `*.config.*` file of TypeScript or JavaScript.                              |
| `example`     |      0 | A file in `examples/` or `docs/`.                                             |
| `bench`       |      0 | A file in `bench/` or `benchmarks/`, or a `*.bench.*` file.                   |
| **Total**     | **72** |                                                                               |

## Per-area counts

| Area     | Files |
| -------- | ----: |
| `config` |     2 |
| `src`    |    44 |
| `tests`  |    25 |
| `tools`  |     1 |

## Per-package counts

| Package           | Files |
| ----------------- | ----: |
| `(root)`          |     3 |
| `neural-computer` |    69 |

## All files

| File                                                       | Package         | Area   | Disposition | Lines |
| ---------------------------------------------------------- | --------------- | ------ | ----------- | ----: |
| `src/app/index.ts`                                         | neural-computer | src    | reachable   |     3 |
| `src/app/nc-app.test.tsx`                                  | neural-computer | tests  | test        |   226 |
| `src/app/nc-app.tsx`                                       | neural-computer | src    | reachable   |    96 |
| `src/catalog/durable-path.test.ts`                         | neural-computer | tests  | test        |    19 |
| `src/catalog/durable-path.ts`                              | neural-computer | src    | reachable   |    24 |
| `src/catalog/field-id.test.ts`                             | neural-computer | tests  | test        |    31 |
| `src/catalog/field-id.ts`                                  | neural-computer | src    | reachable   |    26 |
| `src/catalog/index.ts`                                     | neural-computer | src    | reachable   |    24 |
| `src/catalog/limits.ts`                                    | neural-computer | src    | reachable   |    35 |
| `src/catalog/nc-catalog.test.ts`                           | neural-computer | tests  | test        |   160 |
| `src/catalog/nc-catalog.ts`                                | neural-computer | src    | reachable   |   151 |
| `src/compute/index.ts`                                     | neural-computer | src    | reachable   |    25 |
| `src/compute/isolation.test.ts`                            | neural-computer | tests  | test        |    50 |
| `src/compute/limits.ts`                                    | neural-computer | src    | reachable   |    38 |
| `src/compute/python-repl.test.ts`                          | neural-computer | tests  | test        |   356 |
| `src/compute/python-repl.ts`                               | neural-computer | src    | reachable   |   654 |
| `src/compute/types.ts`                                     | neural-computer | src    | reachable   |    83 |
| `src/compute/worker-path.ts`                               | neural-computer | src    | reachable   |    25 |
| `src/core.ts`                                              | neural-computer | src    | build-entry |    92 |
| `src/index.ts`                                             | neural-computer | src    | build-entry |   113 |
| `src/integration/path-c.test.tsx`                          | neural-computer | tests  | test        |   562 |
| `src/memory/index.ts`                                      | neural-computer | src    | reachable   |     8 |
| `src/memory/projection.test.ts`                            | neural-computer | tests  | test        |    93 |
| `src/memory/projection.ts`                                 | neural-computer | src    | reachable   |   106 |
| `src/model-names.test.ts`                                  | neural-computer | tests  | test        |   233 |
| `src/observer/index.ts`                                    | neural-computer | src    | reachable   |     5 |
| `src/observer/nc-headless-components.test.ts`              | neural-computer | tests  | test        |   135 |
| `src/observer/nc-headless-components.ts`                   | neural-computer | src    | reachable   |   138 |
| `src/observer/nc-observer.test.ts`                         | neural-computer | tests  | test        |   193 |
| `src/observer/nc-observer.ts`                              | neural-computer | src    | reachable   |   134 |
| `src/orchestrator/anthropic-transport.test.ts`             | neural-computer | tests  | test        |   166 |
| `src/orchestrator/anthropic-transport.ts`                  | neural-computer | src    | reachable   |   149 |
| `src/orchestrator/buffer-isolation.test.ts`                | neural-computer | tests  | test        |    70 |
| `src/orchestrator/handle-intent.test.ts`                   | neural-computer | tests  | test        |   144 |
| `src/orchestrator/handle-intent.ts`                        | neural-computer | src    | reachable   |    75 |
| `src/orchestrator/index.ts`                                | neural-computer | src    | reachable   |    50 |
| `src/orchestrator/limits.ts`                               | neural-computer | src    | reachable   |    15 |
| `src/orchestrator/llm-handler.test.ts`                     | neural-computer | tests  | test        |   511 |
| `src/orchestrator/llm-handler.ts`                          | neural-computer | src    | reachable   |   472 |
| `src/orchestrator/llm-transport.ts`                        | neural-computer | src    | reachable   |    95 |
| `src/orchestrator/models-file.test.ts`                     | neural-computer | tests  | test        |   388 |
| `src/orchestrator/models-file.ts`                          | neural-computer | src    | reachable   |   395 |
| `src/orchestrator/observation.test.ts`                     | neural-computer | tests  | test        |    85 |
| `src/orchestrator/observation.ts`                          | neural-computer | src    | reachable   |    99 |
| `src/orchestrator/ollama-transport.test.ts`                | neural-computer | tests  | test        |   339 |
| `src/orchestrator/ollama-transport.ts`                     | neural-computer | src    | reachable   |   169 |
| `src/react.ts`                                             | neural-computer | src    | build-entry |    20 |
| `src/renderer/error-boundary.tsx`                          | neural-computer | src    | reachable   |    45 |
| `src/renderer/field-id-stability.test.ts`                  | neural-computer | tests  | test        |    72 |
| `src/renderer/field-id-stability.ts`                       | neural-computer | src    | reachable   |    67 |
| `src/renderer/index.ts`                                    | neural-computer | src    | reachable   |    25 |
| `src/renderer/input-components.test.tsx`                   | neural-computer | tests  | test        |   214 |
| `src/renderer/input-components.tsx`                        | neural-computer | src    | reachable   |   230 |
| `src/renderer/intent-flight-context.ts`                    | neural-computer | src    | reachable   |    15 |
| `src/renderer/nc-renderer.test.tsx`                        | neural-computer | tests  | test        |   671 |
| `src/renderer/nc-renderer.tsx`                             | neural-computer | src    | reachable   |   251 |
| `src/renderer/read-only-store.test.ts`                     | neural-computer | tests  | test        |    16 |
| `src/renderer/read-only-store.ts`                          | neural-computer | src    | reachable   |    34 |
| `src/renderer/use-committed-tree.test.tsx`                 | neural-computer | tests  | test        |    69 |
| `src/renderer/use-committed-tree.ts`                       | neural-computer | src    | reachable   |    28 |
| `src/runtime/context.test.ts`                              | neural-computer | tests  | test        |   347 |
| `src/runtime/context.ts`                                   | neural-computer | src    | reachable   |   211 |
| `src/runtime/freeze.ts`                                    | neural-computer | src    | reachable   |    21 |
| `src/runtime/index.ts`                                     | neural-computer | src    | reachable   |     4 |
| `src/test-fixtures/models-sandbox.ts`                      | neural-computer | src    | test-only   |    56 |
| `src/test-setup.ts`                                        | neural-computer | src    | build-entry |    20 |
| `src/types/index.ts`                                       | neural-computer | src    | reachable   |    11 |
| `src/types/nc-types.test.ts`                               | neural-computer | tests  | test        |    61 |
| `src/types/nc-types.ts`                                    | neural-computer | src    | reachable   |   189 |
| `tools/create-dependency-graph/create-dependency-graph.ts` | (root)          | tools  | tool        |  1778 |
| `tsup.config.ts`                                           | (root)          | config | config      |    44 |
| `vitest.config.ts`                                         | (root)          | config | config      |    26 |

## Skipped links

Links (symbolic links and junctions) that the census did not follow. A link can point to another repository, so no file behind a link is in this inventory or in the graph.

_None._

## Warnings

_None._
