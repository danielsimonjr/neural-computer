/**
 * The guard: no source file holds a model name or a model host. The shipped
 * models.yaml is the only place that names them.
 *
 * The matcher finds shapes, so a model family that no list names is found too.
 * It also finds each model value and each host URL of the shipped models.yaml.
 *
 * Scope: the scan covers the source files below src, scripts and tools. It
 * leaves out test files (`*.test.*`, `test-setup.*`) and the folders that hold
 * fixtures (`test-fixtures`). Tests need fake names and closed ports, and this
 * file holds the shapes it looks for.
 */
import { afterAll, describe, expect, it } from "vitest";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { readModelsFile, shippedModelsPath } from "./orchestrator/models-file";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The shapes of a model name and of the default address of an Ollama server. */
const SHAPES: RegExp[] = [
  // An Ollama tag: name:tag where the tag holds a digit (llama3.2:3b, qwen3-embedding:8b).
  // A URL scheme or a host name before a port is not a tag. The name is lower case, as
  // every Ollama name is, so text such as `arXiv:2604.04625` is not a tag. A file and a
  // line number (`renderer.ts:27`) is not a tag either.
  /(?<![/\w.-])(?!https?:|localhost:|file:|node:|bun:|data:)(?![a-z0-9._-]*\.(?:tsx?|[mc]?js|py|md|json|ya?ml):)[a-z][a-z0-9._-]*:(?=[a-z0-9._-]*\d)[a-z0-9._-]+/g,
  // A hosted model name: o1, o3-mini, gpt-..., gemini-..., claude-...
  /\bo\d+(?:-[a-z]+)?\b/gi,
  /\b(?:gpt|gemini|claude)-[a-z0-9]/gi,
  // The default port of an Ollama server.
  /\b11434\b/g,
];

/** Every model name in `text`: a match of a shape, or an exact value of `values`. */
function modelNameHits(text: string, values: readonly string[] = []): string[] {
  const hits: string[] = [];
  for (const shape of SHAPES) {
    for (const m of text.matchAll(shape)) hits.push(m[0]);
  }
  for (const v of values) {
    if (v && text.includes(v)) hits.push(v);
  }
  return hits;
}

const SOURCE_FILE = /\.(?:ts|tsx|mjs|js|cjs|py)$/;
const TEST_FILE = /(?:\.test\.[^.]+$|^test-setup\.[^.]+$)/;
const SKIPPED_DIRS = new Set([
  "node_modules",
  "dist",
  "coverage",
  "test-fixtures",
]);

/** The source files below each root. A root that does not exist adds none. */
function sourceFiles(roots: readonly string[]): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    let names: string[];
    try {
      names = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of names) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) {
        if (!SKIPPED_DIRS.has(name)) walk(p);
      } else if (SOURCE_FILE.test(name) && !TEST_FILE.test(name)) {
        out.push(p);
      }
    }
  };
  roots.forEach(walk);
  return out;
}

/** `file:line: text` for each line of each file below the roots that holds a hit. */
function scanSources(
  roots: readonly string[],
  values: readonly string[],
): string[] {
  const found: string[] = [];
  for (const file of sourceFiles(roots)) {
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (modelNameHits(line, values).length > 0) {
          found.push(`${file}:${i + 1}: ${line.trim()}`);
        }
      });
  }
  return found;
}

const scratch: string[] = [];
function scratchDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "nc-guard-"));
  scratch.push(dir);
  return dir;
}
afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true });
});

