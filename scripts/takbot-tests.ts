import assert from "node:assert/strict";

import { TAKBOT_ENGINES, TAKBOT_MODES, creditsFor, pausedEngines, routeTakbotRequest, takbotEngine } from "../src/lib/takbot/catalog";
import { modelFor, readRelayText, relayPrompt } from "../src/lib/takbot/relay";
import { anthropicWorkspaceHeaders } from "../src/lib/ai/anthropic-workspace";

// Every mode has a real credit action, and every engine comes from the billable catalog.
for (const mode of TAKBOT_MODES) assert.ok(creditsFor(mode) > 0, `mode ${mode.key} has a credit cost`);
assert.ok(TAKBOT_ENGINES.length >= 8, "engines come from the provider catalog");
assert.equal(takbotEngine("suno"), null, "non-billable tools are never offered");
assert.equal(takbotEngine("lovable"), null);

// Auto picks the first connected engine in the mode's preference order.
const auto = routeTakbotRequest({ mode: "chat", engine: "auto", connected: new Set(["openai", "mistral"]) });
assert.ok(auto.ok && auto.engine.key === "openai" && auto.auto);
const anthropicFirst = routeTakbotRequest({ mode: "chat", engine: "auto", connected: new Set(["openai", "anthropic"]) });
assert.ok(anthropicFirst.ok && anthropicFirst.engine.key === "anthropic");

// Nothing connected, unknown or mismatched engines, and studio-only modes are refused.
assert.deepEqual(routeTakbotRequest({ mode: "chat", engine: "auto", connected: new Set() }), { ok: false, code: "no_engine_connected" });
assert.deepEqual(routeTakbotRequest({ mode: "nope", engine: "auto", connected: new Set(["openai"]) }), { ok: false, code: "unknown_mode" });
assert.deepEqual(routeTakbotRequest({ mode: "chat", engine: "nope", connected: new Set(["openai"]) }), { ok: false, code: "unknown_engine" });
assert.deepEqual(routeTakbotRequest({ mode: "chat", engine: "elevenlabs", connected: new Set(["elevenlabs"]) }), { ok: false, code: "engine_mode_mismatch" });
assert.deepEqual(routeTakbotRequest({ mode: "video", engine: "auto", connected: new Set(["runway"]) }), { ok: false, code: "mode_not_inline" });
assert.deepEqual(routeTakbotRequest({ mode: "chat", engine: "openai", connected: new Set() }), { ok: false, code: "no_engine_connected" });

// Response parsing per provider shape.
const openai = takbotEngine("openai")!;
const anthropic = takbotEngine("anthropic")!;
const gemini = takbotEngine("gemini")!;
assert.equal(readRelayText(openai, { choices: [{ message: { content: " Bonjour " } }] }), "Bonjour");
assert.equal(readRelayText(anthropic, { content: [{ type: "text", text: "Hi" }, { type: "tool_use" }] }), "Hi");
assert.equal(readRelayText(gemini, { candidates: [{ content: { parts: [{ text: "Salut" }] } }] }), "Salut");
assert.equal(modelFor(openai, { TAKBOT_MODEL_OPENAI: "custom-model" }), "custom-model");

