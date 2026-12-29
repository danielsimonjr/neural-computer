# Audits

This directory holds point-in-time reviews of the Neural Computer runtime. Each audit is a snapshot; later work may have closed findings without rewriting the original punch list.

The 2026-08-29 findings were **remediated** in PR #11 (`01e8f90`) and PR #13 (`6e47890`, branch `cursor/codebase-audit-1bce`). See the "Remediation status" section at the top of [2026-08-29-findings.md](./2026-08-29-findings.md), and `[Unreleased]` in [CHANGELOG.md](../../CHANGELOG.md). The original IDs `NC-001` through `NC-092` are kept as historical record.

| Date       | File                                                                     | Scope                                                                                                             |
| ---------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 2026-08-29 | [2026-08-29-full-codebase-audit.md](./2026-08-29-full-codebase-audit.md) | Full-repo review: docs, structure, bugs, security, performance, tests, CI. Finding IDs `NC-001` through `NC-092`. |
| 2026-08-29 | [2026-08-29-findings.md](./2026-08-29-findings.md)                       | Punch list of the same findings, grouped by severity. Historical; remediated on this branch.                      |
