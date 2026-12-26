import assert from "node:assert/strict";
import { NextRequest } from "next/server";

// Production runs `next start -H 0.0.0.0` behind Traefik: request.url then holds
// the listen address, not the public host, and only the last X-Forwarded-For
// entry is written by our proxy. These checks call the real route handlers.

const LISTEN = "https://0.0.0.0:3000";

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

async function main(): Promise<void> {
  Object.assign(process.env, { NODE_ENV: "production" });
  for (const name of ["GOOGLE_PLACES_API_KEY", "GOOGLE_MAPS_API_KEY", "GOOGLE_MAPS_ROUTES_API_KEY", "CLIENT_IP_HEADER", "TRUSTED_PROXY_HOPS"]) {
    delete process.env[name];
  }
  await auditLimits();
  await forgedAddresses();
  console.log("public request safety: OK");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
