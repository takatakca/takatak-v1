import assert from "node:assert/strict";
import { NextRequest } from "next/server";

// Production runs `next start -H 0.0.0.0` behind Traefik: request.url then holds
// the listen address, not the public host, and only the last X-Forwarded-For
// entry is written by our proxy. These checks call the real route handlers.

const LISTEN = "https://0.0.0.0:3000";
const PUBLIC = "https://takatak.ca";

function proxied(
  path: string,
  options: { method?: string; body?: string; client?: string; forged?: string; headers?: Record<string, string> } = {},
): NextRequest {
  const client = options.client ?? "203.0.113.10";
  return new NextRequest(`${LISTEN}${path}`, {
    method: options.method ?? "GET",
    body: options.body,
    headers: {
      host: "takatak.ca",
      "x-forwarded-host": "takatak.ca",
      "x-forwarded-proto": "https",
      "x-forwarded-for": options.forged ? `${options.forged}, ${client}` : client,
      ...options.headers,
    },
  });
}

async function invitationRedirects(): Promise<void> {
  const { GET } = await import("../src/app/auth/callback/invite/[invitationToken]/route");
  const token = "a".repeat(64);
  const call = (path: string, invitationToken: string) =>
    GET(proxied(path), { params: Promise.resolve({ invitationToken }) });

  const invalid = await call("/auth/callback/invite/x", "x");
  assert.equal(invalid.headers.get("location"), `${PUBLIC}/login?error=invalid_invitation_link`);

  const valid = await call(`/auth/callback/invite/${token}?token_hash=h1&type=invite`, token);
  assert.equal(
    valid.headers.get("location"),
    `${PUBLIC}/auth/callback?invitation_token=${token}&token_hash=h1&type=invite`,
  );
  assert.equal(valid.headers.get("cache-control"), "no-store");
}

async function mcpServer(): Promise<void> {
  const { POST } = await import("../src/app/api/mcp/route");
  const call = async (name: string, args: unknown, client?: string, forged?: string) => {
    const response = await POST(
      proxied("/api/mcp", {
        method: "POST",
        client,
        forged,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
      }),
    );
    return (await response.json()).result;
  };

  const pricing = (await call("list_services_pricing", { limit: 1 })).structuredContent;
  assert.equal(pricing.services[0].url, `${PUBLIC}/marketplace`);
  assert.equal(pricing.pricingUrl, `${PUBLIC}/pricing`);

  const originalFetch = globalThis.fetch;
  const fetched: string[] = [];
  globalThis.fetch = async (url) => {
    fetched.push(new URL(String(url)).hostname);
    return Response.json(String(url).includes("photon") ? { features: [] } : []);
  };
  try {
    const audit = await call("review_audit", { company: "Exemple", city: "Montréal" }, "203.0.113.20");
    assert.equal(audit.isError, undefined, audit.content?.[0]?.text);
    assert.equal(audit.structuredContent.ok, true);
    assert.equal(audit.structuredContent.auditUrl, `${PUBLIC}/audit`);
    // Only the public directories are called: never a request back to our own server.
    assert.deepEqual([...new Set(fetched)].sort(), ["nominatim.openstreetmap.org", "photon.komoot.io"]);

    // The audit allowance follows the MCP caller, not one shared server address.
    for (let i = 1; i < 12; i += 1) await call("review_audit", { company: "Exemple" }, "203.0.113.20", `10.0.0.${i}`);
    const limited = await call("review_audit", { company: "Exemple" }, "203.0.113.20", "10.0.0.99");
    assert.equal(limited.isError, true);
    const other = await call("review_audit", { company: "Exemple" }, "203.0.113.21");
    assert.equal(other.isError, undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }

  const tooLarge = await POST(proxied("/api/mcp", { method: "POST", body: "x".repeat(20_000) }));
  assert.equal(tooLarge.status, 413);
  const notJson = await POST(proxied("/api/mcp", { method: "POST", body: "{" }));
  assert.equal((await notJson.json()).error.code, -32700);
}

async function adClickUrl(): Promise<void> {
  // Stand in for the database-backed ad server; the route builds the click URL.
  const adServer = require.resolve("../src/lib/ads/ad-server");
  require.cache[adServer] = {
    id: adServer,
    filename: adServer,
    loaded: true,
    exports: { serveAds: async () => ({ creativeId: "c1", trackingToken: "t.k" }) },
  } as unknown as NodeJS.Module;
  const { POST } = await import("../src/app/api/ads/serve/route");
  const response = await POST(
    proxied("/api/ads/serve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ publisherCode: "site", placementCode: "slot" }),
    }),
  );
  assert.equal((await response.json()).ad.clickUrl, `${PUBLIC}/api/ads/click?t=t.k`);
}

