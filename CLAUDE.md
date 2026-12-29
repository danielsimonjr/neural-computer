# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Read these first

- `AGENTS.md` — the authoritative agent instructions.
- `docs/specs/2026-04-11-ephemeral-ui-state-design.md` — staging buffer (shipped).
- `docs/specs/2026-04-16-headless-dual-backend-design.md` — observer (shipped).
- `docs/specs/2026-08-29-compute-rlm-repl-design.md` — Python REPL (shipped).
- `docs/specs/2026-08-29-llm-intent-handler-design.md` — LLM intent handler (shipped).
- `docs/archive/2026-04-15-neural-computer-v2-plan.md` — v1 plan (archived, shipped); superseded April-11.
- `docs/architecture/OVERVIEW.md` — diagram and 13 invariants.
- `CHANGELOG.md` and `docs/audits/` — traps not to re-introduce.

New design work goes in `docs/specs/YYYY-MM-DD-<slug>.md` with a matching `docs/plans/` file before implementation. Completed plans move to `docs/archive/`; `docs/README.md` is the index.

## Commands

```bash
bun run typecheck
bun run test
bun run test:watch
bun run test:coverage
bun run build
bun run lint
bun run format
bun run format:check
bun x repo-tools check . --docs=docs/architecture
bun x repo-tools docs check .
bun x repo-tools map
```

`bun run test` runs vitest, as CI does. Do not run `bun test`: it starts the Bun test runner, which ignores the vitest configuration. The three `repo-tools` commands are the documentation gates and the report freshness check. `docs check` counts each exported function, class, interface, type and constant (`.code-docs.json` sets `"constants": true`), so a new exported constant needs a doc comment. The CI job `docs` runs them on each pull request and on each push to `main`. `bun x repo-tools map` regenerates the reports in `docs/architecture`, and `git status` must then show no change. Run `bun install` first: it installs the version that `devDependencies` in `package.json` pins, and `bun x` uses that copy before a global copy. Without `bun install`, `bun x repo-tools` can fetch an unrelated package of the same name without the scope.

Single-test patterns:

```bash
npx vitest run src/renderer/nc-renderer.test.tsx
npx vitest run -t "reconcile"
```

## Architecture in one paragraph

NC is a **composer**. Sibling libraries: `@json-ui/core` + `@json-ui/react` + `@json-ui/headless`, `@danielsimonjr/memoryjs`. User input accumulates in a staging buffer; a named action flushes an `IntentEvent` to `NCIntentHandler`. Invalid trees never reach JSON-UI (last-good stays on screen). The observer shadows successful commits. `createPythonRepl` owns a persistent CPython worker. `createLlmIntentHandler` is the production intent handler (default transport: Ollama; Anthropic adapter opt-in). Models and hosts come from `models.yaml`, never from the code. Seven named state surfaces, thirteen testable invariants, backpressure that disables buttons.

Module map (`src/index.ts` / `src/core.ts` / `src/react.ts`):

- `types/` — `NCRuntime`, `NCIntentHandler`, `NCCatalogVersion`, `NCObserver`
- `catalog/` — `ncStarterCatalog` + `NC_CATALOG_VERSION` (`nc-starter-0.3`)
- `runtime/` — `createNCRuntime` (sync; backpressure + handler slot + observer)
- `orchestrator/` — `createStubIntentHandler`, `createLlmIntentHandler`, Ollama transport (default), Anthropic transport (opt-in)
- `renderer/` — `NCRenderer`, input components, `useCommittedTree`
- `memory/` — `defaultNCProjection`
- `app/` — `NCApp`
- `observer/` — `createNCObserver`, `ncHeadlessRegistry`
- `compute/` — `createPythonRepl` (Python subprocess, RLM pattern)
- `integration/` — Path C end-to-end

## Local-dev requirements

`file:` deps: `@json-ui/core`, `@json-ui/react`, `@json-ui/headless`. `link:` dep: `@danielsimonjr/memoryjs` (a link to `../memoryjs`, no copy; see AGENTS.md "Dependency Notes"). React 19 is a peerDependency (also in devDependencies for tests).

### The React dedup alias is load-bearing

See AGENTS.md. If hooks throw `Cannot read properties of null (reading 'useState')`, restore `vitest.config.ts` aliases.

## Conventions that have caused bugs

See AGENTS.md "Critical Conventions". Also: `extraRegistry` cannot override builtins; `cancel` clears staging after the snapshot is on the IntentEvent; `getLastRender()` is frozen.
