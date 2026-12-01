// TAK-TAK relay: sends one prompt to one engine over HTTPS with a fixed
// endpoint. The API key goes only to the provider; raw provider errors are
// reduced to short codes and never reach the browser. Pure apart from the
// injected fetch, so it is testable without network access.

import type { TakbotEngine, TakbotMode } from "./catalog";

// Same rule as src/lib/ai/anthropic-workspace.ts, kept local so this file has
// no runtime imports (scripts/studio-usage-tests.mjs loads it with plain Node).
// A Claude key made for "All workspaces" must name its workspace on each call.
function anthropicWorkspaceHeaders(env: Record<string, string | undefined> = process.env): Record<string, string> {
  const id = env.ANTHROPIC_WORKSPACE_ID?.trim();
  return id && /^wrkspc_[A-Za-z0-9]{8,64}$/.test(id) ? { "anthropic-workspace-id": id } : {};
}

export type RelayResult =
  | { ok: true; text: string; model: string; usage: RelayUsage }
  | { ok: false; code: "timeout" | "network" | "rate_limited" | "auth" | "provider_error" | "empty" | "unsupported" };

export type RelayFetch = (input: string, init: RequestInit) => Promise<Response>;
export interface RelayUsage { inputTokens: number | null; outputTokens: number | null; cachedInputTokens: number | null; cacheWriteTokens: number | null; reasoningTokens: number | null }

export const RELAY_MAX_OUTPUT_TOKENS = 1200;
const TIMEOUT_MS = 45_000;

const SYSTEM: Record<TakbotMode, string> = {
  chat: "You are TAK-TAK, the AI assistant of GROUPE TAKATAK (Montréal). Answer clearly and briefly. Reply in the user's language (French or English).",
  write:
    "You are TAK-TAK, a senior marketing copywriter at GROUPE TAKATAK. Write ready-to-use, benefit-first copy. Reply in the user's language (French or English).",
  research:
    "You are TAK-TAK, a business research assistant at GROUPE TAKATAK. Give a structured answer with short sections and name your sources when you have them. Reply in the user's language (French or English).",
  image: "",
  voice: "",
  video: "",
};

function codeFor(status: number): Extract<RelayResult, { ok: false }>["code"] {
  if (status === 401 || status === 403) return "auth";
  if (status === 429) return "rate_limited";
  return "provider_error";
}

export function modelFor(engine: TakbotEngine, env: Record<string, string | undefined> = process.env): string | undefined {
  const override = env[`TAKBOT_MODEL_${engine.key.toUpperCase()}`]?.trim();
  return override || engine.defaultModel;
}

function buildRequest(engine: TakbotEngine, mode: TakbotMode, apiKey: string, model: string, prompt: string): { url: string; init: RequestInit } | null {
  const system = SYSTEM[mode];
  if (engine.relay === "openai_compat" && engine.endpoint) {
    return {
      url: engine.endpoint,
      init: {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: RELAY_MAX_OUTPUT_TOKENS,
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
        }),
      },
    };
  }
  if (engine.relay === "responses" && engine.endpoint) {
    return {
      url: engine.endpoint,
      init: {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, instructions: system, input: prompt, max_output_tokens: RELAY_MAX_OUTPUT_TOKENS }),
      },
    };
  }
  if (engine.relay === "anthropic") {
    return {
      url: "https://api.anthropic.com/v1/messages",
      init: {
        method: "POST",
        headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", ...anthropicWorkspaceHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ model, max_tokens: RELAY_MAX_OUTPUT_TOKENS, system, messages: [{ role: "user", content: prompt }] }),
      },
    };
  }
  if (engine.relay === "gemini") {
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      init: {
        method: "POST",
        headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: RELAY_MAX_OUTPUT_TOKENS },
        }),
      },
    };
  }
  return null;
}

