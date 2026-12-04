import { afterAll, describe, expect, it } from "vitest";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MODELS_FILE_ENV,
  ModelsFileError,
  loadRole,
  modelsPath,
  parseModelsFile,
  readModelsFile,
  resolveRole,
  shippedModelsPath,
} from "./models-file";
import { modelsSandbox, testModelsText } from "../test-fixtures/models-sandbox";

const GOOD = `
schema: 1
hosts:
  local: { provider: ollama, url: "http://ollama.example:11434" }
  cloud: { provider: anthropic }
roles:
  chat:   { model: "fake-chat:27b", num_ctx: 131072, host: local }
  vision: { model: "fake-vision:latest", num_ctx: 8192, host: local }
  review: { model: "fake-review-model", host: cloud }
`;

const PATH = "X:/models.yaml";
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const box = modelsSandbox();
afterAll(() => box.remove());

/** The reason of the error that `text` gives, or fail when it gives none. */
function reasonOf(text: string): string {
  try {
    parseModelsFile(text, PATH);
  } catch (err) {
    expect(err).toBeInstanceOf(ModelsFileError);
    const e = err as ModelsFileError;
    expect(e.path).toBe(PATH);
    expect(e.message).toContain(PATH);
    return e.reason;
  }
  throw new Error("the text was accepted");
}

describe("parseModelsFile", () => {
  it("gives the hosts and the roles of a valid file", () => {
    const f = parseModelsFile(GOOD, PATH);
    expect(f.schema).toBe(1);
    expect(f.hosts["local"]).toEqual({
      provider: "ollama",
      url: "http://ollama.example:11434",
    });
    expect(f.hosts["cloud"]).toEqual({ provider: "anthropic" });
    expect(f.roles["chat"]).toEqual({
      model: "fake-chat:27b",
      num_ctx: 131072,
      host: "local",
    });
    expect(f.roles["review"]).toEqual({
      model: "fake-review-model",
      host: "cloud",
    });
  });

  it("refuses text that is not YAML", () => {
    expect(reasonOf("roles: [unclosed")).toMatch(/YAML/);
  });

  it("refuses a top level that is not a mapping", () => {
    expect(reasonOf("- a\n- b\n")).toMatch(/top level/);
    expect(reasonOf("")).toMatch(/top level/);
  });

  it("refuses an unknown schema version", () => {
    expect(reasonOf(GOOD.replace("schema: 1", "schema: 2"))).toMatch(/schema/);
    expect(reasonOf(GOOD.replace("schema: 1\n", ""))).toMatch(/schema/);
  });

  it("refuses an unknown key at each level", () => {
    expect(reasonOf(GOOD + "extra: 1\n")).toMatch(/unknown key "extra"/);
    expect(
      reasonOf(GOOD.replace("host: cloud }", "host: cloud, temp: 1 }")),
    ).toMatch(/unknown key "temp"/);
    expect(
      reasonOf(
        GOOD.replace("provider: anthropic }", "provider: anthropic, key: x }"),
      ),
    ).toMatch(/unknown key "key"/);
  });

  it("needs a model and a host in each role", () => {
    expect(reasonOf(GOOD.replace('model: "fake-review-model", ', ""))).toMatch(
      /role "review".*model/,
    );
    expect(reasonOf(GOOD.replace(", host: cloud", ""))).toMatch(
      /role "review".*host/,
    );
    expect(reasonOf(GOOD.replace('"fake-review-model"', '"  "'))).toMatch(
      /role "review".*model/,
    );
  });

  it("needs a host that the file holds", () => {
    expect(reasonOf(GOOD.replace("host: cloud", "host: mars"))).toMatch(
      /host "mars"/,
    );
  });

  it("does not take a property of every object for a host", () => {
    for (const name of ["constructor", "valueof", "hasownproperty"]) {
      expect(reasonOf(GOOD.replace("host: cloud", `host: ${name}`))).toMatch(
        new RegExp(`host "${name}" is not in hosts`),
      );
    }
    expect(reasonOf(GOOD.replace("host: cloud", "host: toString"))).toMatch(
      /host "toString" is not in hosts/,
    );
  });

  it("treats a host and a role named constructor as ordinary entries", () => {
    const text = GOOD.replace("  cloud: {", "  constructor: {")
      .replace("host: cloud", "host: constructor")
      .replace("  review:", "  constructor:");
    const f = parseModelsFile(text, PATH);
    expect(resolveRole(f, "constructor")).toEqual({
      role: "constructor",
      model: "fake-review-model",
      host: { name: "constructor", provider: "anthropic" },
    });
  });

  it("needs a context length in the role of an Ollama host", () => {
    expect(reasonOf(GOOD.replace("num_ctx: 8192, ", ""))).toMatch(
      /role "vision".*num_ctx/,
    );
  });

  it("accepts a context length from 1 to 2147483647 only", () => {
    for (const bad of ["0", "-1", "1.5", "2147483648", '"8192"', "true"]) {
      expect(
        reasonOf(GOOD.replace("num_ctx: 8192", `num_ctx: ${bad}`)),
        bad,
      ).toMatch(/num_ctx/);
    }
  });

  it("needs an http or https URL in an Ollama host", () => {
    expect(
      reasonOf(GOOD.replace(', url: "http://ollama.example:11434"', "")),
    ).toMatch(/host "local".*url/);
    expect(
      reasonOf(
        GOOD.replace("http://ollama.example:11434", "ftp://ollama.example"),
      ),
    ).toMatch(/host "local".*url/);
    expect(
      reasonOf(
        GOOD.replace("http://ollama.example:11434", "ollama.example:11434"),
      ),
    ).toMatch(/host "local".*url/);
  });

  it("refuses an unknown provider", () => {
    expect(
      reasonOf(GOOD.replace("provider: anthropic", "provider: acme")),
    ).toMatch(/provider/);
  });

  it("refuses a role name or a host name with a wrong form", () => {
    expect(reasonOf(GOOD.replace("  chat:", "  Chat Model:"))).toMatch(/name/);
    expect(
      reasonOf(
        GOOD.replace("  local:", "  LOCAL 1:").replace(
          /host: local/g,
          "host: LOCAL 1",
        ),
      ),
    ).toMatch(/name/);
  });

  it("refuses an anchor, an alias, a tag and a second document", () => {
    expect(reasonOf(GOOD.replace("chat:   {", "chat: &c {"))).toMatch(/anchor/);
    expect(
      reasonOf(
        GOOD.replace("chat:   {", "chat: &c {").replace(
          /vision: \{[^}]*\}/,
          "vision: *c",
        ),
      ),
    ).toMatch(/anchor|alias/);
    expect(
      reasonOf(GOOD.replace('"fake-chat:27b"', '!!str "fake-chat:27b"')),
    ).toMatch(/tag/);
    expect(reasonOf(GOOD + "---\nschema: 1\n")).toMatch(/one document/);
  });

  it("refuses a duplicate key", () => {
    expect(reasonOf(GOOD + "schema: 1\n")).toMatch(/YAML/);
    expect(
      reasonOf(
        GOOD.replace("  cloud:", "  local: { provider: anthropic }\n  cloud:"),
      ),
    ).toMatch(/YAML/);
  });
});

