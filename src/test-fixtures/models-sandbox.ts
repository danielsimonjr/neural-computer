// SPDX-License-Identifier: Apache-2.0

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** The values of one test models file. Every name here is fake. */
export interface TestModelsValues {
  ollamaUrl?: string;
  ollamaModel?: string;
  numCtx?: number;
  anthropicModel?: string;
}

/**
 * The text of a models file with the two NC roles. The default Ollama host is
 * a closed port, so no request that leaves a test can reach a model host.
 */
export function testModelsText(values: TestModelsValues = {}): string {
  const {
    ollamaUrl = "http://127.0.0.1:1",
    ollamaModel = "sandbox-local:1b",
    numCtx = 1024,
    anthropicModel = "sandbox-cloud-model",
  } = values;
  return [
    "schema: 1",
    "hosts:",
    `  closed: { provider: ollama, url: "${ollamaUrl}" }`,
    "  fake-cloud: { provider: anthropic }",
    "roles:",
    `  intent-ollama: { model: "${ollamaModel}", num_ctx: ${numCtx}, host: closed }`,
    `  intent-anthropic: { model: "${anthropicModel}", host: fake-cloud }`,
    "",
  ].join("\n");
}

/**
 * A temporary folder for models files. Call `remove` in `afterAll`, so a test
 * run leaves nothing in the system temp folder.
 */
export function modelsSandbox() {
  const dir = mkdtempSync(join(tmpdir(), "nc-models-"));
  return {
    dir,
    /** Write `content` to `name` in the folder and return the full path. */
    write(content: string, name = "models.yaml"): string {
      const path = join(dir, name);
      writeFileSync(path, content);
      return path;
    },
    remove(): void {
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
