// SPDX-License-Identifier: Apache-2.0

/** Max JSON bytes of the user observation payload sent to the model. */
export const NC_OBSERVATION_MAX_BYTES = 256 * 1024;

/** Tool-loop ceiling per intent (including the successful commit). */
export const NC_LLM_DEFAULT_MAX_ROUNDS = 8;
/** Host `maxRounds` is clamped to this so a typo cannot run unbounded. */
export const NC_LLM_MAX_ROUNDS = 16;
/** Side-effect tools executed from one assistant message. */
export const NC_LLM_MAX_TOOLS_PER_ROUND = 8;
/** Max JSON.stringify bytes of one tool_result payload. */
export const NC_LLM_MAX_TOOL_RESULT_BYTES = 64 * 1024;

/**
 * Max output tokens of one model request, when no `maxTokens` option is set.
 * The Ollama transport sends this value as `num_predict`, and the Anthropic
 * transport sends it as `max_tokens`. The model stops its reply at the cap.
 */
export const NC_LLM_DEFAULT_MAX_TOKENS = 8192;
