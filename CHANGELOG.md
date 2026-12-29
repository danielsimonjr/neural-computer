# Changelog

All notable changes to the Neural Computer runtime are documented in this file.

The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/). This project is pre-1.0 (`0.x.y`); breaking changes may land in any minor bump until a 1.0.0 release.

---

## [Unreleased]

- **repo-tools 2.15.0.** The exact devDependency moves from 2.11.0. `DEPENDENCY_GRAPH.md` is regenerated: its table of contents loses one empty section. No count changes.

### Removed

- **The old dependency-graph generator is removed.** The folder `tools/create-dependency-graph` is deleted. `repo-tools map` makes the reports in `docs/architecture`, and the script `docs:deps` that ran the generator is already gone. The generator wrote the same reports in a different layout. Three devDependencies served only the generator and are removed with it: `js-yaml`, `@types/js-yaml` and `tsx`. The dead entries for `tools/` leave `.oxlintrc.json` and `.prettierignore`. The reports and the counts in `docs/architecture` no longer list the generator. The entries of earlier releases and the audit documents keep the old names, because they record the state at that time.

### Fixed

- **`bun install` no longer copies the whole memoryjs folder, `.git` included, into `node_modules`.** The dependency was `file:../memoryjs`. Bun 1.4.5 copies the whole folder of a `file:` dependency and ignores the `files` list of its `package.json` and an ignore file. A measured install held 5,466 files: the 2,353 files of `.git`, and also `coverage`, `docs`, `benchmarks`, `src`, `tests` and a nested `node_modules` with the dev dependencies of memoryjs. Each file was a hard link to the file of the sibling repository, so a write through one path changed the other repository, and a tool refused to make git worktrees of memoryjs. The dependency is now `link:../memoryjs`: the install makes a symbolic link and copies nothing. The install has 186 packages (was 206), because `bun.lock` no longer holds the dev dependencies of memoryjs, and a rebuild in `../memoryjs` shows at once, with no new `bun install`. The tests and the build pass through the link, and `bun install --frozen-lockfile` passes with the new `bun.lock`. The other mechanisms do not remove the `.git` folder: the `bunfig` key `install.backend = "copyfile"` has no effect on a folder dependency, `--backend=copyfile` removes the hard links but copies the same 5,466 files, and an ignore file has no effect. A packed tarball holds no `.git`, but each build of memoryjs then needs a pack step and a new install. JSON-UI stays `file:`: its three package folders hold no `.git`, because the repository root is outside the copied folder. Bun does not run the `postinstall` script of memoryjs in this install. A new guard, `scripts/check-node-modules-clean.mjs` (`bun run check:node-modules`), fails when a package folder below `node_modules` holds a `.git` entry. It does not follow a link. `bun run test` runs the guard first, and the CI job `test` runs it after the install step on each leg. Its own tests, in `scripts/check-node-modules-clean.test.mjs`, run with `bun run test` too. On Windows, a symbolic link needs Developer Mode or an elevated shell. The Bun pin rises from 1.4.2 to 1.4.5 (`packageManager`, `engines.bun` and the `setup-bun` step of CI): on Windows, Bun 1.4.2 cannot create a `link:` dependency (the install fails with `FileNotFound: failed linking dependency/workspace`, also in a project that holds only this dependency), and Bun 1.4.5 creates it.
- **Behaviour change: the start of the Python interpreter has its own time budget.** `timeoutMs` limited the start of the interpreter (the `ready` handshake) and each operation, and the operation timer started before the interpreter was ready. A slow start, for example under CPU load, made `createPythonRepl` fail with `spawn`. The call after a timeout kill also failed with `spawn` instead of the Python error, because the respawn used the budget of that call. Two timers then raced, and the losing timer left an unhandled promise rejection. The new option `startTimeoutMs` limits the start and each respawn. Its default is the larger of `NC_REPL_DEFAULT_START_TIMEOUT_MS` (10000 ms, exported from `neural-computer` and `neural-computer/core`) and `timeoutMs`. The `timeoutMs` clock starts when the worker is ready for the request. A call to `destroy()` during a start no longer leaves an unhandled rejection. The test "timeout kills the worker and respawns with an empty namespace" (`timeoutMs: 800`) failed under CPU load: the interpreter start took 420 to 773 ms on an idle machine and 1016 to 1385 ms under full load. Four new tests use a worker script that starts slowly, so they need no CPU load.

### Documentation

