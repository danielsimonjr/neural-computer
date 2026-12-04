import { describe, it, expect, vi, afterAll, afterEach } from "vitest";
import { createOllamaTransport } from "./ollama-transport";
import { createLlmIntentHandler } from "./llm-handler";
import { createObservableDataModel } from "@json-ui/core";
import { ncStarterCatalog, NC_CATALOG_VERSION } from "../catalog";
import { createNCRuntime } from "../runtime";
import { modelsSandbox, testModelsText } from "../test-fixtures/models-sandbox";

// src/test-setup.ts points NC_MODELS_FILE at src/test-fixtures/nc-test-models.yaml.
// Its Ollama host is the closed port 1 and its model is fixture-local:1b.
// Every fetch in this file is a fake, so no test reaches a model host.
const FIXTURE_URL = "http://127.0.0.1:1";
const FIXTURE_MODEL = "fixture-local:1b";
const FIXTURE_NUM_CTX = 2048;

const box = modelsSandbox();
afterAll(() => box.remove());

function reply(message: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ message }),
    text: async () => "",
  } as unknown as Response;
}

const request = {
  system: "sys",
  messages: [
    { role: "user" as const, content: [{ type: "text" as const, text: "{}" }] },
    {
      role: "assistant" as const,
      content: [
        {
          type: "tool_use" as const,
          id: "t0",
          name: "python_exec",
          input: { code: "1" },
        },
      ],
    },
    {
      role: "user" as const,
      content: [
        { type: "tool_result" as const, tool_use_id: "t0", content: "1" },
      ],
    },
  ],
  tools: [
    {
      name: "commit_ui_tree",
      description: "commit",
      input_schema: { type: "object", properties: {} },
    },
  ],
};

function okFetch() {
  return vi.fn(async () => reply({ role: "assistant", content: "hi" }));
}

