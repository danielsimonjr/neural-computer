<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `repo-tools map`. -->

# Test Coverage Analysis

## Summary

| Metric | Count |
|--------|-------|
| Total Source Files | 44 |
| Total Test Files | 26 |
| Source Files with Tests | 36 |
| Source Files without Tests | 8 |
| Coverage (raw, direct-import) | **81.8%** |
---

## Source Files Not Imported By A Test

The following 8 source files are not directly imported by any test file:

### app/

- `src/app/index.ts`

### root/

- `src/core.ts`
- `src/index.ts`
- `src/react.ts`
- `src/test-setup.ts`

### memory/

- `src/memory/index.ts`

### observer/

- `src/observer/index.ts`

### renderer/

- `src/renderer/intent-flight-context.ts`

---

## Source Files Imported By A Test

| Source File | Test Files |
|-------------|------------|
| `app/nc-app.tsx` | `nc-app.test.tsx` |
| `catalog/durable-path.ts` | `nc-app.test.tsx`, `durable-path.test.ts`, `path-c.test.tsx`, `nc-observer.test.ts`, `handle-intent.test.ts`, `llm-handler.test.ts`, `observation.test.ts`, `ollama-transport.test.ts`, `nc-renderer.test.tsx`, `context.test.ts` |
| `catalog/field-id.ts` | `nc-app.test.tsx`, `field-id.test.ts`, `path-c.test.tsx`, `nc-observer.test.ts`, `handle-intent.test.ts`, `llm-handler.test.ts`, `observation.test.ts`, `ollama-transport.test.ts`, `nc-renderer.test.tsx`, `context.test.ts` |
| `catalog/index.ts` | `nc-app.test.tsx`, `path-c.test.tsx`, `nc-observer.test.ts`, `handle-intent.test.ts`, `llm-handler.test.ts`, `observation.test.ts`, `ollama-transport.test.ts`, `nc-renderer.test.tsx`, `context.test.ts` |
| `catalog/limits.ts` | `nc-app.test.tsx`, `path-c.test.tsx`, `nc-observer.test.ts`, `handle-intent.test.ts`, `llm-handler.test.ts`, `observation.test.ts`, `ollama-transport.test.ts`, `nc-renderer.test.tsx`, `context.test.ts` |
| `catalog/nc-catalog.ts` | `nc-app.test.tsx`, `nc-catalog.test.ts`, `path-c.test.tsx`, `nc-observer.test.ts`, `handle-intent.test.ts`, `llm-handler.test.ts`, `observation.test.ts`, `ollama-transport.test.ts`, `nc-renderer.test.tsx`, `context.test.ts` |
| `compute/index.ts` | `python-repl.test.ts`, `llm-handler.test.ts` |
| `compute/limits.ts` | `python-repl.test.ts`, `llm-handler.test.ts` |
| `compute/python-repl.ts` | `python-repl.test.ts`, `llm-handler.test.ts` |
| `compute/types.ts` | `python-repl.test.ts`, `llm-handler.test.ts` |
| `compute/worker-path.ts` | `python-repl.test.ts`, `llm-handler.test.ts` |
| `memory/projection.ts` | `projection.test.ts` |
| `observer/nc-headless-components.ts` | `nc-headless-components.test.ts`, `nc-observer.test.ts` |
| `observer/nc-observer.ts` | `nc-observer.test.ts` |
| `orchestrator/anthropic-transport.ts` | `nc-app.test.tsx`, `anthropic-transport.test.ts` |
| `orchestrator/handle-intent.ts` | `nc-app.test.tsx`, `handle-intent.test.ts` |
| `orchestrator/index.ts` | `nc-app.test.tsx` |
| `orchestrator/limits.ts` | `nc-app.test.tsx` |
| `orchestrator/llm-handler.ts` | `nc-app.test.tsx`, `llm-handler.test.ts`, `ollama-transport.test.ts` |
| `orchestrator/llm-transport.ts` | `nc-app.test.tsx`, `llm-handler.test.ts` |
| `orchestrator/models-file.ts` | `model-names.test.ts`, `models-file.test.ts` |
| `orchestrator/observation.ts` | `nc-app.test.tsx`, `observation.test.ts` |
| `orchestrator/ollama-transport.ts` | `nc-app.test.tsx`, `ollama-transport.test.ts` |
| `renderer/error-boundary.tsx` | `path-c.test.tsx` |
| `renderer/field-id-stability.ts` | `path-c.test.tsx`, `field-id-stability.test.ts` |
| `renderer/index.ts` | `path-c.test.tsx` |
| `renderer/input-components.tsx` | `path-c.test.tsx`, `input-components.test.tsx` |
| `renderer/nc-renderer.tsx` | `path-c.test.tsx`, `nc-renderer.test.tsx` |
| `renderer/read-only-store.ts` | `read-only-store.test.ts` |
| `renderer/use-committed-tree.ts` | `path-c.test.tsx`, `use-committed-tree.test.tsx` |
| `runtime/context.ts` | `nc-app.test.tsx`, `path-c.test.tsx`, `llm-handler.test.ts`, `ollama-transport.test.ts`, `nc-renderer.test.tsx`, `context.test.ts` |
| `runtime/freeze.ts` | `nc-app.test.tsx`, `path-c.test.tsx`, `llm-handler.test.ts`, `ollama-transport.test.ts`, `nc-renderer.test.tsx` |
| `runtime/index.ts` | `nc-app.test.tsx`, `path-c.test.tsx`, `llm-handler.test.ts`, `ollama-transport.test.ts`, `nc-renderer.test.tsx` |
| `test-fixtures/models-sandbox.ts` | `anthropic-transport.test.ts`, `models-file.test.ts`, `ollama-transport.test.ts` |
| `types/index.ts` | `field-id.test.ts` |
| `types/nc-types.ts` | `field-id.test.ts`, `nc-types.test.ts` |

---

## Test File Details

| Test File | Imports from Source |
|-----------|---------------------|
| `scripts/check-node-modules-clean.test.mjs` | 0 files |
| `app/nc-app.test.tsx` | 17 files |
| `catalog/durable-path.test.ts` | 1 files |
| `catalog/field-id.test.ts` | 3 files |
| `catalog/nc-catalog.test.ts` | 1 files |
| `compute/isolation.test.ts` | 0 files |
| `compute/python-repl.test.ts` | 5 files |
| `integration/path-c.test.tsx` | 14 files |
| `memory/projection.test.ts` | 1 files |
| `src/model-names.test.ts` | 1 files |
| `observer/nc-headless-components.test.ts` | 1 files |
| `observer/nc-observer.test.ts` | 7 files |
| `orchestrator/anthropic-transport.test.ts` | 2 files |
| `orchestrator/buffer-isolation.test.ts` | 0 files |
| `orchestrator/handle-intent.test.ts` | 6 files |
| `orchestrator/llm-handler.test.ts` | 15 files |
| `orchestrator/models-file.test.ts` | 2 files |
| `orchestrator/observation.test.ts` | 6 files |
| `orchestrator/ollama-transport.test.ts` | 11 files |
| `renderer/field-id-stability.test.ts` | 1 files |
| `renderer/input-components.test.tsx` | 1 files |
| `renderer/nc-renderer.test.tsx` | 9 files |
| `renderer/read-only-store.test.ts` | 1 files |
| `renderer/use-committed-tree.test.tsx` | 1 files |
| `runtime/context.test.ts` | 6 files |
| `types/nc-types.test.ts` | 1 files |
