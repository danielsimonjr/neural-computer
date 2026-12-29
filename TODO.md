# TODO

Work tracker for this repo. Per-repo tasks live here; workspace-level initiatives live in
`~/Github/TODO.md`. File a task as `- [ ]` BEFORE starting it, tick `- [x]` when it lands, and
record what changed and why in `CHANGELOG.md`.

## Landed

- [x] **The documentation gate does not count exported constants.** `repo-tools docs check` counted
      functions, classes, interfaces and types, so 49 exported constants had no gate and 19 had no doc
      comment. Fix: `@danielsimonjr/repo-tools` 2.11.0 (the pin in `package.json`), the key
      `"constants": true` in `.code-docs.json`, and a doc comment on each of the 19 constants. The gate
      now reads `PASS -- 139/139 exported symbols documented` (was 90/90).
- [x] **The "Key Statistics" tables state counts that the generated reports contradict.** OVERVIEW and
      ARCHITECTURE stated 65 files and 22 test files; the reports state 71 and 25. `repo-tools check`
      reads only a three-column table under a "Verification" heading, so it never saw them. Fix: each
      table is a "Verification (key statistics)" section (41 claims, 34 before). A count with no claim
      is removed, and the text points to the generated report. Those counts are test files, test cases,
      area counts, surfaces and invariants.
- [x] **The REPL timeout test fails under CPU load.** `timeoutMs` also limited the start of the Python
      interpreter, so a slow start made `createPythonRepl` or the first call after a timeout fail with
      `spawn`. Fix: a separate `startTimeoutMs` budget, and the operation timer starts when the worker is
      ready. A test with a slow-start worker shows the defect without CPU load.
- [x] **Documents name commands that do the wrong job.** `bun run docs:deps` rewrote seven committed
      reports because `repo-tools map` now makes them. `bun test` starts the Bun test runner, and CI runs
      vitest through `bun run test`. Fix: remove the script and name the real commands.
- [x] **The old dependency-graph generator is dead code.** `repo-tools map` makes the reports, and the
      script `docs:deps` is gone. Fix: remove `tools/create-dependency-graph`, the three devDependencies
      that only it used (`js-yaml`, `@types/js-yaml`, `tsx`) and the two ignore-list entries for `tools/`.
- [x] **MemoryJS 4.2.0 verification** — PR #26 (`chore/verify-memoryjs-4.2.0`), merged as `0ed7d6c`
      on 2026-09-15. This package is private and consumes MemoryJS through a sibling dependency
      (`link:../memoryjs` since PR #47), so there is no version range to bump; the work was proving
      the code is correct against 4.x and clearing both doc gates. CI has since pinned MemoryJS
      v5.2.0 (`7f87b53`, PR #39). (done, PR #26 `0ed7d6c`)
- [x] **`bun install` copies the whole `../memoryjs` folder, `.git` included, into `node_modules`.** The
      dependency `file:../memoryjs` makes bun copy the sibling folder by hard link: about 5,500 files,
      with the 2,353 files of its `.git`, `coverage`, `docs` and `benchmarks`. A write through one path
      shows in the other repository, and a tool refused to make git worktrees of memoryjs. Fix: find the
      mechanism by experiment, then add a guard that fails when a package folder below `node_modules`
      holds a `.git` entry, and run it in `bun run test` and in CI after the install step. Done: the
      dependency is `link:../memoryjs`, and the guard is `scripts/check-node-modules-clean.mjs`.
- [x] **Documentation sweep, 2026-12-28.** Six completed or superseded plans moved to `docs/archive/`
      with evidence notes; every broken reference fixed (README, AGENTS.md, CLAUDE.md, CHANGELOG.md,
      specs, audits); `docs/README.md` and `scripts/README.md` added as indexes; TODO status corrected
      (PR #26 merged, CI pin v5.2.0, SHOULD count 105). Verified: both doc gates pass and
      `repo-tools map` output matches the committed reports. No CHANGELOG entry — the sweep task
      forbids one.

## Landed in PR #26 (merged as `0ed7d6c`, 2026-09-15)

- [x] **CI was building against the WRONG MemoryJS major.** `.github/workflows/ci.yml` pinned the
      sibling checkout to `af11456` (v3.4.0) while every local run resolved `file:../memoryjs` to the
      4.2.0 clone. That pin is the only place a MemoryJS version is written down in this repo, so a
      green CI proved nothing about 4.x. Now pinned to `2e10299` (v4.2.0); CI has since moved to
      `7f87b53` (v5.2.0, PR #39). _Found mid-flight, by the
      first CI run on the branch — not plannable in advance._
- [x] **The format gate held generated files to a hand-written style.** `.prettierignore` excluded the
      four generated JSON/YAML artifacts but not the three generated markdown reports that
      `bun run docs:deps` owns byte for byte, so every regeneration broke CI until someone ran
      `bun run format` — and the next regeneration broke it again. The three reports are now ignored
      for the same reason their JSON siblings already were. Hand-written docs stay in the gate.
      _Found mid-flight: it is what failed the first push._
- [x] **Both doc gates driven to exit 0** (were: 9 architecture findings, 46 code-docs MUST).
      code-docs now reports 72/72 exported symbols documented.
- [x] **Personal attribution and hand-maintained doc stamps removed.** Repos are products written for
      a general reader; a maintainer footer is not in the narrow exception set (LICENSE/copyright,
      package.json author, git authorship, org name in URLs).

## Deliberately left

- [ ] **105 non-gated code-docs `SHOULD` findings** (measured 2026-12-28; was 90). A separate writing
      pass, far larger than this verification warranted. Not a defect; the gate is at 0 MUST.
- [x] **No CI step runs either doc gate.** `ci.yml` ran typecheck, lint, test and build only, so
      architecture and code docs drifted unwatched between manual runs. This was the root cause of the
      9 findings PR #26 cleared. Fix: the job `docs` in `ci.yml` runs the claim check, the code-docs
      check and the report freshness check on each pull request and push to `main`. The pin of
      `@danielsimonjr/repo-tools` is the exact devDependency in `package.json`. The job is not a
      required check yet. The same gap exists in `librarian-mcp`.

## Five-axis pass — 2026-09-15 (MemoryJS 4.2.0 verification)

- **Speed:** not assessed. No hot path touched.
- **Stability:** improved — CI now builds against the MemoryJS version this repo actually consumes,
  so CI results mean something again. The format gate no longer fails on its own generated output.
- **Reliability:** verified rather than changed. This repo never calls `loadGraph()`; it consumes
  MemoryJS through types plus an adapter that owns the load, so 4.x's read-only borrowed view does
  not reach it. No call site needed changing.
- **Security:** unchanged and confirmed unchanged. The Python REPL surface (`compute/worker.py`,
  `compute/python-repl.ts`) gained documentation only — zero non-comment additions, zero deletions
  anywhere in `src/`.
- **Maintainability:** improved — both doc gates at 0, attribution and stale stamps gone.
- **LEFT:** the missing CI doc-gate step, above. Recorded then; closed by PR #44 (`b53cab8`,
  2026-12-04).
