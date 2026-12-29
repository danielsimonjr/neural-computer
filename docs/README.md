# Documentation index

Active documents. Completed plans live in [`archive/`](./archive/).

## Design specs

- [`specs/2026-04-11-ephemeral-ui-state-design.md`](./specs/2026-04-11-ephemeral-ui-state-design.md) — staging buffer, named state surfaces, staging rules (shipped in v1).
- [`specs/2026-04-16-headless-dual-backend-design.md`](./specs/2026-04-16-headless-dual-backend-design.md) — headless LLM observer, Path C (shipped).
- [`specs/2026-08-29-compute-rlm-repl-design.md`](./specs/2026-08-29-compute-rlm-repl-design.md) — Python REPL compute layer (shipped).
- [`specs/2026-08-29-llm-intent-handler-design.md`](./specs/2026-08-29-llm-intent-handler-design.md) — tool-loop LLM intent handler (shipped).
- [`specs/2026-08-29-sibling-api-surface.md`](./specs/2026-08-29-sibling-api-surface.md) — JSON-UI and memoryjs API seams (landed).

New design work starts here: one `specs/YYYY-MM-DD-<slug>.md` file plus one matching plan in `docs/plans/` before implementation.

## Architecture

[`architecture/`](./architecture/) holds the canonical set: `OVERVIEW.md`, `ARCHITECTURE.md`, `COMPONENTS.md`, `DATAFLOW.md`, `API.md`, `FILE_INVENTORY.md`, `TEST_COVERAGE.md`, `DEPENDENCY_GRAPH.md`, `INVARIANTS.md`, and the generated reports. Regenerate the reports with `bun x repo-tools map` after `bun install`; the CI job `docs` checks them.

## Audits and patches

- [`audits/`](./audits/) — the 2026-08-29 full-repo audit and its punch list (`NC-001` to `NC-092`), remediated in PR #11 and PR #13. Each audit is a snapshot; later fixes do not rewrite it.
- [`patches/`](./patches/) — the historical sibling-repository patches from the sibling API work.

## Archive

[`archive/`](./archive/) holds every completed or superseded implementation plan. Each file starts with an archive note that names the date and the evidence. Start new plans in `docs/plans/`; move a plan to `docs/archive/` when it ships.
