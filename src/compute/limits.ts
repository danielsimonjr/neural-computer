// SPDX-License-Identifier: Apache-2.0

/**
 * Caps for the Python REPL worker. Unbounded snippets and prints would
 * otherwise stall the host or grow without bound (same reason catalog
 * strings are capped).
 */

/**
 * Per-operation wall clock. The clock starts when the worker is ready for the
 * request. A timeout kills the worker and respawns it empty.
 */
export const NC_REPL_DEFAULT_TIMEOUT_MS = 5_000;

/**
 * Default wall clock for the start of the interpreter, from the spawn until
 * the worker sends `ready`. The start has its own budget, so a slow start does
 * not use the budget of the operation. The default is the larger of this value
 * and the operation budget.
 */
export const NC_REPL_DEFAULT_START_TIMEOUT_MS = 10_000;

/**
 * Default of the `maxCodeBytes` option: max UTF-8 bytes of one `exec` snippet.
 * A larger snippet makes `exec` throw an `NCReplError` of code `limit`.
 * The worker also refuses a larger snippet.
 */
export const NC_REPL_MAX_CODE_BYTES = 64 * 1024;
/**
 * Default of the `maxStdoutBytes` option, in UTF-8 bytes.
 * One `exec` keeps this many bytes of stdout and of stderr. The worker cuts
 * longer output and sets `truncated` on the result.
 */
export const NC_REPL_MAX_STDOUT_BYTES = 64 * 1024;
/**
 * Default of the `maxValueBytes` option, in bytes of JSON text.
 * A larger value makes `set` throw an `NCReplError` of code `limit`. A larger
 * result makes `get` throw an `NCReplError` of code `python`.
 */
export const NC_REPL_MAX_VALUE_BYTES = 256 * 1024;
/**
 * Max characters of a REPL variable name.
 * `set` and `get` throw an `NCReplError` of code `limit` for a longer name.
 */
export const NC_REPL_MAX_IDENT_LENGTH = 64;
/** Host-side cap on `llm_query` prompts before they reach `llmQuery`. */
export const NC_REPL_MAX_LLM_PROMPT_BYTES = 32 * 1024;
/** Host-side cap on `llm_query` replies written back to the worker. */
export const NC_REPL_MAX_LLM_REPLY_BYTES = 64 * 1024;

/** Handshake / protocol version the worker writes on stdout. */
export const NC_REPL_PROTOCOL_VERSION = 1;

/** RLM paper default: the prompt lives in this REPL variable. */
export const NC_REPL_CONTEXT_NAME = "context";

/**
 * Default interpreter command of `createPythonRepl`.
 * The `pythonPath` option replaces this command. The operating system finds
 * the command through PATH.
 */
export const NC_REPL_DEFAULT_PYTHON = "python3";
