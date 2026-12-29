# Neural Computer

A catalog-constrained React UI runtime: staging buffer, one-at-a-time intent gate, stub or LLM intent handler, headless observer cache, and a Python REPL compute arm (RLM pattern). Inspired by Zhuge et al., _Neural Computers_ (arXiv:2604.04625). The LLM handler is transport-injected; unit tests never hit the network. The REPL is a subprocess the orchestrator can drive; it is not attached to `NCRuntime`.

**Status:** v1 + Path C shipped. Private unpublished package (`file:` and `link:` siblings). React 19 is a **peer dependency**. Use Bun (`bun install`) to match CI. See [`CHANGELOG.md`](./CHANGELOG.md) and [`examples/README.md`](./examples/README.md).

## Architecture

Shipped dependencies:

- **JSON-UI** (`@json-ui/core`, `@json-ui/react`, `@json-ui/headless`) — catalog-constrained renderer plus headless observer. Sibling at [`../JSON-UI`](../JSON-UI).
- **MemoryJS** (`@danielsimonjr/memoryjs`) — durable knowledge-graph state. Sibling at [`../memoryjs`](../memoryjs).

Not shipped: catalog migration from `nc-starter-0.1` / `0.2`; persistent staging across process restart.

## Named state surfaces

1. Durable state (memoryjs)
2. Current UI tree
3. Staging buffer
4. In-flight intent flag (`runtime.isIntentInFlight`)
5. Catalog version
6. LLM session state (transport-owned; not a field on `NCRuntime`)
7. Observer cache (`runtime.observer`)

## Project layout (v1)

```
neural-computer/
├── src/
│   ├── index.ts              # public barrel (React + core)
│   ├── core.ts               # neural-computer/core — no React
│   ├── react.ts              # neural-computer/react — "use client"
│   ├── types/                # NCRuntime, NCIntentHandler, NCCatalogVersion, NCObserver
│   ├── catalog/              # ncStarterCatalog (nc-starter-0.3), field-id, limits
│   ├── runtime/              # createNCRuntime (sync; backpressure + observer)
│   ├── orchestrator/         # stub + createLlmIntentHandler + Ollama (default) and Anthropic transports
│   ├── renderer/             # NCRenderer, inputs, error-boundary, field-id-stability
│   ├── app/                  # NCApp React mounting component
│   ├── memory/               # defaultNCProjection for memoryjs adapter
│   ├── observer/             # createNCObserver + ncHeadlessRegistry (Path C)
│   ├── compute/              # createPythonRepl (Python subprocess, RLM pattern)
│   └── integration/          # Path C end-to-end tests
├── docs/                     # Design specs, archived plans, architecture, audits
├── examples/
├── models.yaml               # model names and hosts; read at run time
├── CHANGELOG.md
├── SECURITY.md
├── vitest.config.ts          # jsdom env + react dedup alias
├── tsup.config.ts            # ESM + CJS + dts; exports map for ., /core, /react
├── package.json
└── tsconfig.json             # skipLibCheck is false
```

Shipped: `src/compute/` — Python subprocess dispatch via the RLM pattern (`createPythonRepl`). Not attached to `NCRuntime`. See [`docs/specs/2026-08-29-compute-rlm-repl-design.md`](./docs/specs/2026-08-29-compute-rlm-repl-design.md).

## Design specs and plans

- [`docs/specs/2026-04-11-ephemeral-ui-state-design.md`](./docs/specs/2026-04-11-ephemeral-ui-state-design.md) — the staging buffer pattern for in-progress user input. The spec originally named five surfaces; the runtime now also names the in-flight flag and the observer cache. Read this first.
- [`docs/specs/2026-04-16-headless-dual-backend-design.md`](./docs/specs/2026-04-16-headless-dual-backend-design.md) — LLM observer (Path C).
- [`docs/specs/2026-08-29-compute-rlm-repl-design.md`](./docs/specs/2026-08-29-compute-rlm-repl-design.md) — Python REPL compute arm. Independent of `NCRuntime`; exported from `neural-computer/core`.
- [`docs/specs/2026-08-29-llm-intent-handler-design.md`](./docs/specs/2026-08-29-llm-intent-handler-design.md) — tool-loop intent handler; Anthropic is one transport.
- [`docs/specs/2026-08-29-sibling-api-surface.md`](./docs/specs/2026-08-29-sibling-api-surface.md) — JSON-UI / memoryjs seams (`AnyCatalog`, `store.write`, registry context, memoryjs `onWrite`).
- [`docs/archive/2026-04-15-neural-computer-v2-plan.md`](./docs/archive/2026-04-15-neural-computer-v2-plan.md) — the v1 implementation plan, 13 tasks, shipped 2026-04-15. Every completed plan is archived under [`docs/archive/`](./docs/archive/); [`docs/README.md`](./docs/README.md) is the index.