- **Exported constants are in the scope of the documentation gate.** `repo-tools docs check` did not count `export const`, so 49 exported constants had no gate, and 19 of them had no doc comment. The pin of `@danielsimonjr/repo-tools` in `package.json` rises from 2.10.0 to 2.11.0, which adds the option `--constants`. The new file `.code-docs.json` sets `"constants": true`, so CI and a local run agree with no flag. The gate then reported 19 MUST issues of rule M1 (an exported constant with no doc comment). Each of the 19 now has a doc comment: `ncFieldIdSchema`, `NC_STRING_MAX_LENGTH`, `NC_ACTION_PARAM_MAX_KEYS`, `NC_STARTER_ACTIONS`, `NC_RESERVED_FIELD_IDS`, `NC_REPL_MAX_CODE_BYTES`, `NC_REPL_MAX_STDOUT_BYTES`, `NC_REPL_MAX_VALUE_BYTES`, `NC_REPL_MAX_IDENT_LENGTH`, `NC_REPL_DEFAULT_PYTHON`, `ncHeadlessRegistry`, `NC_LLM_DEFAULT_MAX_TOKENS`, `NCContainer`, `NCText`, `NCTextField`, `NCCheckbox`, `NCSelect`, `NCButton` and `FocusFieldContext`. A limit states its unit and what happens at the limit. A component states what it renders and what it needs. The result of `repo-tools docs check .` changes from `PASS -- 90/90 exported symbols documented` to `PASS -- 139/139 exported symbols documented`, and the scope line now counts 49 constants. The new version alone changes no report: `repo-tools map` writes the same files on the unchanged tree. The 19 comments add 99 lines, so `repo-tools map` updates the line counts in the generated reports and in the Verification tables (`totalLinesOfCode` 9807 to 9906). No value and no behaviour changes.
- **The statistics tables are gated claims.** The "Key Statistics" tables of `docs/architecture/OVERVIEW.md` and `docs/architecture/ARCHITECTURE.md` stated 65 files, 22 test files, 9694 lines and 365 exports. The generated reports state 71 files, 25 test files, 9807 lines and 395 exports. `repo-tools check` did not see the tables. It reads only a table under a "Verification" heading, with three columns (claim, value, source). The tables had four columns, under another heading. Each table is now a section "Verification (key statistics)" with three columns. OVERVIEW has four claims and ARCHITECTURE has three, so `repo-tools check . --docs=docs/architecture` reports 41 claims (34 before). A count that `repo-tools` does not measure is no longer stated in these documents: test files, test cases, area counts, state surfaces and invariants. The documents point to `FILE_INVENTORY.md`, `TEST_COVERAGE.md` and the summary line of `bun run test`. `INVARIANTS.md` stated 22 test files and 147 test cases (true values 25 and 211). It states no test count now. The sentence "three entry roots" in `ARCHITECTURE.md` contradicted the claim `entryRoots`. It now names the four roots. README, OVERVIEW and ARCHITECTURE named Zod 4.4.3, and `package.json` pins 4.6.6. They point to `package.json` now. The CI job `docs` runs this check (see the entry under CI).
- **The documents name commands that exist.** `bun run docs:deps` is removed from `package.json`. It ran the old generator in `tools/create-dependency-graph`, which rewrote seven committed reports with a different layout, because `repo-tools map` now makes the reports. README and `CLAUDE.md` name `repo-tools map` and the version that writes the committed reports (2.10.0). README, `AGENTS.md`, `CLAUDE.md`, `docs/architecture/OVERVIEW.md` and two plans named `bun test`. That command starts the Bun test runner, which ignores the vitest configuration, and CI runs vitest through `bun run test`. They name `bun run test` now. `docs/architecture/FILE_INVENTORY.md` joins the other generated reports in `.prettierignore`, so `repo-tools map` leaves a clean tree. The entries of earlier releases and the audit documents keep the old names, because they record the state at that time.

### Changed

- **Behaviour change: the models and the model hosts move from the source into `models.yaml`.** The file is at the package root. The runtime reads it at each request, never at import, so an edit takes effect without a restart. `NC_MODELS_FILE` names another file. The file has two roles: `intent-ollama` for `createOllamaTransport` and `intent-anthropic` for `createAnthropicTransport`. Each value has this precedence: the option of the call, then the environment variable (`NC_OLLAMA_URL`, `NC_OLLAMA_MODEL`, `NC_OLLAMA_NUM_CTX`), then the file, then an error that names the path of the file. A blank option or variable counts as absent. A missing, unreadable or invalid file fails with the path. The reader refuses a YAML anchor, alias, tag, duplicate key and second document, and it looks up roles and hosts by own keys only. `src/orchestrator/models-file.ts` holds the reader. `models.yaml` is in `files`.
- **Breaking: `NC_DEFAULT_ANTHROPIC_MODEL`, `NC_DEFAULT_OLLAMA_URL` and `NC_DEFAULT_OLLAMA_MODEL` are removed** from `neural-computer`, `neural-computer/core` and `src/orchestrator/limits.ts`. A host that imported them reads the models file instead.
- **Behaviour change: the shipped Ollama model is `qwen2.5vl:3b`.** It replaces `qwen3:8b`, which is installed on no known machine. The shipped Anthropic model stays `claude-sonnet-4-5`. The shipped Ollama host stays `http://127.0.0.1:11434`. The values are examples: set your own (README, "Configure the models file").
- **Behaviour change: the Ollama transport always sends `options.num_ctx`.** The role needs a `num_ctx`, and the shipped value is `16384`. Before, the request carried no context length unless `numCtx` or `NC_OLLAMA_NUM_CTX` was set, and the server default applied.
- **Behaviour change: an invalid context length is an error.** `numCtx` and `NC_OLLAMA_NUM_CTX` must be a whole number from 1 to 2147483647. Before, a value that was not positive was ignored. A blank `baseUrl` or `model` option now falls back to the variable and the file. Before, it was used as given.
- **`yaml` 2.9.1 is a runtime dependency.** The build does not inline dependencies (tsup leaves `dependencies` external), so the package needs `yaml` at run time.
- **The old default values in the entry below no longer apply.** The entry "`createLlmIntentHandler` defaults to a local Ollama transport" names `http://127.0.0.1:11434` and `qwen3:8b` as code defaults. The code holds no default now. This entry replaces those two values.
- **A guard test finds model names in the source.** `src/model-names.test.ts` fails when a file in `src`, `scripts` or `tools` holds a value of `models.yaml`, a `name:tag` model name, `o<digits>`, `gpt-`, `gemini-`, `claude-` or the port `11434`. Test files and fixtures are out of the scan. The test suite reads a fixture models file (`src/test-fixtures/nc-test-models.yaml`) with fake names and the closed port `http://127.0.0.1:1`, so no test can reach a model host.

### CI

- **CI runs the documentation gates and the report freshness check.** The new job `docs` in `.github/workflows/ci.yml` runs on each pull request and on each push to `main`, on Ubuntu only. Its three steps are the claim check (`repo-tools check . --docs=docs/architecture`), the code-docs check (`repo-tools docs check .`) and the freshness check (`repo-tools map`, then a failure when `git status` shows a changed or new file, with a message that names the command to run). The three commands read the files that git tracks and nothing else. In a clone with no `node_modules` and no sibling repository, all three pass, so the job builds no sibling and runs no `bun install`. The pin of `@danielsimonjr/repo-tools` is the exact devDependency in `package.json`, and `bun.lock` holds its integrity. The job reads the version from `package.json`, installs that version, and refuses a range. `bun install` gives a developer the same version for `bun x repo-tools`. Dependabot does not update this directory (see `.github/dependabot.yml`), so a bump of the pin is a manual task. The branch rule requires only the check `build`, and `docs` is not in the `needs` of `build`, so the new check is not required yet. README, `AGENTS.md` and `CLAUDE.md` name the three commands and `bun x repo-tools` instead of a global install.
- **CI builds against memoryjs 5.2.0.** The workflow pinned the memoryjs checkout at 4.2.0, and the local `file:` link resolves to 5.2.0. The pin is now the 5.2.0 release commit.
- **The tests also run on Windows.** The CI job has a `windows-latest` leg that builds the two sibling repositories and runs `bun run test`. The typecheck, lint, format and build steps stay on Linux. A new step runs `python3 --version` on each leg: the REPL tests skip when `python3` does not start, and the step makes that case a failure.