describe("resolveRole", () => {
  const file = () => parseModelsFile(GOOD, PATH);

  it("gives the model, the context length and the host of a role", () => {
    expect(resolveRole(file(), "vision")).toEqual({
      role: "vision",
      model: "fake-vision:latest",
      num_ctx: 8192,
      host: {
        name: "local",
        provider: "ollama",
        url: "http://ollama.example:11434",
      },
    });
    expect(resolveRole(file(), "review")).toEqual({
      role: "review",
      model: "fake-review-model",
      host: { name: "cloud", provider: "anthropic" },
    });
  });

  it("lets the variable of the tool replace the model and the context length", () => {
    const r = resolveRole(file(), "vision", {
      model: " other:1 ",
      num_ctx: "4096",
    });
    expect(r.model).toBe("other:1");
    expect(r.num_ctx).toBe(4096);
    expect(
      resolveRole(file(), "vision", { model: "  ", num_ctx: "" }).model,
    ).toBe("fake-vision:latest");
    expect(() => resolveRole(file(), "vision", { num_ctx: "many" })).toThrow(
      /num_ctx/,
    );
  });

  it("fails on a role that the file lacks, and names the roles it holds", () => {
    expect.assertions(4);
    try {
      resolveRole(file(), "sort");
    } catch (err) {
      expect(err).toBeInstanceOf(ModelsFileError);
      const e = err as ModelsFileError;
      expect(e.path).toBe(PATH);
      expect(e.reason).toMatch(/role "sort"/);
      expect(e.reason).toMatch(/chat, review, vision/);
    }
  });

  it("does not find a role that is a property of every object", () => {
    for (const name of [
      "toString",
      "constructor",
      "__proto__",
      "hasOwnProperty",
    ]) {
      let reason = "";
      try {
        resolveRole(file(), name);
      } catch (err) {
        reason = (err as ModelsFileError).reason;
      }
      expect(reason, name).toContain(`role "${name}" is not in the file`);
      expect(reason, name).toMatch(/chat, review, vision/);
    }
  });
});

