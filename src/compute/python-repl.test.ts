// SPDX-License-Identifier: Apache-2.0

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createPythonRepl,
  createWorkerSpawnOptions,
  NC_REPL_CONTEXT_NAME,
  NC_REPL_MAX_LLM_PROMPT_BYTES,
  NCReplError,
  resolveWorkerPath,
  type NCPythonRepl,
} from "./index";
import { PythonRepl } from "./python-repl";

function pythonAvailable(): boolean {
  const result = spawnSync("python3", ["-c", "raise SystemExit(0)"], {
    encoding: "utf8",
  });
  return result.status === 0;
}

async function expectReplError(
  fn: () => Promise<unknown>,
  code: NCReplError["code"],
): Promise<NCReplError> {
  try {
    await fn();
  } catch (err) {
    expect(err).toBeInstanceOf(NCReplError);
    expect((err as NCReplError).code).toBe(code);
    return err as NCReplError;
  }
  throw new Error(`expected NCReplError(${code})`);
}

const describeRepl = pythonAvailable() ? describe : describe.skip;

describe("resolveWorkerPath", () => {
  it("finds worker.py next to the compute module", () => {
    expect(existsSync(resolveWorkerPath())).toBe(true);
    expect(resolveWorkerPath().endsWith("worker.py")).toBe(true);
  });
});

describe("createWorkerSpawnOptions", () => {
  it("does not forward host environment secrets", () => {
    const { cwd, env } = createWorkerSpawnOptions();
    expect(cwd).toBe(tmpdir());
    expect(env.PATH).toBeTruthy();
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(env.AGENT_TRANSCRIPTS).toBeUndefined();
    expect(env.NC_REPL_LEAK_PROBE).toBeUndefined();
    const base = ["LANG", "LC_ALL", "PATH", "PYTHONIOENCODING", "TMPDIR"];
    // Windows adds two path variables. The Python launcher finds the
    // installed runtimes through LOCALAPPDATA.
    const expected =
      process.platform === "win32"
        ? [...base, "LOCALAPPDATA", "SystemRoot"]
        : base;
    expect(Object.keys(env).sort()).toEqual(expected.sort());
  });

  it("adds the Windows path variables on win32 only", () => {
    const { env } = createWorkerSpawnOptions();
    if (process.platform === "win32") {
      expect(env.LOCALAPPDATA).toBe(process.env.LOCALAPPDATA);
      expect(env.SystemRoot).toBe(process.env.SystemRoot);
    } else {
      expect(env.LOCALAPPDATA).toBeUndefined();
      expect(env.SystemRoot).toBeUndefined();
    }
  });
});

describe("createPythonRepl missing interpreter", () => {
  it("throws spawn when pythonPath does not exist", async () => {
    const err = await expectReplError(
      () =>
        createPythonRepl({
          pythonPath: "/nonexistent/python3-neural-computer",
          timeoutMs: 1000,
        }),
      "spawn",
    );
    expect(err.message).toMatch(/not found/);
    expect(err.message).toMatch(/pythonPath/);
  });
});