### Security

- **`zod` moves from 4.4.3 to 4.6.6 (dependency and override).** A high advisory covers versions below 4.6.6.
- **`ws` moves from 8.21.3 to 8.23.1 (high advisory GHSA-37g9-w4hg-h9qr).** `ws` is a transitive dependency of `jsdom`; the update stays inside the range `jsdom` allows. Only the one lockfile entry changes.

### Added

- **Behaviour change: `createLlmIntentHandler` defaults to a local Ollama transport.** The new `createOllamaTransport`
  (`src/orchestrator/ollama-transport.ts`) calls `POST /api/chat` on a local Ollama server and needs no API key.
  `transport` is now optional; when it is absent, the handler uses `createOllamaTransport()`. `NC_OLLAMA_URL` (default
  `http://127.0.0.1:11434`) and `NC_OLLAMA_MODEL` (default `qwen3:8b`) override the server and the model. `numCtx` or `NC_OLLAMA_NUM_CTX` sets the context window (`options.num_ctx`). The Anthropic
  transport stays opt-in: a host must call `createAnthropicTransport` or `createAnthropicIntentHandler`.

### Security

- **`vitest` and `@vitest/coverage-v8` move from 4.1.11 to 4.1.12 (range `^4.1.12`).** `bun audit` reported two moderate advisories
  against `@vitest/mocker` 4.1.11: GHSA-qxg6-89mg-rqv8 and GHSA-xp26-3454-mjgp. Both are fixed in 4.1.12, the lowest version
  that carries the fix. Development dependencies only; no runtime dependency changes. `bun audit` reports no vulnerabilities after
  the change.
- **The `brace-expansion` lockfile entry moves from 5.0.9 to 5.0.12.** `bun audit` reported three advisories against 5.0.9:
  GHSA-6j4f-fj2g-mc7p and GHSA-qhr7-859c-m2p7 (both high) and GHSA-q2hr-2g5m-vwhr (moderate). All three are denial of service
  through brace patterns. 5.0.12 is the latest 5.x release and no advisory covers it. The package is a transitive development
  dependency (`minimatch` under `eslint`), so no runtime dependency changes. Measured on the lockfile alone in an empty
  directory: 5 findings before, 2 after. The two that remain (`source-map-js` and `esbuild`) are not part of this change.

### Changed

- **The architecture documents agree with repo-tools 2.2.3.** `repo-tools check . --docs=docs/architecture` failed 4
  claims on the unmodified tree with 2.2.2 and 9 claims with 2.2.3. Every claim is repaired. `repo-tools map`
  regenerates the generated reports. It also adds five reports that the canonical set holds and the repository did not:
  `dependency-layers.json`, `duplicate-symbols.json`, `file-inventory.json`, `package-export-surfaces.json` and
  `unused-analysis.json`.
  `.prettierignore` lists `duplicate-symbols.md`, a generated report, as it lists the other generated reports.
  The `.tsx` files now read with the TSX grammar, so `totalExports` is 365 (it was 361) and `totalSymbols` is 108 (it was
  104).

  The old figures for orphaned files (6) and test files (17) came from the earlier Python tool. They equal the new
  figures (1 and 22) plus the five `.test.tsx` files, which the new tool files as tests. The one orphan is
  `src/test-setup.ts`, which `vitest.config.ts` loads in `setupFiles`. `FILE_INVENTORY.md` states the new counts, a
  line total for each area, and no longer needs a scope note. The documents name `repo-tools` and no longer the
  removed Python tool. The drift gate exits 0 (44 claims in 7 documents).

- **The dependency-graph generator comment names the right gate.** The comment in
  `tools/create-dependency-graph/create-dependency-graph.ts` named the removed Python tool `repo_map.py`. It now names
  `repo-tools check`. No behaviour changes.

### Fixed

- **The Python worker starts on Windows with the Python install manager.** `createWorkerSpawnOptions` gave the worker five variables and no `LOCALAPPDATA`. The `python3` launcher of the install manager finds the installed runtimes through `LOCALAPPDATA`. Without it, the launcher started a download of a runtime into the temporary folder, and the worker did not send `ready`: 20 of 23 tests of `src/compute/python-repl.test.ts` failed on a time limit. On `win32` the worker environment now also has `LOCALAPPDATA` and `SystemRoot`. Both are paths. The environment on other platforms does not change, and no other host variable is forwarded.
- **Removed the dead root `bun` Dependabot entry.** No dependency-update ecosystem works on a
  Bun-managed root right now: `bun` fails with "Unsupported bun.lock 'lockfileVersion' 2" and `npm`
  aborts during file fetching with "npm_and_yarn ecosystem cannot update bun.lock". Each error
  recommends the other. Measured fleet-wide 2026-10-01: 19 dead updater jobs. The entry was failing
  weekly and proposing nothing, so it was removed and the reason recorded in `dependabot.yml`.
  Security alerts are unaffected; automated remediation is what stops. `github-actions` updates
  continue.

### Verified

- **NC is correct against MemoryJS 4.2.0.** The `@danielsimonjr/memoryjs`
  dependency is a `file:../memoryjs` link, so the version is whatever the
  sibling clone holds. The link resolves live: `node_modules/@danielsimonjr/memoryjs`
  is a junction into that clone, and the clone reports `4.2.0`. Against that
  code the full gate is green — typecheck, lint, 147 tests in 22 files, and
  the build.

  The 4.0.0 change with the most reach is the `loadGraph()` ownership
  contract: the result is now a read-only borrowed view, deep-frozen outside
  production, so a consumer that edits it throws `TypeError`. **NC calls
  `loadGraph()` nowhere.** It consumes memoryjs through types only (`Entity`,
  `Relation`, `GraphProjection`, `JSONValue` in `src/memory/projection.ts`)
  plus the `ObservableDataModel` adapter, which owns the load itself. The
  projection is a pure read: it copies `observations` and builds new objects,
  so it never writes through the borrowed arrays. The other four changes
  (project-scoped API keys, fixed REST 4xx bodies, RateLimiter TTL/LRU
  defaults, `DurableReplaceError`) sit behind APIs NC does not call. No
  `src/` change was needed for the upgrade.

  The CI workflow did need one, and that is the real version bump in this
  change. See the first entry under Fixed: the `file:` link and CI disagreed
  about which MemoryJS this repository builds against.