## Documentation

The canonical architecture set lives in [`docs/architecture/`](./docs/architecture/).

- [`OVERVIEW.md`](./docs/architecture/OVERVIEW.md) — what NC is, the layout, and the numbers
- [`ARCHITECTURE.md`](./docs/architecture/ARCHITECTURE.md) — principles, layers, and the key decisions
- [`COMPONENTS.md`](./docs/architecture/COMPONENTS.md) — every module, with real signatures
- [`DATAFLOW.md`](./docs/architecture/DATAFLOW.md) — one intent from keystroke to render
- [`API.md`](./docs/architecture/API.md) — the public surface of the three entry points
- [`FILE_INVENTORY.md`](./docs/architecture/FILE_INVENTORY.md) — every file, its disposition, per-area counts
- [`TEST_COVERAGE.md`](./docs/architecture/TEST_COVERAGE.md) — what is tested and what is not (generated)
- [`DEPENDENCY_GRAPH.md`](./docs/architecture/DEPENDENCY_GRAPH.md) — who imports whom (generated)
- [`unused-analysis.md`](./docs/architecture/unused-analysis.md) — files and exports with no importer (generated)
- [`duplicate-symbols.md`](./docs/architecture/duplicate-symbols.md) — names defined more than once
- [`INVARIANTS.md`](./docs/architecture/INVARIANTS.md) — the spec invariants and the compute rules

Regenerate the generated reports with `bun x repo-tools map` from the repository root. Run `bun install` first. It installs the version of `@danielsimonjr/repo-tools` that is pinned in `devDependencies` in `package.json`, and `bun x` uses that copy before any global copy. Without it, `bun x repo-tools` can fetch an unrelated package of the same name without the scope. Another version can change the wording of a report. Do not edit the generated reports by hand.

The CI job `docs` in `.github/workflows/ci.yml` runs three checks on each pull request and on each push to `main`. Run the same commands before you push:

```bash
bun x repo-tools check . --docs=docs/architecture   # the counts in the documents match the code
bun x repo-tools docs check .                       # each exported function, class, type and constant has a doc comment
bun x repo-tools map                                # then `git status` must show no change
```

The file `.code-docs.json` sets `"constants": true`, so `repo-tools docs check` counts each exported constant, as well as each exported function, class, interface and type. The second line of its output states the scope. A new exported constant needs a doc comment that states what the constant is for. A limit states its unit and what happens at the limit. `--no-constants` turns the option off for one run.

The job reads the version from `package.json`, so the pin has one place. To raise the pin, change the exact version in `package.json`, run `bun install`, run `bun x repo-tools map`, and commit the changed reports. Dependabot does not update this directory (see `.github/dependabot.yml`), so a bump is a manual task.

## Development

```bash
bun install
bun run typecheck
bun run test
```

Local development requires sibling checkouts at `../JSON-UI` and `../memoryjs` (`file:` dependencies for JSON-UI and a `link:` dependency for memoryjs in `package.json`). Build both siblings before you run `bun install`. The `link:` dependency is a symbolic link to `../memoryjs`, so `node_modules` holds no copy of that repository; on Windows, a symbolic link needs Developer Mode or an elevated shell. Node 20+. Python 3.10+ (`python3`) for `createPythonRepl`. React 19 is a **peer dependency**. This package's npm `overrides` do not protect a host application: consumers must dedupe `react` and `react-dom` so NC and `@json-ui/react` share one dispatcher (NC-086). Import `neural-computer/react` from Client Components; import `neural-computer/core` from Node.

