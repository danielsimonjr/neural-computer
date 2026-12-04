// SPDX-License-Identifier: Apache-2.0

import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Every test reads this models file, never the shipped models.yaml. Its Ollama
// host is a closed port and its model names are fake, so a test that forgets to
// inject a transport cannot reach a real model host. A test that needs another
// file sets NC_MODELS_FILE itself (vi.stubEnv restores this value afterwards).
process.env.NC_MODELS_FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  "test-fixtures",
  "nc-test-models.yaml",
);

afterEach(() => {
  cleanup();
});
