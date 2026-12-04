import { describe, it, expect, vi, afterAll, afterEach } from "vitest";
import { createAnthropicTransport } from "./anthropic-transport";
import { modelsSandbox, testModelsText } from "../test-fixtures/models-sandbox";

// src/test-setup.ts points NC_MODELS_FILE at src/test-fixtures/nc-test-models.yaml.
// Its Anthropic role names the fake model fixture-cloud-model. Every call here
// uses an injected `send`, so no test builds a client or reaches the API.
const FIXTURE_MODEL = "fixture-cloud-model";

type Send = NonNullable<Parameters<typeof createAnthropicTransport>[0]>["send"];

const box = modelsSandbox();
afterAll(() => box.remove());
afterEach(() => {
  vi.unstubAllEnvs();
});

const request = {
  system: "sys",
  messages: [
    { role: "user" as const, content: [{ type: "text" as const, text: "{}" }] },
  ],
  tools: [
    {
      name: "commit_ui_tree",
      description: "commit",
      input_schema: { type: "object", properties: {} },
    },
  ],
};

function fakeSend() {
  return vi.fn(async (_params: { model: string }) => ({ content: [] }));
}

function modelOf(send: ReturnType<typeof fakeSend>, call = 0): string {
  return (send.mock.calls[call]![0] as { model: string }).model;
}

describe("createAnthropicTransport", () => {
  it("maps NC tools and messages onto Anthropic params", async () => {
    const send = vi.fn(async (params: { model: string }) => {
      expect(params.model).toBe(FIXTURE_MODEL);
      return {
        content: [
          {
            type: "tool_use" as const,
            id: "t1",
            name: "commit_ui_tree",
            input: { tree: { root: "r", elements: {} } },
          },
        ],
      };
    });
    const transport = createAnthropicTransport({
      send: send as unknown as Send,
    });
    const result = await transport.complete({
      system: "sys",
      messages: [{ role: "user", content: [{ type: "text", text: "{}" }] }],
      tools: [
        {
          name: "commit_ui_tree",
          description: "commit",
          input_schema: { type: "object", properties: {} },
        },
      ],
    });
    expect(send).toHaveBeenCalledTimes(1);
    const params = send.mock.calls[0]![0] as unknown as {
      system: string;
      tools: Array<{ name: string }>;
    };
    expect(params.system).toBe("sys");
    expect(params.tools[0]?.name).toBe("commit_ui_tree");
    expect(result.content[0]).toMatchObject({
      type: "tool_use",
      name: "commit_ui_tree",
    });
  });

  it("takes the model from the models file", async () => {
    const path = box.write(
      testModelsText({ anthropicModel: "sandbox-file-model" }),
      "from-file.yaml",
    );
    vi.stubEnv("NC_MODELS_FILE", path);
    const send = fakeSend();
    await createAnthropicTransport({ send: send as unknown as Send }).complete(
      request,
    );
    expect(modelOf(send)).toBe("sandbox-file-model");
  });

  it("lets the model option replace the file, and treats a blank option as absent", async () => {
    const send = fakeSend();
    await createAnthropicTransport({
      send: send as unknown as Send,
      model: "own-model",
    }).complete(request);
    await createAnthropicTransport({
      send: send as unknown as Send,
      model: "  ",
    }).complete(request);
    expect(modelOf(send, 0)).toBe("own-model");
    expect(modelOf(send, 1)).toBe(FIXTURE_MODEL);
  });

  it("reads the models file again at each request", async () => {
    const path = box.write(
      testModelsText({ anthropicModel: "sandbox-one" }),
      "reread.yaml",
    );
    vi.stubEnv("NC_MODELS_FILE", path);
    const send = fakeSend();
    const transport = createAnthropicTransport({
      send: send as unknown as Send,
    });
    await transport.complete(request);
    box.write(testModelsText({ anthropicModel: "sandbox-two" }), "reread.yaml");
    await transport.complete(request);
    expect(modelOf(send, 0)).toBe("sandbox-one");
    expect(modelOf(send, 1)).toBe("sandbox-two");
  });

  it("fails with the path of the file when the file is missing, and sends nothing", async () => {
    vi.stubEnv("NC_MODELS_FILE", `${box.dir}/absent.yaml`);
    const send = fakeSend();
    await expect(
      createAnthropicTransport({ send: send as unknown as Send }).complete(
        request,
      ),
    ).rejects.toThrow(/absent\.yaml/);
    expect(send).not.toHaveBeenCalled();
  });

  it("fails with the path and the held roles when the file lacks the role", async () => {
    const path = box.write(
      "schema: 1\nhosts:\n  h: { provider: anthropic }\nroles:\n  other: { model: m, host: h }\n",
      "norole.yaml",
    );
    vi.stubEnv("NC_MODELS_FILE", path);
    const send = fakeSend();
    await expect(
      createAnthropicTransport({ send: send as unknown as Send }).complete(
        request,
      ),
    ).rejects.toThrow(/norole\.yaml.*"intent-anthropic".*other/);
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses a role whose host is not an Anthropic host", async () => {
    const path = box.write(
      'schema: 1\nhosts:\n  h: { provider: ollama, url: "http://127.0.0.1:1" }\nroles:\n  intent-anthropic: { model: m, num_ctx: 1024, host: h }\n',
      "wrong-provider.yaml",
    );
    vi.stubEnv("NC_MODELS_FILE", path);
    const send = fakeSend();
    await expect(
      createAnthropicTransport({ send: send as unknown as Send }).complete(
        request,
      ),
    ).rejects.toThrow(/wrong-provider\.yaml.*ollama.*anthropic/);
    expect(send).not.toHaveBeenCalled();
  });
});
