# Example (not a runnable app)

This package is `private` and unpublished. Sibling checkouts are required:

- `../JSON-UI`
- `../memoryjs`

Use Bun (`bun install`) to match CI. React 19 is a peer dependency.

```tsx
import {
  createNCRuntime,
  NCApp,
  ncStarterCatalog,
  NC_CATALOG_VERSION,
  createStubIntentHandler,
} from "neural-computer";
import { createObservableDataModel } from "@json-ui/core";
import type { UITree } from "@json-ui/core";

const runtime = createNCRuntime({
  durableStore: createObservableDataModel({}),
  catalog: ncStarterCatalog,
  catalogVersion: NC_CATALOG_VERSION,
});

const initialTree: UITree = {
  root: "r",
  elements: { r: { key: "r", type: "Text", props: { content: "hello" } } },
};

function buildIntentHandler(setTree: (tree: UITree) => void) {
  return createStubIntentHandler({
    catalog: ncStarterCatalog,
    nextTree: (event) => ({
      root: "r",
      elements: {
        r: { key: "r", type: "Text", props: { content: event.action_name } },
      },
    }),
    onTreeCommit: setTree,
  });
}

export function App() {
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
```

Orchestrator-only (no React): `import { createNCRuntime, createPythonRepl } from "neural-computer/core"`.

Python REPL (RLM pattern; requires `python3`):

```ts
import { createPythonRepl } from "neural-computer/core";

const repl = await createPythonRepl();
try {
  await repl.loadContext("a long prompt...");
  const { stdout } = await repl.exec("print(len(context))");
  console.log(stdout);
} finally {
  await repl.destroy();
}
```

LLM intent handler (inject a transport; this fake never uses the network). Without a `transport`, the handler uses `createOllamaTransport` (an Ollama server, no API key). The model and the host come from the models file (`models.yaml`; see the README, "Configure the models file"). `createAnthropicIntentHandler` is opt-in and uses `ANTHROPIC_API_KEY`. Memoryjs hosts pass `onWrite` into `createObservableDataModelFromGraph` so `durable_write` can await a transaction without React calling `store.set()`.

```ts
import {
  createLlmIntentHandler,
  ncStarterCatalog,
  type NCLlmTransport,
} from "neural-computer/core";
import type { UITree } from "@json-ui/core";

const tree: UITree = {
  root: "r",
  elements: { r: { key: "r", type: "Text", props: { content: "ok" } } },
};

const transport: NCLlmTransport = {
  async complete() {
    return {
      content: [
        {
          type: "tool_use",
          id: "1",
          name: "commit_ui_tree",
          input: { tree },
        },
      ],
    };
  },
};

function buildIntentHandler(setTree: (next: UITree) => void) {
  return createLlmIntentHandler({
    runtime,
    catalog: ncStarterCatalog,
    onTreeCommit: setTree,
    transport,
    // repl, onDurableWrite optional
  });
}
```

`useCommittedTree` is for hosts that already POST JSON-patch streams to an HTTP endpoint. This handler commits one complete tree, same as the stub.