function sent(fetchFn: ReturnType<typeof okFetch>, call = 0) {
  const [url, init] = fetchFn.mock.calls[call] as unknown as [
    string,
    RequestInit,
  ];
  return { url, body: JSON.parse(String(init.body)) };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("createOllamaTransport", () => {
  it("maps NC tools and messages onto the Ollama chat API", async () => {
    const fetchFn = vi.fn(async () =>
      reply({
        role: "assistant",
        content: "",
        tool_calls: [
          {
            function: {
              name: "commit_ui_tree",
              arguments: { tree: { root: "r", elements: {} } },
            },
          },
        ],
      }),
    );
    const transport = createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    });
    const result = await transport.complete(request);

    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${FIXTURE_URL}/api/chat`);
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe(FIXTURE_MODEL);
    expect(body.stream).toBe(false);
    expect(body.messages[0]).toEqual({ role: "system", content: "sys" });
    expect(body.messages[2].tool_calls[0].function.name).toBe("python_exec");
    expect(body.messages[3]).toMatchObject({
      role: "tool",
      content: "1",
      tool_name: "python_exec",
    });
    expect(body.tools[0]).toMatchObject({
      type: "function",
      function: { name: "commit_ui_tree" },
    });
    expect(result.content[0]).toMatchObject({
      type: "tool_use",
      name: "commit_ui_tree",
      input: { tree: { root: "r", elements: {} } },
    });
  });

  it("takes the host, the model and the context length from the models file", async () => {
    const path = box.write(
      testModelsText({
        ollamaUrl: "http://127.0.0.1:2/",
        ollamaModel: "sandbox-file:7b",
        numCtx: 3000,
      }),
      "from-file.yaml",
    );
    vi.stubEnv("NC_MODELS_FILE", path);
    const fetchFn = okFetch();
    await createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    }).complete(request);
    const { url, body } = sent(fetchFn);
    expect(url).toBe("http://127.0.0.1:2/api/chat");
    expect(body.model).toBe("sandbox-file:7b");
    expect(body.options.num_ctx).toBe(3000);
  });

  it("lets the environment replace the host, the model and the context length", async () => {
    vi.stubEnv("NC_OLLAMA_URL", "http://127.0.0.1:3/");
    vi.stubEnv("NC_OLLAMA_MODEL", "m:1");
    vi.stubEnv("NC_OLLAMA_NUM_CTX", "8192");
    const fetchFn = okFetch();
    const result = await createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    }).complete(request);
    const { url, body } = sent(fetchFn);
    expect(url).toBe("http://127.0.0.1:3/api/chat");
    expect(body.model).toBe("m:1");
    expect(body.options.num_ctx).toBe(8192);
    expect(result.content).toEqual([{ type: "text", text: "hi" }]);
  });

  it("lets an option replace the environment", async () => {
    vi.stubEnv("NC_OLLAMA_URL", "http://127.0.0.1:3");
    vi.stubEnv("NC_OLLAMA_MODEL", "m:1");
    vi.stubEnv("NC_OLLAMA_NUM_CTX", "8192");
    const fetchFn = okFetch();
    await createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
      baseUrl: "http://127.0.0.1:4",
      model: "opt:2",
      numCtx: 4096,
    }).complete(request);
    const { url, body } = sent(fetchFn);
    expect(url).toBe("http://127.0.0.1:4/api/chat");
    expect(body.model).toBe("opt:2");
    expect(body.options.num_ctx).toBe(4096);
  });

  it("treats a blank variable and a blank option as absent", async () => {
    vi.stubEnv("NC_OLLAMA_URL", "   ");
    vi.stubEnv("NC_OLLAMA_MODEL", "");
    vi.stubEnv("NC_OLLAMA_NUM_CTX", " ");
    const fetchFn = okFetch();
    await createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
      baseUrl: "  ",
      model: "",
    }).complete(request);
    const { url, body } = sent(fetchFn);
    expect(url).toBe(`${FIXTURE_URL}/api/chat`);
    expect(body.model).toBe(FIXTURE_MODEL);
    expect(body.options.num_ctx).toBe(FIXTURE_NUM_CTX);
  });

  it("refuses a context length that is not a whole number from 1", async () => {
    const fetchFn = okFetch();
    vi.stubEnv("NC_OLLAMA_NUM_CTX", "many");
    await expect(
      createOllamaTransport({
        fetch: fetchFn as unknown as typeof fetch,
      }).complete(request),
    ).rejects.toThrow(/num_ctx/);
    vi.stubEnv("NC_OLLAMA_NUM_CTX", "");
    await expect(
      createOllamaTransport({
        fetch: fetchFn as unknown as typeof fetch,
        numCtx: 0,
      }).complete(request),
    ).rejects.toThrow(/num_ctx/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("reads the models file again at each request", async () => {
    const path = box.write(
      testModelsText({ ollamaModel: "sandbox-one:1b" }),
      "reread.yaml",
    );
    vi.stubEnv("NC_MODELS_FILE", path);
    const fetchFn = okFetch();
    const transport = createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    });
    await transport.complete(request);
    box.write(
      testModelsText({
        ollamaModel: "sandbox-two:1b",
        ollamaUrl: "http://127.0.0.1:5",
      }),
      "reread.yaml",
    );
    await transport.complete(request);
    expect(sent(fetchFn, 0).body.model).toBe("sandbox-one:1b");
    expect(sent(fetchFn, 1).body.model).toBe("sandbox-two:1b");
    expect(sent(fetchFn, 1).url).toBe("http://127.0.0.1:5/api/chat");
  });

  it("fails with the path of the file when the file is missing, and sends nothing", async () => {
    const path = `${box.dir}/absent.yaml`;
    vi.stubEnv("NC_MODELS_FILE", path);
    const fetchFn = okFetch();
    const transport = createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    });
    await expect(transport.complete(request)).rejects.toThrow(/absent\.yaml/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("fails with the path and the held roles when the file lacks the role", async () => {
    const path = box.write(
      "schema: 1\nhosts:\n  h: { provider: anthropic }\nroles:\n  other: { model: m, host: h }\n",
      "norole.yaml",
    );
    vi.stubEnv("NC_MODELS_FILE", path);
    const fetchFn = okFetch();
    await expect(
      createOllamaTransport({
        fetch: fetchFn as unknown as typeof fetch,
      }).complete(request),
    ).rejects.toThrow(/norole\.yaml.*"intent-ollama".*other/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("refuses a role whose host is not an Ollama host", async () => {
    const path = box.write(
      "schema: 1\nhosts:\n  h: { provider: anthropic }\nroles:\n  intent-ollama: { model: m, host: h }\n",
      "wrong-provider.yaml",
    );
    vi.stubEnv("NC_MODELS_FILE", path);
    const fetchFn = okFetch();
    await expect(
      createOllamaTransport({
        fetch: fetchFn as unknown as typeof fetch,
      }).complete(request),
    ).rejects.toThrow(/wrong-provider\.yaml.*anthropic.*ollama/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("throws on an HTTP error", async () => {
    const fetchFn = vi.fn(
      async () =>
        ({
          ok: false,
          status: 500,
          text: async () => "boom",
        }) as unknown as Response,
    );
    const transport = createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    });
    await expect(transport.complete(request)).rejects.toThrow(/500/);
  });
});

describe("createLlmIntentHandler default transport", () => {
  it("uses the local Ollama transport when no transport is given", async () => {
    const fetchFn = vi.fn(async () =>
      reply({
        role: "assistant",
        content: "",
        tool_calls: [
          {
            function: {
              name: "commit_ui_tree",
              arguments: {
                tree: {
                  root: "r",
                  elements: {
                    r: { key: "r", type: "Text", props: { content: "x" } },
                  },
                },
              },
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchFn);
    const runtime = createNCRuntime({
      durableStore: createObservableDataModel({ n: 1 }),
      catalog: ncStarterCatalog,
      catalogVersion: NC_CATALOG_VERSION,
    });
    const onTreeCommit = vi.fn();
    const handler = createLlmIntentHandler({
      runtime,
      catalog: ncStarterCatalog,
      onTreeCommit,
    });
    await handler({
      action_name: "submit_form",
      action_params: {},
      staging_snapshot: {},
      catalog_version: NC_CATALOG_VERSION,
      timestamp: 0,
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String((fetchFn.mock.calls[0] as unknown[])[0])).toBe(
      `${FIXTURE_URL}/api/chat`,
    );
    expect(onTreeCommit).toHaveBeenCalledTimes(1);
    runtime.destroy();
  });
});
