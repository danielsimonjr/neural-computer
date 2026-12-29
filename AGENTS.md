# AGENTS.md

Instructions for AI coding agents working with this repository.

## Code Style

- Do not use emojis in code, comments, commit messages, or documentation output.
- Prefer plain prose over heavy bullet lists in documentation.
- Keep comments focused on _why_, not _what_ — let well-named identifiers describe _what_.

## Workflow

- Run `bun run typecheck` after each turn to ensure type safety.
- Run `bun run test` after changes that touch logic or tests. It runs vitest, as CI does. Do not run `bun test`: that starts the Bun test runner, which ignores the vitest configuration, and many tests fail.
- Before you push, run the three documentation commands that the CI job `docs` runs: `bun x repo-tools check . --docs=docs/architecture`, `bun x repo-tools docs check .` and `bun x repo-tools map` (then `git status` must show no change). Run `bun install` first, so that `bun x` uses the version that `package.json` pins. A change to the code can make a count in `docs/architecture` or a generated report stale, and the job fails on it.
- The command `repo-tools docs check` counts each exported function, class, interface, type and constant (`.code-docs.json` sets `"constants": true`). Give each new exported constant a doc comment that states what the constant is for. For a limit, state its unit and what happens at the limit.
- Local development requires sibling repos at `../JSON-UI` and `../memoryjs` (see README). Use Bun.

## Architecture References

All design decisions live in `docs/`. Read the relevant spec before implementing anything.

- **Active spec:** `docs/specs/2026-04-11-ephemeral-ui-state-design.md` (shipped) — staging buffer, named state surfaces, four staging-buffer rules, `DynamicValue`. Read this before touching `src/renderer/`.
- **Path C spec:** `docs/specs/2026-04-16-headless-dual-backend-design.md` (shipped) — LLM observer.
- **Compute spec:** `docs/specs/2026-08-29-compute-rlm-repl-design.md` — Python REPL (RLM pattern). Read this before touching `src/compute/`.
- **LLM handler spec:** `docs/specs/2026-08-29-llm-intent-handler-design.md` — tool loop + Anthropic transport. Read this before touching `src/orchestrator/llm-*.ts`.
- **Sibling API spec:** `docs/specs/2026-08-29-sibling-api-surface.md` — JSON-UI / memoryjs seams. Do not modify those repos from this checkout unless you can push them.
- **v1 implementation plan (archived):** `docs/archive/2026-04-15-neural-computer-v2-plan.md` — complete; it superseded the April-11 plan (also archived). New plans start in `docs/plans/` and move to `docs/archive/` when they ship.
- **CHANGELOG.md** — behavior changes and traps not to re-introduce.
- **docs/audits/** — 2026-08-29 full-repo audit; do not re-introduce NC-001–NC-092.

## Dependency Notes

- `@json-ui/core`, `@json-ui/react` and `@json-ui/headless` are `file:` siblings. `@danielsimonjr/memoryjs` is a `link:` sibling: the install makes a link to `../memoryjs` and copies nothing. Do not change it to `file:`. Bun then copies the whole folder, `.git` included, by hard link, and a write below `node_modules` changes the sibling repository. `bun run check:node-modules` fails when a package folder below `node_modules` holds a `.git` entry. `bun run test` and CI run it. A rebuild in `../memoryjs` shows at once, with no new `bun install`. React 19 is a **peerDependency**.
- JSON-UI ships no built-in input components; NC implements them in `src/renderer/input-components.tsx`.
- **React dedup:** `vitest.config.ts` aliases `react` / `react-dom` / jsx runtimes to NC's `node_modules`.

## Critical Conventions

- **No model name and no model host in `src`, `scripts` or `tools`.** They live in `models.yaml` at the repository root. The transports read it at each request (`NC_MODELS_FILE` overrides the path). `src/model-names.test.ts` fails when a source file holds one.
- **`NCButton` MUST forward `action.params` to `execute()`.** extraRegistry cannot override built-in `Button`.
- **`NCRenderer.onIntent` MUST attach a `.catch` on `runtime.emitIntent(event)`.**
- **`createNCRuntime` owns the intent handler slot via `setIntentHandler`.** `emitIntent` captures the handler BEFORE `await`. The factory is **synchronous**.
- **`NCApp.buildIntentHandler` should be stable** (`useCallback` or module scope).
- **`useCommittedTree` MUST be used** for streamed trees. `NCApp` plus the stub or LLM handler validate complete trees instead. The LLM handler does not POST patches to that hook.
- **`createNCRuntime` requires `catalog`.** NCRenderer's `catalog` / `catalogVersion` must be the same references as `runtime.catalog` / `runtime.catalogVersion`.
- **Validate during render.** Invalid trees must not reach `<Renderer>`; keep last-good. Reconcile and `observer.render` walk Zod-stripped data.
- **Same field id cannot change component type** across commits in one renderer lifetime.

## Named state surfaces (seven)

Durable state, current UI tree, staging buffer, in-flight intent flag, catalog version, LLM session state (transport-owned), observer cache.

## What Not to Do

- Do not modify JSON-UI from this repo.
- Do not invent new state categories beyond the seven named above.
- Do not call the LLM on every keystroke. Intents are the only flush boundary.
- Do not attach the Python REPL to `NCRuntime` or import compute from the renderer. Compute is a tool the LLM handler may hold, not an eighth UI state surface.
- Do not attach the LLM handler to `createNCRuntime`. Pass it through `setIntentHandler` / `NCApp.buildIntentHandler`.
