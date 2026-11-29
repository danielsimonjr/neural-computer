import { describe, it, expect, vi, afterEach } from "vitest";
import { createOllamaTransport } from "./ollama-transport";
import { createLlmIntentHandler } from "./llm-handler";
import { NC_DEFAULT_OLLAMA_MODEL, NC_DEFAULT_OLLAMA_URL } from "./limits";
import { createObservableDataModel } from "@json-ui/core";
import { ncStarterCatalog, NC_CATALOG_VERSION } from "../catalog";
import { createNCRuntime } from "../runtime";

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
    expect(url).toBe(`${NC_DEFAULT_OLLAMA_URL}/api/chat`);
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe(NC_DEFAULT_OLLAMA_MODEL);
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

  it("reads the host and model from the environment", async () => {
    vi.stubEnv("NC_OLLAMA_URL", "http://example:1234/");
    vi.stubEnv("NC_OLLAMA_MODEL", "m:1");
    const fetchFn = vi.fn(async () =>
      reply({ role: "assistant", content: "hi" }),
    );
    const transport = createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    });
    const result = await transport.complete(request);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("http://example:1234/api/chat");
    expect(JSON.parse(String(init.body)).model).toBe("m:1");
    expect(result.content).toEqual([{ type: "text", text: "hi" }]);
  });

  it("sends num_ctx only when numCtx or NC_OLLAMA_NUM_CTX is set", async () => {
    const fetchFn = vi.fn(async () =>
      reply({ role: "assistant", content: "hi" }),
    );
    await createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    }).complete(request);
    await createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
      numCtx: 4096,
    }).complete(request);
    vi.stubEnv("NC_OLLAMA_NUM_CTX", "8192");
    await createOllamaTransport({
      fetch: fetchFn as unknown as typeof fetch,
    }).complete(request);
    const opts = fetchFn.mock.calls.map(
      (c) =>
        JSON.parse(String((c as unknown as [string, RequestInit])[1].body))
          .options,
    );
    expect(opts[0].num_ctx).toBeUndefined();
    expect(opts[1].num_ctx).toBe(4096);
    expect(opts[2].num_ctx).toBe(8192);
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
      `${NC_DEFAULT_OLLAMA_URL}/api/chat`,
    );
    expect(onTreeCommit).toHaveBeenCalledTimes(1);
    runtime.destroy();
  });
});