### Documentation

- **Every exported symbol now carries a doc comment.** `code_docs.py check src`
  reported **46 MUST issues** (exported symbols with no doc comment) and
  exited 1. Every one is now documented by hand, not stubbed: 72/72 exported
  symbols, 0 MUST. The stub generator was not used, because every stub it
  writes carries a `TODO:` marker that the same gate fails on.
- **The architecture-docs gate now exits 0.** `repo_map.py check` reported
  **9 findings** and exited 1: every document in `docs/architecture/` lacked
  a `## Verification` section, so the gate could not check a single one of
  them. A document the gate cannot check must not look like a document the
  gate checked and matched, which is why the tool reports that as a failure
  rather than a pass. The six hand-written documents now carry a Verification
  table built from real `repo_map` metrics.
- **The generator writes its own gate opt-out.** `DEPENDENCY_GRAPH.md`,
  `TEST_COVERAGE.md` and `unused-analysis.md` are generated and hold no
  hand-written claim, so they declare `<!-- repo-map:no-verification -->`
  plus a do-not-edit banner. `tools/create-dependency-graph` emits both
  lines. A marker added by hand would survive only until the next
  `bun run docs:deps` and the gate would then fail a full cycle later,
  looking like a new defect.
- **Added the two missing canonical documents**, `FILE_INVENTORY.md` and
  `duplicate-symbols.md`, and a Documentation section in the README that
  links the whole set.
- **Removed the personal maintainer attribution.** `OVERVIEW.md` ended with a
  `Maintained by` line naming a person. A repository is a product written for
  a general reader, and a documentation footer is not one of the places a name
  belongs — those are `LICENSE` and copyright lines, the `package.json` author
  field, git commit authorship, and the organisation name inside URLs and
  package names. The line is deleted, not replaced.

  The 2026-08-29 audit records the same thing as finding NC-084, and its
  heading quoted the line verbatim. Deleting that heading would have orphaned
  the finding, so the heading keeps the finding and drops the name. The
  companion `docs/audits/2026-08-29-findings.md` already summarised NC-084
  without it.

- **Removed the hand-maintained `Version` and `Last Updated` stamps** from all
  eight hand-written architecture documents. A stamp that a person edits, kept
  beside a `CHANGELOG.md` that records the same thing, is a second source of
  truth: it drifts by construction, and every one of these had already drifted
  to 2026-08-29. Nothing consumed them — the only code that touches such a
  stamp is `tools/create-dependency-graph`, which writes its own, and neither
  doc gate reads one.

  The stamps in `DEPENDENCY_GRAPH.md`, `TEST_COVERAGE.md` and
  `unused-analysis.md` stay. The generator rewrites those on every
  `bun run docs:deps`, so they are maintained by a tool rather than by hand
  and cannot drift.

### Fixed

- **CI built MemoryJS v3.4.0 while local development built 4.2.0.**
  `.github/workflows/ci.yml` checks the sibling repositories out at pinned
  SHAs, and the memoryjs pin was `af11456` — v3.4.0. The `file:../memoryjs`
  link has no version to bump, so this pin was the only place a MemoryJS
  version is actually written down, and it had drifted a major version
  behind the clone every local run used. A green CI therefore proved nothing
  about 4.x. Pinned to `2e10299` (v4.2.0), so CI now builds what development
  builds.
- **The format gate held generated documents to a hand-written style.**
  `.prettierignore` already excluded the four generated JSON and YAML
  artifacts but not the three generated markdown reports, so `prettier`
  checked output that `bun run docs:deps` owns byte for byte. Every
  regeneration therefore broke CI until somebody ran `bun run format`, and
  the next regeneration broke it again. This is what failed CI on the first
  push of this branch. The three reports are now ignored for the same reason
  their JSON siblings already were.
- **Stale counts in the hand-written architecture documents.** `OVERVIEW.md`
  and `ARCHITECTURE.md` both claimed "20" test files and `INVARIANTS.md`
  claimed "15 test files; 84 `it`/`test` cases". The tree holds 22 test
  files and the suite runs 147 cases. None of the three claims was gated,
  because the gate reads only a Verification table and no document had one.
- **Two file counts that look like a contradiction now carry their scope.**
  `file-inventory.json` files a `.tsx` test under the `src` area, not under
  `tests`, so area `tests` reads 17 while the tree holds 22 test files. Both
  numbers are correct and describe different sets. The documents now give the
  scope and the source of each, and record that the areas still sum to the
  whole: 41 non-test source + 22 test + 1 tool + 2 config = 66.

### Changed

- **TypeScript raised to `^7.0.2`.** This repo hit BOTH TS 7 blockers; both are gone.

  **Build:** declarations now come from `tsc --emitDeclarationOnly` rather than tsup.
  tsup emits them via `rollup-plugin-dts`, which needs TypeScript's programmatic
  Compiler API -- TS 7.0 does not ship it (expected in 7.1). tsup's bundling is
  esbuild and unaffected. `src/index.ts`, `src/core.ts` and `src/react.ts` are real
  top-level files, so tsc produces exactly the flat `dist/*.d.ts` names the `exports`
  map already points at -- verified file by file against all three subpaths.

  **Lint:** ESLint replaced by `oxlint`. The layering guard is preserved in full --
  `src/orchestrator/**` and `src/compute/**` still may not import react, react-dom,
  the `@json-ui` UI packages, or reach sideways into `../renderer`, `../app` or
  `../observer`. Control-tested: a probe importing react from `src/orchestrator`
  is rejected, and removing it returns exit 0.

### Fixed

