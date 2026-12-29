# Scripts

Repository tools outside `src/`. This is the `tools` area of the file inventory.

- `check-node-modules-clean.mjs` — fails when a package folder below `node_modules` holds a `.git` entry. Guards the `link:../memoryjs` dependency, which must not become a `file:` copy. Run it with `bun run check:node-modules`; `bun run test` and the CI job run it after every install.
- `check-node-modules-clean.test.mjs` — tests for the guard.