`tsconfig.json` sets `"skipLibCheck": false`. Zod is pinned in `package.json` to match JSON-UI.

Starter catalog: Container is minimal flex (`direction` column or row), not a layout system. TextField supports `multiline` (textarea). Select is a native `<select>` of string options.

## Configure the models file

The file `models.yaml` at the package root names each model and each model host. The source code holds no model name and no host. The LLM intent handler reads the file, so configure it before the first intent.

1. Open `models.yaml`. The shipped values are examples of one installation.
2. In the role `intent-ollama`, set `model` to a model that your Ollama host holds. Run `ollama list` to see them. Set `num_ctx` to the context length that you want.
3. In the host `local`, set `url` to the address of your Ollama host.
4. If you use the Anthropic transport, set `model` in the role `intent-anthropic`. The API key stays in `ANTHROPIC_API_KEY`, never in the file.

A model that the host does not hold is an error at the first request.

To keep your edit when the package updates, copy the file out of the package folder. Set `NC_MODELS_FILE` to the path of the copy. The package reads the file at each request, so an edit takes effect without a restart. A missing, unreadable or invalid file is an error that names the path.

Each value has this precedence: the option of the call, then the environment variable, then the file. The variables are `NC_OLLAMA_URL`, `NC_OLLAMA_MODEL` and `NC_OLLAMA_NUM_CTX`. A blank variable counts as absent.

## Quickstart

```tsx
import {
  ManagerContext,
  createObservableDataModelFromGraph,
} from "@danielsimonjr/memoryjs";
import { createRoot } from "react-dom/client";
import React from "react";
import {
  NCApp,
  createNCRuntime,
  createStubIntentHandler,
  defaultNCProjection,
  ncStarterCatalog,
  NC_CATALOG_VERSION,
} from "neural-computer";
import type { UITree } from "@json-ui/core";

const ctx = new ManagerContext("./nc.jsonl");
const durableStore = await createObservableDataModelFromGraph(ctx.storage, {
  projection: defaultNCProjection,
});
const runtime = createNCRuntime({
  durableStore,
  catalog: ncStarterCatalog,
  catalogVersion: NC_CATALOG_VERSION,
});

const initialTree: UITree = {
  root: "r",
  elements: {
    r: { key: "r", type: "Text", props: { content: "hello" } },
  },
};

function buildIntentHandler(setTree: (tree: UITree) => void) {
  return createStubIntentHandler({
    catalog: ncStarterCatalog,
    nextTree: (event) => ({
      root: "r",
      elements: {
        r: {
          key: "r",
          type: "Text",
          props: { content: `got ${event.action_name}` },
        },
      },
    }),
    onTreeCommit: setTree,
  });
}

function App() {
  return (
    <NCApp
      runtime={runtime}
      catalog={ncStarterCatalog}
      catalogVersion={NC_CATALOG_VERSION}
      initialTree={initialTree}
      buildIntentHandler={buildIntentHandler}
    />
  );
}

createRoot(document.getElementById("app")!).render(<App />);
```

## Roadmap

v1 shipped 2026-04-15. Path C shipped 2026-04-16. Compute (`createPythonRepl`) and the LLM intent handler shipped 2026-08-29. Deferred items (each is its own follow-up spec):

- Catalog versioning + migration flow
- Persistent staging buffer (currently an explicit non-goal)
- Rich memoryjs transaction/graph DSL (v1 uses a host `onDurableWrite` callback)

## Prior art

- Zhuge et al., _Neural Computers_. arXiv:2604.04625. Meta AI / KAUST, April 2026. The update-and-render loop framing.
- Vercel Labs, `json-render`. The constrained-catalog approach JSON-UI builds on.
- Google, `a2ui`. The flat-tree-with-stable-IDs representation.
- Zhang, Kraska, Khattab (MIT CSAIL), _Recursive Language Models_. The Python REPL dispatch pattern used for the runtime's computation arm.

## License

Apache-2.0. See [LICENSE](./LICENSE).
