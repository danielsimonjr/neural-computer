// SPDX-License-Identifier: Apache-2.0

import {
  NC_DEFAULT_OLLAMA_MODEL,
  NC_DEFAULT_OLLAMA_URL,
  NC_LLM_DEFAULT_MAX_TOKENS,
} from "./limits";
import type {
  NCLlmCompleteRequest,
  NCLlmContent,
  NCLlmTransport,
} from "./llm-transport";

/**
 * Options for {@link createOllamaTransport}. `baseUrl` falls back to
 * the `NC_OLLAMA_URL` environment variable, then to
 * `NC_DEFAULT_OLLAMA_URL`. `model` falls back to `NC_OLLAMA_MODEL`,
 * then to `NC_DEFAULT_OLLAMA_MODEL`.
 */
export interface CreateOllamaTransportOptions {
  baseUrl?: string;
  model?: string;
  maxTokens?: number;
  /**
   * Context window sent as `options.num_ctx`. Falls back to
   * `NC_OLLAMA_NUM_CTX`. When neither is set, the server default applies.
   */
  numCtx?: number;
  /** Inject a fetch function (tests). Production uses the global fetch. */
  fetch?: typeof fetch;
}

interface OllamaToolCall {
  function: { name: string; arguments: unknown };
}

interface OllamaMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: OllamaToolCall[];
  tool_name?: string;
}

function env(name: string): string | undefined {
  const v = typeof process !== "undefined" ? process.env?.[name] : undefined;
  return v && v.trim() ? v.trim() : undefined;
}

function toOllamaMessages(request: NCLlmCompleteRequest): OllamaMessage[] {
  const out: OllamaMessage[] = [{ role: "system", content: request.system }];
  const toolNames = new Map<string, string>();
  for (const msg of request.messages) {
    const text: string[] = [];
    const calls: OllamaToolCall[] = [];
    for (const block of msg.content) {
      if (block.type === "text") {
        text.push(block.text);
      } else if (block.type === "tool_use") {
        toolNames.set(block.id, block.name);
        calls.push({
          function: { name: block.name, arguments: block.input ?? {} },
        });
      } else {
        out.push({
          role: "tool",
          content: block.content,
          tool_name: toolNames.get(block.tool_use_id) ?? "",
        });
      }
    }
    if (text.length > 0 || calls.length > 0) {
      const m: OllamaMessage = { role: msg.role, content: text.join("\n") };
      if (calls.length > 0) m.tool_calls = calls;
      out.push(m);
    }
  }
  return out;
}

function fromOllamaMessage(
  message: OllamaMessage | undefined,
  round: number,
): NCLlmContent[] {
  const out: NCLlmContent[] = [];
  if (!message) return out;
  if (message.content) out.push({ type: "text", text: message.content });
  (message.tool_calls ?? []).forEach((call, i) => {
    const args = call.function.arguments;
    out.push({
      type: "tool_use",
      id: `ollama-${round}-${i}`,
      name: call.function.name,
      input: typeof args === "string" ? JSON.parse(args) : args,
    });
  });
  return out;
}

/**
 * Build an {@link NCLlmTransport} backed by a local Ollama server
 * (`POST /api/chat`, no streaming). This is the default transport of
 * `createLlmIntentHandler`. It needs no API key.
 */
export function createOllamaTransport(
  options: CreateOllamaTransportOptions = {},
): NCLlmTransport {
  const baseUrl = (
    options.baseUrl ??
    env("NC_OLLAMA_URL") ??
    NC_DEFAULT_OLLAMA_URL
  ).replace(/\/+$/, "");
  const model =
    options.model ?? env("NC_OLLAMA_MODEL") ?? NC_DEFAULT_OLLAMA_MODEL;
  const maxTokens = options.maxTokens ?? NC_LLM_DEFAULT_MAX_TOKENS;
  const envCtx = Number(env("NC_OLLAMA_NUM_CTX"));
  const numCtx = options.numCtx ?? (envCtx > 0 ? envCtx : undefined);
  const fetchFn =
    options.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  let round = 0;

  return {
    async complete(request) {
      const body = {
        model,
        stream: false,
        messages: toOllamaMessages(request),
        tools: request.tools.map((tool) => ({
          type: "function",
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.input_schema,
          },
        })),
        options: numCtx
          ? { num_predict: maxTokens, num_ctx: numCtx }
          : { num_predict: maxTokens },
      };
      const res = await fetchFn(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(
          `Ollama /api/chat returned HTTP ${res.status}: ${(await res.text()).slice(0, 500)}`,
        );
      }
      const json = (await res.json()) as { message?: OllamaMessage };
      return { content: fromOllamaMessage(json.message, round++) };
    },
  };
}