/** Extracts the answer text from each provider's response shape. */
export function readRelayText(engine: TakbotEngine, body: unknown): string {
  if (engine.relay === "anthropic") {
    const b = body as { content?: { type?: string; text?: unknown }[] };
    return (Array.isArray(b?.content) ? b.content : [])
      .filter((p) => p?.type === "text" && typeof p.text === "string")
      .map((p) => p.text as string)
      .join("")
      .trim();
  }
  if (engine.relay === "responses") {
    const b = body as { output_text?: unknown; output?: { type?: string; content?: { type?: string; text?: unknown }[] }[] };
    if (typeof b?.output_text === "string" && b.output_text.trim()) return b.output_text.trim();
    return (Array.isArray(b?.output) ? b.output : [])
      .filter((item) => item?.type === "message" && Array.isArray(item.content))
      .flatMap((item) => item.content as { type?: string; text?: unknown }[])
      .filter((part) => part?.type === "output_text" && typeof part.text === "string")
      .map((part) => part.text as string)
      .join("")
      .trim();
  }
  if (engine.relay === "gemini") {
    const b = body as { candidates?: { content?: { parts?: { text?: unknown }[] } }[] };
    const parts = b?.candidates?.[0]?.content?.parts;
    return (Array.isArray(parts) ? parts : [])
      .map((p) => (typeof p?.text === "string" ? p.text : ""))
      .join("")
      .trim();
  }
  const b = body as { choices?: { message?: { content?: unknown } }[] };
  const content = b?.choices?.[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
}

/** Provider-reported units only. Missing usage is unknown, never zero cost. */
export function readRelayUsage(engine: Pick<TakbotEngine, "relay">, body: unknown): RelayUsage {
  const object = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const count = (value: unknown): number | null => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
  const raw = object(body);
  const usage = object(engine.relay === "gemini" ? raw.usageMetadata : raw.usage);
  const details = object(usage.prompt_tokens_details);
  const completion = object(usage.completion_tokens_details);
  if (engine.relay === "anthropic") return { inputTokens: count(usage.input_tokens), outputTokens: count(usage.output_tokens), cachedInputTokens: count(usage.cache_read_input_tokens), cacheWriteTokens: count(usage.cache_creation_input_tokens), reasoningTokens: null };
  if (engine.relay === "responses") return { inputTokens: count(usage.input_tokens), outputTokens: count(usage.output_tokens), cachedInputTokens: count(object(usage.input_tokens_details).cached_tokens), cacheWriteTokens: null, reasoningTokens: count(object(usage.output_tokens_details).reasoning_tokens) };
  if (engine.relay === "gemini") return { inputTokens: count(usage.promptTokenCount), outputTokens: count(usage.candidatesTokenCount), cachedInputTokens: count(usage.cachedContentTokenCount), cacheWriteTokens: null, reasoningTokens: count(usage.thoughtsTokenCount) };
  return { inputTokens: count(usage.prompt_tokens), outputTokens: count(usage.completion_tokens), cachedInputTokens: count(details.cached_tokens), cacheWriteTokens: null, reasoningTokens: count(completion.reasoning_tokens) };
}

export async function relayPrompt(
  input: { engine: TakbotEngine; mode: TakbotMode; apiKey: string; prompt: string; model?: string | null },
  fetchImpl: RelayFetch = fetch,
  env: Record<string, string | undefined> = process.env,
): Promise<RelayResult> {
  // An explicit model (the trial's economy model) wins over the engine default.
  const model = input.model || modelFor(input.engine, env);
  const request = model ? buildRequest(input.engine, input.mode, input.apiKey, model, input.prompt) : null;
  if (!model || !request) return { ok: false, code: "unsupported" };
  let response: Response;
  try {
    response = await fetchImpl(request.url, { ...request.init, signal: AbortSignal.timeout(TIMEOUT_MS), redirect: "error" });
  } catch (error) {
    return { ok: false, code: error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network" };
  }
  if (!response.ok) return { ok: false, code: codeFor(response.status) };
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, code: "provider_error" };
  }
  const text = readRelayText(input.engine, body);
  return text ? { ok: true, text, model, usage: readRelayUsage(input.engine, body) } : { ok: false, code: "empty" };
}