async function main() {
  // The key goes only to the provider, and provider errors become short codes.
  let seen: { url: string; headers: Record<string, string> } | null = null;
  const ok = await relayPrompt({ engine: anthropic, mode: "chat", apiKey: "k-test", prompt: "hello" }, async (url, init) => {
    seen = { url, headers: init.headers as Record<string, string> };
    return new Response(JSON.stringify({ content: [{ type: "text", text: "yo" }] }), { status: 200 });
  });
  assert.ok(ok.ok);
  assert.equal(ok.text, "yo");
  assert.equal(ok.model, modelFor(anthropic));
  assert.equal(ok.usage.inputTokens, null, "missing provider usage is unknown");
  assert.equal(seen!.url, "https://api.anthropic.com/v1/messages");
  assert.equal(seen!.headers["x-api-key"], "k-test");
  assert.equal(seen!.headers["anthropic-workspace-id"], undefined, "no workspace header unless configured");

  // A Claude key made for "All workspaces" needs the workspace on every request.
  assert.deepEqual(anthropicWorkspaceHeaders({ ANTHROPIC_WORKSPACE_ID: " wrkspc_01Pqu5p44AFJ8ERotJJ2Bwbo " }), { "anthropic-workspace-id": "wrkspc_01Pqu5p44AFJ8ERotJJ2Bwbo" });
  assert.deepEqual(anthropicWorkspaceHeaders({ ANTHROPIC_WORKSPACE_ID: "not-a-workspace" }), {}, "a malformed id is ignored");
  assert.deepEqual(anthropicWorkspaceHeaders({}), {});
  process.env.ANTHROPIC_WORKSPACE_ID = "wrkspc_01Pqu5p44AFJ8ERotJJ2Bwbo";
  await relayPrompt({ engine: anthropic, mode: "chat", apiKey: "k-test", prompt: "hello" }, async (url, init) => {
    seen = { url, headers: init.headers as Record<string, string> };
    return new Response(JSON.stringify({ content: [{ type: "text", text: "yo" }] }), { status: 200 });
  });
  assert.equal(seen!.headers["anthropic-workspace-id"], "wrkspc_01Pqu5p44AFJ8ERotJJ2Bwbo");
  delete process.env.ANTHROPIC_WORKSPACE_ID;

  const limited = await relayPrompt({ engine: openai, mode: "write", apiKey: "k", prompt: "x" }, async () => new Response("{}", { status: 429 }));
  assert.deepEqual(limited, { ok: false, code: "rate_limited" });
  const empty = await relayPrompt({ engine: openai, mode: "write", apiKey: "k", prompt: "x" }, async () => new Response("{}", { status: 200 }));
  assert.deepEqual(empty, { ok: false, code: "empty" });
  const down = await relayPrompt({ engine: gemini, mode: "chat", apiKey: "k", prompt: "x" }, async () => {
    throw new TypeError("fetch failed");
  });
  assert.deepEqual(down, { ok: false, code: "network" });

  // Ollama Cloud: an OpenAI-compatible open-model engine, offered to every workspace once its key is saved.
  const ollama = takbotEngine("ollama")!;
  assert.ok(ollama, "Ollama Cloud is a TAK-TAK engine");
  assert.equal(ollama.relay, "openai_compat");
  assert.equal(ollama.endpoint, "https://ollama.com/v1/chat/completions");
  assert.ok(ollama.modes.includes("chat") && ollama.modes.includes("write"));
  assert.equal(modelFor(ollama, {}), "gpt-oss:120b");
  assert.equal(modelFor(ollama, { TAKBOT_MODEL_OLLAMA: "kimi-k2.7-code" }), "kimi-k2.7-code");
  const ollamaAuto = routeTakbotRequest({ mode: "chat", engine: "auto", connected: new Set(["ollama", "deepseek"]) });
  assert.ok(ollamaAuto.ok && ollamaAuto.engine.key === "ollama", "auto prefers Ollama over DeepSeek");
  const ollamaPicked = routeTakbotRequest({ mode: "write", engine: "ollama", connected: new Set(["ollama"]) });
  assert.ok(ollamaPicked.ok && ollamaPicked.engine.key === "ollama");
  let ollamaCall: { url: string; auth: string; model: string } | null = null;
  const ollamaRun = await relayPrompt({ engine: ollama, mode: "chat", apiKey: "ok-test", prompt: "Bonjour" }, async (url, init) => {
    const headers = init.headers as Record<string, string>;
    ollamaCall = { url, auth: headers.Authorization, model: JSON.parse(String(init.body)).model };
    return new Response(JSON.stringify({ choices: [{ message: { content: "Salut !" } }] }), { status: 200 });
  }, {});
  assert.ok(ollamaRun.ok);
  assert.equal(ollamaRun.text, "Salut !");
  assert.equal(ollamaRun.model, "gpt-oss:120b");
  assert.deepEqual(ollamaCall, { url: "https://ollama.com/v1/chat/completions", auth: "Bearer ok-test", model: "gpt-oss:120b" });
  const ollamaDenied = await relayPrompt({ engine: ollama, mode: "chat", apiKey: "bad", prompt: "x" }, async () => new Response("{}", { status: 401 }), {});
  assert.deepEqual(ollamaDenied, { ok: false, code: "auth" });

  // OpenAI-compatible engines added 2026-11-07: each answers inline with its documented endpoint and a Bearer key.
  const COMPAT_2026_11: Record<string, string> = {
    moonshot: "https://api.moonshot.ai/v1/chat/completions",
    zai: "https://api.z.ai/api/paas/v4/chat/completions",
    together: "https://api.together.ai/v1/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions",
    cerebras: "https://api.cerebras.ai/v1/chat/completions",
    sambanova: "https://api.sambanova.ai/v1/chat/completions",
    deepinfra: "https://api.deepinfra.com/v1/openai/chat/completions",
  };
  for (const [key, url] of Object.entries(COMPAT_2026_11)) {
    const engine = takbotEngine(key);
    assert.ok(engine, `${key} is a TAK-TAK engine`);
    assert.equal(engine!.relay, "openai_compat", `${key} relays inline`);
    assert.equal(engine!.endpoint, url, `${key} endpoint`);
    assert.ok(engine!.defaultModel, `${key} has a default model`);
    const picked = routeTakbotRequest({ mode: "chat", engine: key, connected: new Set([key]) });
    assert.ok(picked.ok && picked.engine.key === key, `${key} can be picked by name`);
    const alone = routeTakbotRequest({ mode: "write", engine: "auto", connected: new Set([key]) });
    assert.ok(alone.ok && alone.engine.key === key, `${key} answers on auto when it is the only key`);
    let seenUrl = "";
    let seenAuth = "";
    const run = await relayPrompt({ engine: engine!, mode: "chat", apiKey: "k-test", prompt: "x" }, async (u, init) => {
      seenUrl = u;
      seenAuth = (init.headers as Record<string, string>).Authorization;
      return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }), { status: 200 });
    }, {});
    // The relay also reports the model and token usage (used for receipts).
    assert.ok(run.ok, `${key} relays the answer`);
    if (run.ok) {
      assert.equal(run.text, "ok");
      assert.ok(run.model.length > 0, `${key} names the model it used`);
      assert.ok("inputTokens" in run.usage, `${key} reports usage`);
    }
    assert.equal(seenUrl, url);
    assert.equal(seenAuth, "Bearer k-test");
  }
  // Perplexity answers only on its Agent API (Responses format) since Sonar left /chat/completions.
  {
    const perplexity = takbotEngine("perplexity");
    assert.ok(perplexity, "perplexity is a TAK-TAK engine");
    assert.equal(perplexity!.relay, "responses");
    assert.equal(perplexity!.endpoint, "https://api.perplexity.ai/v1/responses");
    assert.equal(perplexity!.defaultModel, "perplexity/sonar");
    const research = routeTakbotRequest({ mode: "research", engine: "auto", connected: new Set(["perplexity", "gemini"]) });
    assert.ok(research.ok && research.engine.key === "perplexity", "research still prefers Perplexity when its key is present");
    let seenUrl = "";
    let seenAuth = "";
    let seenBody: Record<string, unknown> = {};
    const run = await relayPrompt({ engine: perplexity!, mode: "research", apiKey: "k-test", prompt: "Capitale du Canada ?" }, async (u, init) => {
      seenUrl = u;
      seenAuth = (init.headers as Record<string, string>).Authorization;
      seenBody = JSON.parse(String(init.body));
      return new Response(JSON.stringify({
        output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: " Ottawa. ", annotations: [] }] }],
        usage: { input_tokens: 42, output_tokens: 11, input_tokens_details: { cached_tokens: 0 }, output_tokens_details: { reasoning_tokens: 0 } },
      }), { status: 200 });
    }, {});
    assert.equal(seenUrl, "https://api.perplexity.ai/v1/responses");
    assert.equal(seenAuth, "Bearer k-test");
    assert.equal(seenBody.model, "perplexity/sonar");
    assert.equal(seenBody.input, "Capitale du Canada ?");
    assert.equal(typeof seenBody.instructions, "string");
    assert.equal(seenBody.max_output_tokens, 1200);
    assert.equal("messages" in seenBody, false, "no chat-completions body is sent to the Agent API");
    assert.ok(run.ok, "perplexity relays the answer");
    if (run.ok) {
      assert.equal(run.text, "Ottawa.");
      assert.equal(run.usage.inputTokens, 42);
      assert.equal(run.usage.outputTokens, 11);
    }
    assert.equal(readRelayText(perplexity!, { output_text: " Direct " }), "Direct");
    assert.equal(readRelayText(perplexity!, { output: [{ type: "reasoning", content: [{ type: "output_text", text: "hidden" }] }] }), "");
    const denied = await relayPrompt({ engine: perplexity!, mode: "research", apiKey: "k", prompt: "x" }, async () => new Response("{}", { status: 403 }), {});
    assert.deepEqual(denied, { ok: false, code: "auth" });
  }
  // Operator pause list: engines out of credit stay saved but are never offered.
  {
    assert.deepEqual([...pausedEngines({})], []);
    assert.deepEqual([...pausedEngines({ TAKBOT_PAUSED_ENGINES: "" })], []);
    assert.deepEqual([...pausedEngines({ TAKBOT_PAUSED_ENGINES: " OpenAI , xai,,not-an-engine, deepseek " })].sort(), ["deepseek", "openai", "xai"]);
    const paused = pausedEngines({ TAKBOT_PAUSED_ENGINES: "openai,xai" });
    const usable = new Set(["anthropic", "openai", "xai", "mistral"].filter((k) => !paused.has(k)));
    const chat = routeTakbotRequest({ mode: "chat", engine: "auto", connected: usable });
    assert.ok(chat.ok && chat.engine.key === "anthropic", "auto still answers with a usable engine");
    const named = routeTakbotRequest({ mode: "chat", engine: "openai", connected: usable });
    assert.deepEqual(named, { ok: false, code: "no_engine_connected" }, "a paused engine cannot be picked by name");
  }
  // Media providers are key slots only: never offered as TAK-TAK chat engines.
  for (const key of ["luma", "bfl", "ideogram", "deepgram", "assemblyai", "mureka"]) assert.equal(takbotEngine(key), null, `${key} is not a chat engine`);

  console.log("takbot tests: OK");
}

void main();
