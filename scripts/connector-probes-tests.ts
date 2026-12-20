import assert from "node:assert/strict";

import { isProbeable, probeConnector } from "../src/lib/growth/connector-probes";
import { DEFAULT_LAB_ORIGIN, resolveLabOrigin } from "../src/lib/lab/config";

const calls: Array<{ url: string; auth: string }> = [];
const fake = (status: number): typeof fetch =>
  (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), auth: String((init?.headers as Record<string, string>)?.Authorization ?? "") });
    return new Response("{}", { status });
  }) as typeof fetch;

async function main() {
  assert.ok(isProbeable("stripe") && !isProbeable("meta_ads"));

  const ok = await probeConnector("stripe", fake(200), { STRIPE_SECRET_KEY: "sk_test_x" });
  assert.deepEqual(ok, { ok: true, detail: "HTTP 200" });
  assert.equal(calls[0].url, "https://api.stripe.com/v1/balance");

  const refused = await probeConnector("stripe", fake(401), { STRIPE_SECRET_KEY: "sk_test_x" });
  assert.equal(refused.ok, false);
  assert.match(refused.detail, /refused/);
  assert.ok(!JSON.stringify(refused).includes("sk_test_x"), "never echoes the secret");

  const missing = await probeConnector("stripe", fake(200), {});
  assert.equal(missing.ok, false);

  const badSid = await probeConnector("twilio_sms", fake(200), { TWILIO_ACCOUNT_SID: "nope", TWILIO_AUTH_TOKEN: "t" });
  assert.match(badSid.detail, /invalid format/);
  const twilio = await probeConnector("twilio_sms", fake(200), { TWILIO_ACCOUNT_SID: `AC${"a".repeat(32)}`, TWILIO_AUTH_TOKEN: "t" });
  assert.equal(twilio.ok, true);

  const cf = await probeConnector("cloudflare", fake(200), { CLOUDFLARE_API_TOKEN: "t" });
  assert.equal(cf.ok, true);

  const down = await probeConnector("cloudflare", (async () => { throw new Error("boom"); }) as typeof fetch, { CLOUDFLARE_API_TOKEN: "t" });
  assert.equal(down.ok, false);

  assert.equal(resolveLabOrigin(undefined, "production"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("http://evil.example", "production"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("https://lab2.takatak.ca/path?x=1", "production"), "https://lab2.takatak.ca");
  assert.equal(resolveLabOrigin("http://localhost:3001", "development"), "http://localhost:3001");
  assert.equal(resolveLabOrigin("http://localhost:3001", "production"), DEFAULT_LAB_ORIGIN);

  // Development exceptions are restricted to HTTP loopback; never frame FTP,
  // WebSocket or another protocol just because the hostname is localhost.
  assert.equal(resolveLabOrigin("http://127.0.0.1:3001", "development"), "http://127.0.0.1:3001");
  assert.equal(resolveLabOrigin("http://127.0.0.1:3001", "production"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("http://lab2.takatak.ca", "development"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("ftp://localhost:21", "development"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("ws://localhost:3001", "development"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("wss://127.0.0.1:3001", "test"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("file://localhost/path", "development"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("https://localhost:3001/path", "development"), "https://localhost:3001");
  assert.equal(resolveLabOrigin("ftp://127.0.0.1", "production"), DEFAULT_LAB_ORIGIN);
  assert.equal(resolveLabOrigin("http://localhost.evil.example:3001", "development"), DEFAULT_LAB_ORIGIN);

  console.log("connector probes and Lab origin: all checks passed.");
}
main();