- **A dead import in `src/runtime/context.ts`.** `NC_OBSERVER_STALE_THRESHOLD` was
  imported but referenced only inside a comment. The old config used `extends: []`,
  so no preset ever enabled `no-unused-vars` and nothing had ever checked. Found by
  the new linter on its first run.

### Changed

- **Bun pinned to 1.4.2** in `packageManager`, `engines.bun` and the CI workflow, and
  `tsconfig.json` now declares `"types": ["node"]` explicitly rather than relying on a
  dependency to drag node types in.

- **TypeScript stays at `5.9.2`: TypeScript 7 is BLOCKED here TWICE over.** `tsup`'s
  declaration emitter crashes on it (`useCaseSensitiveFileNames`, upstream tsup #1405 /
  #1408) and `typescript-eslint` refuses it outright. Both trace to the same cause --
  TS 7.0 shipped without the stable programmatic Compiler API, expected in 7.1.

### Breaking

- **`createNCRuntime` is synchronous.** There was never any I/O; `await createNCRuntime(...)` still works.
- **`createStubIntentHandler` requires `catalog`** and rejects `nextTree` results that fail `validateTree`.
- **`NC_CATALOG_VERSION` is `nc-starter-0.3`.** Field ids, action names, string caps, optional `direction` / `multiline` / `inputType` / `visible`, and `Select`.
- **React is a peerDependency.** Import `neural-computer/react` or the root barrel from Client Components. Use `neural-computer/core` from Node.
- **`@anthropic-ai/sdk` is a runtime dependency** of the Anthropic adapter (`createAnthropicTransport`). Tests inject `send` or a fake `NCLlmTransport` and never call the network.

### Added

- **Python REPL compute arm (`src/compute/`).** `createPythonRepl()` spawns a persistent CPython worker (`python3 -u -I -X utf8`) and speaks JSON lines. `exec` / `set` / `get` / `loadContext` / `reset` / `isBusy` / `destroy`. One operation at a time; timeout kills the worker and respawns empty. Optional `llmQuery` implements in-REPL `llm_query`. Not attached to `NCRuntime`. Exported from `neural-computer/core` and the root barrel, not from `/react`. Spec: `docs/specs/2026-08-29-compute-rlm-repl-design.md`.
- **LLM intent handler (`src/orchestrator/llm-handler.ts`).** `createLlmIntentHandler` composes an observation (catalog prompt, acceptance contract, intent, durable snapshot, observer JSON), runs a tool loop (`commit_ui_tree`, optional `python_*`, `durable_write`), and commits one catalog-valid tree. `durable_write` uses `onDurableWrite` if supplied, otherwise `ObservableDataModel.write` or `set`. `createAnthropicIntentHandler` / `createAnthropicTransport` adapt Anthropic Messages. Tests inject a fake transport (no network). Spec: `docs/specs/2026-08-29-llm-intent-handler-design.md`. Not HTTP streaming into `useCommittedTree` (that hook remains for hosts with a patch endpoint).
- **`AnyCatalog`.** Re-exported from `@json-ui/core` (JSON-UI v0.2.0). Catalog props use that type instead of repeating `Catalog<any, any, any>`.

### Fixed

Audit `docs/audits/2026-08-29-full-codebase-audit.md` (NC-001–NC-092). Highlights:

- Invalid trees no longer reach JSON-UI's `Renderer` (last-good tree stays on screen). React and the observer both walk Zod-stripped data.
- Same field id cannot change component type across commits.
- Backpressure is visible: `isIntentInFlight` / `subscribeIntentFlight`; buttons disable.
- `emitIntent` contract: drops resolve; handler failures reject; in-flight flag always clears.
- `cancel` discards the staging buffer after the IntentEvent snapshot is built.
- `Button.action.name` is `submit_form | cancel`. Observer cache is frozen. Projection uses null-prototype maps and emits relations.
- CI pins JSON-UI `6fa0f69` (v0.2.0: `AnyCatalog`, `store.write`, registry context) and memoryjs `af11456` (v3.4.0: `adapter.write` / `onWrite`). `format:check` runs in CI. Zod is pinned to `4.4.3` so `skipLibCheck` can stay `false`. `NCRenderer` passes `registry` only to `JSONUIProvider`.
- Intent payloads are capped (`NC_STAGING_MAX_FIELDS`, `NC_SNAPSHOT_MAX_BYTES`). Mismatched renderer catalog/version throws. `destroy()` bumps a generation and clears the in-flight flag.
- Path C integration tests live at `src/integration/path-c.test.tsx`. Vitest `setupFiles` cleans up the Testing Library DOM between tests.
- Architecture docs (`docs/architecture/`) rewritten to match this tree: seven state surfaces, catalog `nc-starter-0.3`, validation during render, public `isIntentInFlight`, `neural-computer/core` and `/react`. Plan files no longer contain author-machine Dropbox paths.
- **CI `run: |` block indentation.** The typecheck / lint / format / test / build lines were less indented than `bun install`, so GitHub Actions could treat them as outside the script. The job also prints `python3 --version` and asserts `dist/worker.py` exists after build.
- **`durable_write` path/value gates.** Reject empty paths, `__proto__` / `constructor` / `prototype` segments, and non-JSON or oversized values. Side-effect tools after a successful `commit_ui_tree` in the same assistant turn are ignored. Handler `catalog` must be `runtime.catalog`.
- **REPL spawn isolation.** Worker gets a minimal env and `tmpdir` cwd (no inherited `ANTHROPIC_API_KEY`). `llm_query` prompt/reply are byte-capped. Restricted `__builtins__` is a `MappingProxyType`.
- **Field-id type stability includes `Select`.** Same id cannot flip between TextField / Checkbox / Select.
- **React cannot write durable state.** `JSONUIProvider` gets a read-only store wrapper. `extraRegistry` cannot override built-in Button (tested). `action.params` reserved keys are rejected.

### Known deferred items

- **Catalog migration** for trees emitted against `nc-starter-0.1` / `nc-starter-0.2`.
- **Persistent staging buffer across process restart** (explicit non-goal of the April-11 spec).
- **memoryjs graph mutation DSL** — path-shaped writes go through `adapter.write()` / `onWrite` or NC `onDurableWrite`; hosts still map `{path, value}` onto `entityManager` / transactions.

---

## [0.1.0] - 2026-04-16

Snapshot of v1 + Path C as shipped 2026-04-15/16, **before** the 2026-08-29 audit remediation recorded under [Unreleased]. Bullets below describe that snapshot: `createNCRuntime` was documented as async, catalog version was `nc-starter-0.1`, React lived in `dependencies`, validation ran in `useLayoutEffect`, and several file/test counts are lower than the current tree. Do not treat this section as current behavior.

### Added

- **Path C: LLM observer (`src/observer/`, 2026-04-16)** — new module wrapping `@json-ui/headless` to produce a normalized JSON view of every committed UI tree. `NCRuntime` gains a `runtime.observer` field exposing `render(tree)`, `getLastRender()`, `getLastRenderPassId()`, `getConsecutiveFailures()`, `serialize("json-string" | "html")`, and `destroy()`. The observer is constructed by `createNCRuntime` from the new required `catalog` option, driven by `NCRenderer.useLayoutEffect` (one new call after reconcile), and disposed by `runtime.destroy()`. Orchestrator reads the observer when composing observations for the LLM. Five NC headless components (`Container`, `Text`, `TextField`, `Checkbox`, `Button`) mirror the React input registry; input components emit a `currentValue` in `NormalizedNode.props` only when the staging buffer has a value for the id.

  New invariants:
  - **Invariant 12 — Observer shadows React renders.** After a successful tree commit, `getLastRender()` returns the normalized version of that same tree.
  - **Invariant 13 — Observer failure is best-effort but detectable.** Registry throws log via `console.warn`, the cached render stays at the last good value, `getConsecutiveFailures()` advances, and `getLastRenderPassId()` does not. Callers detect runaway staleness by pairing the two counters.

  Per spec line 367, the observer reflects the last _tree_ commit, not the last keystroke — up-to-the-click field values travel on `IntentEvent.staging_snapshot`, not through the observer cache. The end-to-end integration test asserts both paths in parallel.

- **Path C design spec + implementation plan (docs only, 2026-04-16)** — `docs/specs/2026-04-16-headless-dual-backend-design.md` and `docs/archive/2026-04-16-headless-dual-backend-plan.md`. Specifies the LLM observer: a runtime-owned headless renderer (`@json-ui/headless`) that shadows every React tree commit and exposes a structured `NormalizedNode` view for the orchestrator. 11-task plan (TDD, bite-sized, ~66 tests after implementation). Both the spec and the plan were reviewed by an Opus + Sonnet agent team with the RLM skill and verified via HonestClaude. Review caught and fixed: 5 JSON-UI API mismatches in the spec sketches (positional HeadlessComponent signature, required `catalog` in `HeadlessRendererOptions`, single-arg `render`, identity `JsonSerializer`, required `emitters` on HTML serializer), missing call sites in the plan (`nc-app.test.tsx` lines 13 + 80), stale architecture doc references, a broken Invariant 13 test (walker emits fallback `Unknown` node for unknown types but DOES bubble component-function throws — test now uses a throwing component registry via a new optional `registry` override on `CreateNCObserverOptions`), and a test-count miscounting (10 → 19 new `it()` blocks). Implementation is the next task.

- **Architecture documentation (`docs/architecture/`)** — 9 files covering the full NC v1 surface: OVERVIEW.md (high-level summary, architecture diagram, stats, quickstart), ARCHITECTURE.md (system layers, design decisions, six state surfaces, failure modes), COMPONENTS.md (per-file reference for all 17 source files), DATAFLOW.md (type-click-intent-commit-render loop with diagrams), API.md (all 24 public exports with signatures and options), INVARIANTS.md (all 11 spec invariants with test locations). Plus three auto-generated files: DEPENDENCY_GRAPH.md (file-level imports/exports/Mermaid diagram), TEST_COVERAGE.md (13/17 source files tested, 4 untested are barrel re-exports), unused-analysis.md.

- **Codebase inventory tool (`tools/create-dependency-graph/`)** — cloned from `memoryjs/tools/create-dependency-graph` with `.tsx` file support (source/test discovery, `resolvePath` with `.tsx` + `index.ts` fallback, `stripTsExt` helper). Generates DEPENDENCY_GRAPH.md, dependency-graph.json/yaml, dependency-summary.compact.json, TEST_COVERAGE.md, test-coverage.json, and unused-analysis.md. Run via `npm run docs:deps`.

- **v1 scaffold implementing `docs/archive/2026-04-15-neural-computer-v2-plan.md`** — 13 tasks covering the full React-side Path C integration. Ships 47 tests across 11 test files; typecheck + build clean; public barrel exposes 13 runtime symbols (24 total with types).

- **Catalog (`src/catalog/`)** — `ncStarterCatalog` built via `@json-ui/core`'s `createCatalog`. Declares five components (`Container`, `Text`, `TextField`, `Checkbox`, `Button`) and two actions (`submit_form`, `cancel`). Every input component carries a required `id: z.string()` prop for staging-buffer keying. `Button.action` is optional but when present accepts `{name, params?}` so LLM-emitted action declarations reach the orchestrator intact. `NC_CATALOG_VERSION = "nc-starter-0.1"` is a branded string threaded through every emitted `IntentEvent.catalog_version`.

- **Core types (`src/types/`)** — `NCRuntime` interface, `NCIntentHandler` type alias, and `NCCatalogVersion` nominal brand. `NCRuntime` exposes `stagingBuffer`, `durableStore`, `emitIntent`, `setIntentHandler`, and `destroy`. The `setIntentHandler` slot is deliberate: it lets the runtime be constructed synchronously at app start while the actual handler (which closes over React's `setTree`) is installed later in a `useEffect`.

- **Runtime factory (`src/runtime/`)** — `createNCRuntime({ durableStore })` returns an `NCRuntime` with a fresh `StagingBuffer`, a mutable intent-handler slot, and a backpressure gate. The gate enforces NC Invariant 10: `intentInFlight` flips true before `await`, false in `finally`, and the handler is captured via `const currentHandler = intentHandler` BEFORE the await so mid-flight handler swaps do not corrupt the running call. `emitIntent` warns (does not throw) when called before `setIntentHandler` or after `destroy`.

- **Stub intent handler (`src/orchestrator/handle-intent.ts`)** — `createStubIntentHandler({ nextTree, onTreeCommit })` returns a deterministic `NCIntentHandler` that maps an `IntentEvent` to a `UITree` via the pure `nextTree` function and calls `onTreeCommit` with the result. The real Anthropic SDK-backed handler is deferred to a follow-up spec; this stub keeps the runtime testable end-to-end without an LLM.

- **Memory projection (`src/memory/`)** — `defaultNCProjection(entities, relations)` returns a flat `Record<string, JSONValue>` view: `entitiesByType` groups entities by their `entityType`, `entities` indexes by name for O(1) lookup, and `relationCount` exposes a scalar for diagnostic display. Full relation projection is deferred. Pure function, JSON round-trip safe. Intended to be passed as the `projection` option to `createObservableDataModelFromGraph` from memoryjs.

- **React input components (`src/renderer/input-components.tsx`)** — `NCContainer`, `NCText`, `NCTextField`, `NCCheckbox`, `NCButton`. Input components bind to the shared `StagingBuffer` via `@json-ui/react`'s `useStagingField` hook. `NCButton` fires catalog actions via `useActions().execute`, forwarding BOTH `name` AND `params` (so `DynamicValue` literals inside `action.params` reach `ActionProvider` and resolve against staging via `resolveActionWithStaging`).

- **`NCRenderer` (`src/renderer/nc-renderer.tsx`)** — mounts `@json-ui/react`'s `JSONUIProvider` with NC's runtime-shared `StagingBuffer` and `ObservableDataModel`, wires `onIntent` to `runtime.emitIntent` via a `.catch` that logs handler exceptions, and runs `catalog.validateTree + reconcile` on every committed tree in a `useEffect`. Trees that fail validation (Zod errors OR field-ID duplicates) are skipped — the staging buffer is left untouched, preserving user input across rejection. Passes `registry` to both `JSONUIProvider` (for forward-compat) and `Renderer` (which requires it structurally).

- **`useCommittedTree` (`src/renderer/use-committed-tree.ts`)** — thin wrapper around `useUIStream` that pre-selects `commitMode: "atomic"`. NC consumers that reconcile on tree identity MUST use this hook, not `useUIStream` directly — NC Invariant 9 forbids reconciling against partial streams, and the atomic mode in `@json-ui/react` suppresses every `setTree` call until the stream completes successfully.

- **`NCApp` (`src/app/nc-app.tsx`)** — top-level React mounting component. Owns `useState<UITree>(initialTree)`, calls `runtime.setIntentHandler(buildIntentHandler(setTree))` in a `useEffect`, and renders `NCRenderer`. The `buildIntentHandler: (setTree) => NCIntentHandler` prop lets the caller close over `setTree` when constructing the handler (typically via `createStubIntentHandler({onTreeCommit: setTree})`). The factory pattern bridges the runtime's synchronous construction with React's post-mount lifecycle without mutating state across function boundaries.

- **Orchestrator buffer-isolation test (`src/orchestrator/buffer-isolation.test.ts`)** — meta-test that walks every non-test file under `src/orchestrator/` and asserts no forbidden import pattern (React, `react-dom`, `@json-ui/react`, `../renderer`, `../app`). Enforces NC Invariant 7 structurally rather than by convention.

- **End-to-end integration test (`src/integration.test.tsx`)** — covers the full Path C React flow: (1) type → submit → `IntentEvent` with full staging snapshot + `catalog_version` threaded through, (2) reconciliation preserves matching IDs and drops orphans across tree transitions, (3) `action_params` and `staging_snapshot` stay separate on key collision (NC Invariant 6), (4) `DynamicValue {path: "email"}` params resolve against staging at the NC layer (NC Invariant 11), (5) backpressure rejects a second click while the first intent is in flight (NC Invariant 10).

- **Scaffold config (`vitest.config.ts`, `tsup.config.ts`, `.eslintrc.cjs`)** — vitest jsdom env with `passWithNoTests: true` and a `resolve.alias` pinning `react`/`react-dom` to NC's own `node_modules` (because `@json-ui/react` installs as a symlink via `file:` deps and JSON-UI's own `node_modules/react` was shadowing NC's in Node's module resolution walk). tsup builds ESM + CJS + `.d.ts` with sourcemaps. ESLint config is a minimal root.

### Changed

- **`createNCRuntime` signature (minor breaking, 2026-04-16)** — now requires `catalog` and accepts an optional `catalogVersion`. Required because the runtime-owned LLM observer's headless renderer binds the catalog at construction (see `@json-ui/headless`'s `HeadlessRendererOptions.catalog` requirement; the renderer does not accept a per-call catalog).

  Migration:

  ```typescript
  // Before
  await createNCRuntime({ durableStore });

  // After
  await createNCRuntime({
    durableStore,
    catalog: ncStarterCatalog,
    catalogVersion: NC_CATALOG_VERSION,
  });
  ```

  Callers using `NCApp` are unaffected if `NCApp` wires the runtime internally. Direct `createNCRuntime` callers (custom integrations that construct the runtime before mounting `NCApp` or `NCRenderer`) must update. All 15 internal call sites updated in the same commit as the signature change.