describe("modelsPath and shippedModelsPath", () => {
  it("names the file of the variable, trimmed", () => {
    expect(modelsPath({ [MODELS_FILE_ENV]: " X:/m.yaml " })).toBe("X:/m.yaml");
  });

  it("names the shipped file when the variable is absent or blank", () => {
    expect(modelsPath({})).toBe(shippedModelsPath());
    expect(modelsPath({ [MODELS_FILE_ENV]: "  " })).toBe(shippedModelsPath());
    expect(modelsPath({ [MODELS_FILE_ENV]: "" })).toBe(shippedModelsPath());
  });

  it("holds the name NC_MODELS_FILE", () => {
    expect(MODELS_FILE_ENV).toBe("NC_MODELS_FILE");
  });

  it("puts the shipped file at the repository root", () => {
    expect(resolve(shippedModelsPath())).toBe(join(REPO_ROOT, "models.yaml"));
  });
});

describe("the shipped models.yaml", () => {
  // The suite reads the test file everywhere else. This case reads the file
  // that ships, so a typo in it fails here and not in a host.
  it("is valid, and holds one Ollama role and one Anthropic role", () => {
    const file = readModelsFile(shippedModelsPath());
    const ollama = resolveRole(file, "intent-ollama");
    const anthropic = resolveRole(file, "intent-anthropic");
    expect(ollama.host.provider).toBe("ollama");
    expect(ollama.host.url).toMatch(/^https?:\/\//);
    expect(ollama.num_ctx).toBeGreaterThan(0);
    expect(ollama.model.length).toBeGreaterThan(0);
    expect(anthropic.host.provider).toBe("anthropic");
    expect(anthropic.model.length).toBeGreaterThan(0);
  });
});

describe("readModelsFile", () => {
  it("reads a file", () => {
    const path = box.write(GOOD, "read.yaml");
    expect(readModelsFile(path).roles["chat"]?.model).toBe("fake-chat:27b");
  });

  it("gives an error with the path for a file that is missing", () => {
    const missing = join(box.dir, "none.yaml");
    expect.assertions(3);
    try {
      readModelsFile(missing);
    } catch (err) {
      expect(err).toBeInstanceOf(ModelsFileError);
      expect((err as ModelsFileError).path).toBe(missing);
      expect((err as ModelsFileError).reason).toMatch(/read/);
    }
  });
});

describe("loadRole", () => {
  it("reads the file at each call", () => {
    const path = box.write(
      testModelsText({ ollamaModel: "first:1b" }),
      "again.yaml",
    );
    const env = { [MODELS_FILE_ENV]: path };
    expect(loadRole("intent-ollama", "ollama", {}, env).model).toBe("first:1b");
    box.write(testModelsText({ ollamaModel: "second:1b" }), "again.yaml");
    expect(loadRole("intent-ollama", "ollama", {}, env).model).toBe(
      "second:1b",
    );
  });

  it("lets the override replace the model of the file", () => {
    const path = box.write(testModelsText(), "override.yaml");
    const env = { [MODELS_FILE_ENV]: path };
    expect(
      loadRole("intent-ollama", "ollama", { model: "own:2b" }, env).model,
    ).toBe("own:2b");
    expect(
      loadRole("intent-ollama", "ollama", { model: "   " }, env).model,
    ).toBe("sandbox-local:1b");
  });

  it("fails with the path when the file is missing", () => {
    const path = join(box.dir, "absent.yaml");
    expect(() =>
      loadRole("intent-ollama", "ollama", {}, { [MODELS_FILE_ENV]: path }),
    ).toThrow(new RegExp(path.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")));
  });

  it("fails with the path and the held roles when the role is missing", () => {
    const path = box.write(testModelsText(), "norole.yaml");
    expect.assertions(3);
    try {
      loadRole("intent-sort", "ollama", {}, { [MODELS_FILE_ENV]: path });
    } catch (err) {
      expect((err as ModelsFileError).path).toBe(path);
      expect((err as ModelsFileError).reason).toMatch(/role "intent-sort"/);
      expect((err as ModelsFileError).reason).toMatch(
        /intent-anthropic, intent-ollama/,
      );
    }
  });

  it("fails with the path when the host of the role has another provider", () => {
    const path = box.write(testModelsText(), "provider.yaml");
    expect.assertions(3);
    try {
      loadRole("intent-ollama", "anthropic", {}, { [MODELS_FILE_ENV]: path });
    } catch (err) {
      expect((err as ModelsFileError).path).toBe(path);
      expect((err as ModelsFileError).reason).toMatch(/role "intent-ollama"/);
      expect((err as ModelsFileError).reason).toMatch(/ollama.*anthropic/);
    }
  });
});