describeRepl("createPythonRepl", () => {
  let repl: NCPythonRepl | undefined;
  const scratchDirs: string[] = [];

  afterEach(async () => {
    const current = repl;
    repl = undefined;
    await current?.destroy();
    for (const dir of scratchDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  /**
   * Make a worker script that waits `delayMs` before it starts the real worker.
   * The interpreter start is then slow by a known time, and no CPU load is needed.
   * The first `fastStarts` starts do not wait. A counter file counts the starts,
   * because the worker env cannot carry the count.
   */
  function slowStartWorker(delayMs: number, fastStarts: number): string {
    const dir = mkdtempSync(join(tmpdir(), "nc-repl-slow-"));
    scratchDirs.push(dir);
    const script = join(dir, "slow-worker.py");
    const body = [
      "import runpy",
      "import time",
      `counter = ${JSON.stringify(join(dir, "starts"))}`,
      "try:",
      "    with open(counter) as f:",
      "        starts = int(f.read())",
      "except (OSError, ValueError):",
      "    starts = 0",
      "with open(counter, 'w') as f:",
      "    f.write(str(starts + 1))",
      `if starts >= ${fastStarts}:`,
      `    time.sleep(${delayMs / 1000})`,
      `runpy.run_path(${JSON.stringify(resolveWorkerPath())}, run_name='__main__')`,
      "",
    ].join("\n");
    writeFileSync(script, body, "utf8");
    return script;
  }

  async function boot(
    options?: Parameters<typeof createPythonRepl>[0],
  ): Promise<NCPythonRepl> {
    repl = await createPythonRepl(options);
    return repl;
  }

  it("exec prints to stdout", async () => {
    const r = await boot();
    const result = await r.exec("print('hello')");
    expect(result.ok).toBe(true);
    expect(result.stdout).toBe("hello\n");
    expect(result.truncated).toBe(false);
    expect(result.error).toBeUndefined();
  });

  it("keeps namespace across exec calls", async () => {
    const r = await boot();
    await r.exec("x = 21");
    const result = await r.exec("print(x * 2)");
    expect(result.ok).toBe(true);
    expect(result.stdout).toBe("42\n");
  });

  it("set/get round-trips JSON values", async () => {
    const r = await boot();
    await r.set("payload", { n: 3, flags: [true, null] });
    expect(await r.get("payload")).toEqual({ n: 3, flags: [true, null] });
  });

  it("loadContext writes the RLM context variable", async () => {
    const r = await boot();
    await r.loadContext("the prompt");
    expect(await r.get(NC_REPL_CONTEXT_NAME)).toBe("the prompt");
    const result = await r.exec("print(context[:3])");
    expect(result.stdout).toBe("the\n");
  });

  it("reset clears user bindings", async () => {
    const r = await boot();
    await r.set("payload", 1);
    await r.reset();
    await expectReplError(() => r.get("payload"), "python");
  });

  it("returns ok:false for syntax errors without throwing", async () => {
    const r = await boot();
    const result = await r.exec("def (");
    expect(result.ok).toBe(false);
    expect(result.error?.type).toBe("SyntaxError");
  });

  it("returns ok:false for runtime errors", async () => {
    const r = await boot();
    const result = await r.exec("print(missing)");
    expect(result.ok).toBe(false);
    expect(result.error?.type).toBe("NameError");
  });

  // The test needs two interpreter starts and the 800 ms loop. The start is
  // not part of the 800 ms budget, so the Vitest limit holds the starts.
  it("timeout kills the worker and respawns with an empty namespace", async () => {
    const r = await boot({ timeoutMs: 800 });
    await r.set("payload", "keep-me");
    await expectReplError(() => r.exec("while True:\n    pass\n"), "timeout");
    expect(r.isBusy()).toBe(false);
    await expectReplError(() => r.get("payload"), "python");
    const result = await r.exec("print(1)");
    expect(result.ok).toBe(true);
    expect(result.stdout).toBe("1\n");
  }, 30_000);

  it("a slow interpreter start does not use the operation budget", async () => {
    // The start takes 1500 ms. The operation budget is 600 ms.
    const r = new PythonRepl(
      { timeoutMs: 600, startTimeoutMs: 30_000 },
      slowStartWorker(1500, 0),
    );
    repl = r;
    await r.start();
    await r.set("payload", "kept");
    expect(await r.get("payload")).toBe("kept");
  }, 30_000);

  it("the respawn after a timeout does not use the next operation budget", async () => {
    // The first start is fast. The respawn takes 1500 ms. The operation
    // budget is 600 ms, so the call after the timeout needs its own start.
    const r = new PythonRepl(
      { timeoutMs: 600, startTimeoutMs: 30_000 },
      slowStartWorker(1500, 1),
    );
    repl = r;
    await r.start();
    await r.set("payload", "keep-me");
    await expectReplError(() => r.exec("while True:\n    pass\n"), "timeout");
    await expectReplError(() => r.get("payload"), "python");
    const result = await r.exec("print(1)");
    expect(result.ok).toBe(true);
    expect(result.stdout).toBe("1\n");
  }, 30_000);

  it("destroy during a slow start fails the waiting call", async () => {
    const r = new PythonRepl(
      { timeoutMs: 600, startTimeoutMs: 30_000 },
      slowStartWorker(1500, 0),
    );
    repl = r;
    const call = r.exec("print(1)").then(
      () => undefined,
      (err: unknown) => err,
    );
    await r.destroy();
    const err = await call;
    expect(err).toBeInstanceOf(NCReplError);
  }, 30_000);

  it("the start budget limits an interpreter that does not become ready", async () => {
    const r = new PythonRepl(
      { timeoutMs: 30_000, startTimeoutMs: 700 },
      slowStartWorker(5000, 0),
    );
    repl = r;
    const err = await expectReplError(() => r.start(), "spawn");
    expect(err.message).toMatch(/within 700ms/);
  }, 30_000);

  it("truncates oversized stdout", async () => {
    const r = await boot({ maxStdoutBytes: 32 });
    const result = await r.exec("print('x' * 200)");
    expect(result.ok).toBe(true);
    expect(result.truncated).toBe(true);
    expect(Buffer.byteLength(result.stdout, "utf8")).toBeLessThanOrEqual(32);
  });

  it("rejects a second operation while one is in flight", async () => {
    const r = await boot({ timeoutMs: 2000 });
    const first = r.exec("while True:\n    pass\n");
    await expectReplError(() => r.exec("print(1)"), "busy");
    expect(r.isBusy()).toBe(true);
    await expectReplError(() => first, "timeout");
  });

  it("destroy is idempotent and later exec throws destroyed", async () => {
    const r = await boot();
    await r.destroy();
    await r.destroy();
    await expectReplError(() => r.exec("print(1)"), "destroyed");
  });

  it("rejects dunder and reserved identifiers", async () => {
    const r = await boot();
    await expectReplError(() => r.set("__secret", 1), "limit");
    await expectReplError(() => r.set("llm_query", 1), "limit");
    await expectReplError(() => r.set("has-dash", 1), "limit");
  });

  it("rejects oversized code before talking to the worker", async () => {
    const r = await boot({ maxCodeBytes: 8 });
    await expectReplError(() => r.exec("print(12345)"), "limit");
  });

  it("routes llm_query through the host callback", async () => {
    const r = await boot({
      llmQuery: async (prompt) => `echo:${prompt}`,
    });
    const result = await r.exec("print(llm_query('hi'))");
    expect(result.ok).toBe(true);
    expect(result.stdout).toBe("echo:hi\n");
  });

  it("does not leak llm_query protocol traffic into stdout", async () => {
    const r = await boot({
      llmQuery: async () => "secret-reply",
    });
    const result = await r.exec("print('visible'); llm_query('p')");
    expect(result.ok).toBe(true);
    expect(result.stdout).toBe("visible\n");
    expect(result.stdout).not.toMatch(/llm_query|secret-reply/);
  });

  it("raises inside exec when llm_query is not configured", async () => {
    const r = await boot();
    const result = await r.exec("print(llm_query('x'))");
    expect(result.ok).toBe(false);
    expect(result.error?.type).toBe("RuntimeError");
  });

  it("exposes json, math, and re in the namespace", async () => {
    const r = await boot();
    const result = await r.exec(
      "print(json.dumps({'a': 1})); print(int(math.floor(3.7))); print(bool(re.match('a+', 'aaa')))",
    );
    expect(result.ok).toBe(true);
    expect(result.stdout.split("\n")).toEqual(['{"a": 1}', "3", "True", ""]);
  });

  it("does not provide open or __import__ in user builtins", async () => {
    const r = await boot();
    const noOpen = await r.exec("open('/etc/passwd')");
    expect(noOpen.ok).toBe(false);
    const noImport = await r.exec("import os");
    expect(noImport.ok).toBe(false);
  });

  it("does not allow mutating the restricted builtins mapping", async () => {
    const r = await boot();
    const result = await r.exec("__builtins__['open'] = len");
    expect(result.ok).toBe(false);
  });

  it("rejects oversized llm_query prompts", async () => {
    const r = await boot({
      llmQuery: async () => "ok",
    });
    const result = await r.exec(
      `llm_query(${JSON.stringify("x".repeat(NC_REPL_MAX_LLM_PROMPT_BYTES + 1))})`,
    );
    expect(result.ok).toBe(false);
  });
});