### Fixed

- **`NCButton` dropped `action.params` on execute** (found by the post-implementation Opus architectural review). The React component's prop type narrowed `action?` to `{name: string}`, omitting the `params` field declared in the catalog schema. Any LLM-emitted `action.params` silently vanished — the orchestrator's `IntentEvent.action_params` was always empty regardless of what the tree declared. This defeated NC Invariants 6 (action_params vs staging_snapshot separation) and 11 (DynamicValue pre-resolution) at the source. Fixed by widening the prop type to include `params?: Record<string, unknown>` and forwarding `{name, params}` through `execute()`. Two new integration tests pin the fix.

- **`runtime.emitIntent` rejection was silently swallowed** (same review). `NCRenderer` called `void runtime.emitIntent(event)` in its `onIntent` callback, which drops any rejection the handler produced. A throwing intent handler surfaced as a UI that appeared to do nothing. Fixed by changing to `runtime.emitIntent(event).catch(err => console.error(...))`. The `intentInFlight` flag in `createNCRuntime`'s `finally` already cleared on throw so the runtime was recovering; this just gives a diagnostic trail.

- **Second post-ship review (RLM + HonestClaude, 2026-04-15)** — a full Opus-architectural + Sonnet-tactical sweep through NC v1 source, tests, configs, and upstream API ground truth. Ten real issues found, all HonestClaude-verified and fixed in this patch:

  1. **`NCRenderer` reconciled over the raw unvalidated `tree` prop, not the Zod-parsed `result.data`.** Zod v4 strips unknown keys by default, so a Container element with a stray `id: "phantom"` prop passed `catalog.validateTree` (the stray key was stripped in `result.data`) while `collectFieldIds(rawTree)` still picked it up and marked `"phantom"` as a live staging field — a phantom entry that would survive every reconcile pass forever. Fixed by walking `result.data!` instead of `tree`. Regression test in `nc-renderer.test.tsx` uses `as unknown as UITree` to sneak a Container with a stray `id` past the strict prop types and asserts the phantom entry is dropped.

  2. **Reconcile ran in `useEffect`, leaving a one-frame window** where an orphan field's unmounted React component could leave its staging value visible to any reader of the buffer. Fixed by switching to `useLayoutEffect`, which runs synchronously after DOM mutations but before paint. The reconcile is a pure in-memory operation so the layout-effect timing has no perf cost.

  3. **`vitest.config.ts` react dedup alias covered `react` and `react-dom` but NOT `react/jsx-runtime` / `react/jsx-dev-runtime`.** With tsconfig `"jsx": "react-jsx"`, every compiled `.tsx` file imports from `react/jsx-runtime`, and without pinning the subpath, the symlinked `@json-ui/react` could still resolve to its own React instance via JSON-UI's `node_modules` — reintroducing the two-React-instances bug the base alias was added to fix. Fixed by adding explicit `react/jsx-runtime` and `react/jsx-dev-runtime` aliases.

  4. **`NCRuntime.emitIntent` docstring claimed "Rejects the event synchronously (and logs)"** but the actual implementation resolves (never rejects) and logs. Fixed the docstring to describe the real contract: returned promise always resolves, backpressure and missing-handler drops produce warnings only, handler rejections propagate through the returned promise.

  5. **`src/index.ts` public-entry header comment pre-promised `@json-ui/headless`** as a v1 dependency. NC v1 does not use `@json-ui/headless` — the primitives (shared `stagingBuffer` and `durableStore`) are shaped for a future dual-backend integration but no v1 code mounts a headless session. Fixed the header to say so.

  6. **`NCButton.onClick` bare-voided the `execute(...)` promise** — same failure mode as the already-fixed `NCRenderer.onIntent`. `execute` returns `Promise<void>` and rejects when the `ActionProvider`'s `onIntent` throws or `resolveActionWithStaging` hits an unresolved `DynamicValue`; `void` silently swallowed those, turning real errors into clicks that appear to do nothing. Fixed by attaching a `.catch(err => console.error(...))`.

  7. **NC Invariant 4 (staging snapshot reads are non-destructive) had no test.** Added `src/runtime/context.test.ts` coverage that writes two values, reads the snapshot multiple times through `runtime.stagingBuffer.snapshot()` plus routes an intent, and asserts all values are still in the buffer afterwards.

  8. **`createStubIntentHandler` had no test for a throwing `nextTree`.** NCRenderer's `onIntent` and NCButton's `execute` both attach `.catch` handlers that depend on rejections propagating up through the handler chain — if the stub silently swallowed a throwing `nextTree`, those diagnostics would never fire. Added a test asserting `handler(event)` rejects when `nextTree` throws and that `onTreeCommit` is not called.

  9. **`src/orchestrator/buffer-isolation.test.ts` `FORBIDDEN_IMPORTS` list missed `@json-ui/headless`.** The test is the structural guarantee that the orchestrator stays renderer-agnostic; `@json-ui/headless` is just as much a "renderer" as `@json-ui/react` is, and leaving it out meant a future accidental import would not trip the guard. Added the pattern.

  10. **`NCApp.buildIntentHandler` JSDoc did not document the stability requirement.** An inline arrow `buildIntentHandler={(setTree) => createStubIntentHandler({...})}` has a new identity on every parent render, which re-runs the install `useEffect` and rebuilds the handler every commit — not a correctness bug (the old handler is cleanly replaced) but wasteful, and React strict mode amplifies the churn during development. Documented the stability requirement with a note to memoize with `useCallback` or hoist to module scope.

  Net test count change: 44 → 47 (one test added for Invariant 4, one for throwing `nextTree`, one for the Zod strip regression). Typecheck + build still clean.