describe("the matcher", () => {
  it("finds a family that no list names", () => {
    for (const text of [
      "phi4:14b",
      "mistral-nemo:12b",
      "llama3.2:3b",
      'x = "granite3.3:8b"',
      "qwen2.5vl:3b",
    ]) {
      expect(modelNameHits(text), text).not.toEqual([]);
    }
  });

  it("finds a hosted model name", () => {
    for (const text of [
      "o3",
      "o4-mini",
      "gpt-5",
      "gemini-3-pro",
      "claude-opus-5-5",
    ]) {
      expect(modelNameHits(text), text).not.toEqual([]);
    }
  });

  it("finds a value of the models file, and the default port", () => {
    expect(
      modelNameHits('const m = "my-private-model";', ["my-private-model"]),
    ).toEqual(["my-private-model"]);
    expect(modelNameHits('"http://127.0.0.1:11434"')).toEqual(["11434"]);
  });

  it("does not flag ordinary code", () => {
    for (const text of [
      'import { x } from "node:fs";',
      'const url = "http://example.test/a";',
      "localhost:8080",
      "a ? b : c",
      "type T = { a: string; b: number }",
      "case 1: return x;",
      "see renderer.ts:27 and worker.py:104",
      "for (let o = 0; o < n; o++)",
    ]) {
      expect(modelNameHits(text), text).toEqual([]);
    }
  });
});

describe("the scan", () => {
  it("fails on a source file that holds a family that no list names", () => {
    // The mutation case: the file goes through the same scan as the real run.
    const dir = scratchDir();
    mkdirSync(join(dir, "src"));
    writeFileSync(
      join(dir, "src", "sample.ts"),
      'export const a = 1;\nexport const m = "zorblax9:7b";\n',
    );
    const found = scanSources([join(dir, "src")], []);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("sample.ts:2");
    expect(found[0]).toContain("zorblax9:7b");
  });

  it("fails on a hit in each shape and in each kind of source file", () => {
    const dir = scratchDir();
    const cases: Array<[string, string]> = [
      ["a.ts", 'const m = "gpt-5";'],
      ["b.tsx", 'const m = "gemini-3-pro";'],
      ["c.mjs", 'const m = "claude-opus-5-5";'],
      ["d.js", 'const m = "o3-mini";'],
      ["e.cjs", 'const u = "http://127.0.0.1:11434";'],
      ["f.py", 'MODEL = "llama3.2:3b"'],
    ];
    for (const [name, text] of cases)
      writeFileSync(join(dir, name), text + "\n");
    expect(scanSources([dir], [])).toHaveLength(cases.length);
  });

  it("leaves out test files and fixture folders", () => {
    const dir = scratchDir();
    mkdirSync(join(dir, "test-fixtures"));
    writeFileSync(join(dir, "sample.test.ts"), 'const m = "zorblax9:7b";\n');
    writeFileSync(join(dir, "sample.test.tsx"), 'const m = "zorblax9:7b";\n');
    writeFileSync(join(dir, "test-setup.ts"), 'const m = "zorblax9:7b";\n');
    writeFileSync(
      join(dir, "test-fixtures", "helper.ts"),
      'const m = "zorblax9:7b";\n',
    );
    expect(scanSources([dir], [])).toEqual([]);
  });
});

describe("no source file holds a model name", () => {
  const roots = ["src", "scripts", "tools"].map((d) => join(ROOT, d));

  it("reads the real source tree, not an empty or a wrong folder", () => {
    const rel = sourceFiles(roots).map((f) =>
      relative(ROOT, f).split(sep).join("/"),
    );
    expect(rel).toContain("src/orchestrator/ollama-transport.ts");
    expect(rel).toContain("src/orchestrator/anthropic-transport.ts");
    expect(rel).toContain("src/orchestrator/limits.ts");
    expect(rel).toContain("src/orchestrator/models-file.ts");
    expect(rel).toContain("src/compute/worker.py");
    expect(rel.some((f) => f.endsWith(".test.ts"))).toBe(false);
    expect(rel.some((f) => f.startsWith("src/test-fixtures/"))).toBe(false);
  });

  it("holds none in src, scripts or tools, and none of the values of the shipped models.yaml", () => {
    const file = readModelsFile(shippedModelsPath());
    const values = [
      ...Object.values(file.roles).map((r) => r.model),
      ...Object.values(file.hosts).flatMap((h) => (h.url ? [h.url] : [])),
    ];
    expect(values.length).toBeGreaterThan(0);
    expect(scanSources(roots, values)).toEqual([]);
  });
});