async function auditLimits(): Promise<void> {
  const { GET, POST } = await import("../src/app/api/public/review-audit/route");
  const photo = await import("../src/app/api/public/review-audit/photo/route");
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => Response.json(String(url).includes("photon") ? { features: [] } : []);
  const search = (i: number, client: string) =>
    GET(proxied(`/api/public/review-audit?q=ca${i}`, { client, forged: `10.1.0.${i}` }));
  const audit = (i: number, client: string) =>
    POST(proxied("/api/public/review-audit", { method: "POST", client, forged: `10.2.0.${i}`, body: JSON.stringify({ company: "Exemple" }) }));
  try {
    // Typing must not use up the visitor's audits (they had one shared counter).
    for (let i = 0; i < 20; i += 1) assert.equal((await search(i, "198.51.100.1")).status, 200);
    assert.equal((await audit(0, "198.51.100.1")).status, 200);

    // A forged leftmost X-Forwarded-For does not buy a new allowance.
    for (let i = 1; i < 12; i += 1) assert.equal((await audit(i, "198.51.100.1")).status, 200);
    assert.equal((await audit(12, "198.51.100.1")).status, 429);
    for (let i = 20; i < 60; i += 1) await search(i, "198.51.100.1");
    assert.equal((await search(60, "198.51.100.1")).status, 429);
    assert.equal((await search(61, "198.51.100.2")).status, 200);

    // An oversized body is not read into a search.
    const huge = await POST(
      proxied("/api/public/review-audit", { method: "POST", client: "198.51.100.3", body: JSON.stringify({ company: "x".repeat(20_000) }) }),
    );
    assert.equal(huge.status, 400);

    // Each photo is a billed provider call: capped per real client.
    const image = (i: number) =>
      photo.GET(proxied("/api/public/review-audit/photo?name=bad", { client: "198.51.100.4", forged: `10.3.0.${i}` }));
    for (let i = 0; i < 120; i += 1) assert.equal((await image(i)).status, 400);
    assert.equal((await image(120)).status, 429);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function forgedAddresses(): Promise<void> {
  const { hashRequestSource } = await import("../src/lib/website-leads/rate-limit");
  const { describeRequest } = await import("../src/lib/security/checks/server");
  const source = (xff: string) => hashRequestSource(new Headers({ "x-forwarded-for": xff }));
  // Website requests, newsletter and alert sign-ups share this key.
  assert.equal(source("10.0.0.1, 203.0.113.9"), source("10.0.0.2, 203.0.113.9"));
  assert.equal(source("203.0.113.9"), source("10.0.0.1, 203.0.113.9"));
  assert.notEqual(source("203.0.113.9"), source("203.0.113.8"));
  // The new sign-in alert names the network our proxy saw.
  assert.equal(describeRequest(proxied("/api/security/device", { forged: "8.8.8.8" })).ipHint, "203.0.113.x");
}

async function uploadsFitTheProxyBuffer(): Promise<void> {
  // The proxy runs on upload routes and Next silently drops what exceeds its
  // body buffer: every accepted file must fit, with room for multipart framing.
  const { default: nextConfig } = await import("../next.config");
  const { CONTRIBUTION_ASSET_MAX_BYTES } = await import("../src/lib/contributions/assets");
  const { MAX_ATTACHMENT_BYTES } = await import("../src/lib/website-leads/attachment-rules");
  const buffered = Number(nextConfig.experimental?.proxyClientMaxBodySize);
  for (const fileLimit of [CONTRIBUTION_ASSET_MAX_BYTES, MAX_ATTACHMENT_BYTES]) {
    assert.ok(buffered >= fileLimit + 64 * 1024, `proxy buffers ${buffered} bytes, uploads allow ${fileLimit}`);
  }
}

async function main(): Promise<void> {
  Object.assign(process.env, { NODE_ENV: "production" });
  for (const name of ["GOOGLE_PLACES_API_KEY", "GOOGLE_MAPS_API_KEY", "GOOGLE_MAPS_ROUTES_API_KEY", "CLIENT_IP_HEADER", "TRUSTED_PROXY_HOPS"]) {
    delete process.env[name];
  }
  // With the public origin configured, and without it (bind hosts map to the brand domain).
  for (const configured of [PUBLIC, ""]) {
    process.env.NEXT_PUBLIC_APP_URL = configured;
    await invitationRedirects();
  }
  process.env.NEXT_PUBLIC_APP_URL = "";
  await mcpServer();
  await adClickUrl();
  await auditLimits();
  await forgedAddresses();
  await uploadsFitTheProxyBuffer();
  console.log("public request safety: OK");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
