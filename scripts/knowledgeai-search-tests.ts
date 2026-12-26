import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { NextRequest } from "next/server";
import {
  KNOWLEDGEAI_SEARCH_MAX_QUERY_LENGTH,
  parseKnowledgeAISearchInput,
} from "../src/lib/integrations/knowledgeai/search-input";

// Must stay equal to the private KnowledgeAI service limit.
assert.equal(KNOWLEDGEAI_SEARCH_MAX_QUERY_LENGTH, 120);
assert.deepEqual(parseKnowledgeAISearchInput({ q: "x".repeat(120) }), {
  q: "x".repeat(120),
  limit: 20,
});
assert.deepEqual(parseKnowledgeAISearchInput({ q: "menu", limit: 1 }), {
  q: "menu",
  limit: 1,
});
for (const body of [
  null, [], "menu", {},
  { q: "x".repeat(121) },
  { q: 1 },
  { q: "menu", limit: 0 },
  { q: "menu", limit: 21 },
  { q: "menu", limit: 1.5 },
  { q: "menu", limit: "5" },
  { q: "menu", workspaceId: "other" },
]) {
  assert.equal(parseKnowledgeAISearchInput(body), null, JSON.stringify(body));
}

async function main(): Promise<void> {
  const origin = "https://takatak.test";
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  Object.assign(process.env, {
    NEXT_PUBLIC_APP_URL: origin,
    TAKATAK_KNOWLEDGEAI_ENABLED: "1",
    TAKATAK_KNOWLEDGEAI_ISSUER: origin,
    TAKATAK_KNOWLEDGEAI_PRIVATE_ORIGIN: "https://private-knowledge.test",
    TAKATAK_KNOWLEDGEAI_AUDIENCE: "knowledge-private",
    TAKATAK_KNOWLEDGEAI_KID: "knowledge-rs256-v1",
    TAKATAK_KNOWLEDGEAI_SIGNING_KEY_PEM: privateKey
      .export({ type: "pkcs8", format: "pem" })
      .toString(),
  });

  let upstreamCalls = 0;
  globalThis.fetch = async () => {
    upstreamCalls += 1;
    throw new Error("No network in this test");
  };

  // The real handler refuses a 121-character query before any identity,
  // database or upstream access.
  const { POST } = await import(
    "../src/app/api/integrations/knowledgeai/search/route"
  );
  const response = await POST(
    new NextRequest(`${origin}/api/integrations/knowledgeai/search`, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({ q: "x".repeat(121) }),
    }),
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    ok: false,
    error: "Invalid request",
  });
  assert.equal(upstreamCalls, 0);
  console.log("KnowledgeAI search input checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