### Dependencies

- **`file:` deps for local development.** Until `@json-ui/core`, `@json-ui/react`, and `@danielsimonjr/memoryjs` are published to npm, NC's `package.json` points at the sibling repos via relative `file:` paths. `npm install` creates symlinks; the vitest `resolve.alias` above deduplicates React across those symlinks. When the libraries publish, NC will switch to semver-pinned registry entries.

- Bumped `@danielsimonjr/memoryjs` target from `^1.8.0` to `file:../memoryjs` (which ships the 1.10.0 `createObservableDataModelFromGraph` adapter).
- Added `react-dom` to `dependencies` (NC is a React app, not a library).
- Added `@types/react-dom` to `devDependencies`.
- Added npm `overrides` forcing `react` / `react-dom` to a single version across the dep tree.

### Known deferred items

- **Real LLM-backed intent handler.** The v1 ships `createStubIntentHandler` only. A follow-up spec will introduce `createAnthropicIntentHandler` against `@anthropic-ai/sdk`, streaming the response and feeding patches through `useCommittedTree`'s atomic mode.
- **Python REPL subprocess dispatch.** The RLM-pattern computation arm from the NC architecture paper. Independent subsystem; separate spec.
- **Persistent staging buffer across process restart.** Explicit non-goal in the ephemeral-UI-state spec (Risk 3 + Open Question 3).
- **Catalog versioning / migration.** `NC_CATALOG_VERSION` is a constant. Trees emitted against `nc-starter-0.1` need a migration if replayed.
