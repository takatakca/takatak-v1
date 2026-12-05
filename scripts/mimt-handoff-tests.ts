import assert from "node:assert/strict";
import { createPublicKey, generateKeyPairSync, verify } from "node:crypto";

import {
  announceMimtActivation,
  mimtHandoffJwk,
  readMimtHandoffConfig,
  signMimtHandoffToken,
} from "../src/lib/integrations/mimt/handoff";

let checks = 0;
const ok = (fn: () => void) => { fn(); checks += 1; };

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const env = {
  TAKATAK_MIMT_HANDOFF_ENABLED: "1",
  TAKATAK_MIMT_ISSUER: "https://example.supabase.co/auth/v1",
  TAKATAK_MIMT_HANDOFF_KID: "mimt-handoff-1",
  TAKATAK_MIMT_HANDOFF_KEY_PEM: pem,
  MIMT_API_URL: "https://api.mimt.ca",
};

ok(() => assert.equal(readMimtHandoffConfig({}), null));
ok(() => assert.equal(readMimtHandoffConfig({ ...env, TAKATAK_MIMT_HANDOFF_ENABLED: "0" }), null));
ok(() => assert.equal(readMimtHandoffConfig({ ...env, TAKATAK_MIMT_ISSUER: "http://insecure" }), null));
ok(() => assert.equal(readMimtHandoffConfig({ ...env, TAKATAK_MIMT_HANDOFF_KEY_PEM: "nope" }), null));
const small = generateKeyPairSync("rsa", { modulusLength: 1024 }).privateKey.export({ type: "pkcs8", format: "pem" }).toString();
ok(() => assert.equal(readMimtHandoffConfig({ ...env, TAKATAK_MIMT_HANDOFF_KEY_PEM: small }), null));

const config = readMimtHandoffConfig(env)!;
ok(() => assert.ok(config));

const jwk = mimtHandoffJwk(config);
ok(() => assert.deepEqual(Object.keys(jwk).sort(), ["alg", "e", "kid", "kty", "n", "use"]));

const now = 1_800_000_000_000;
const token = signMimtHandoffToken(config, "user_abc-123", now);
const [h, p, s] = token.split(".");
const header = JSON.parse(Buffer.from(h, "base64url").toString());
const claims = JSON.parse(Buffer.from(p, "base64url").toString());
ok(() => assert.equal(header.alg, "RS256"));
ok(() => assert.equal(header.kid, "mimt-handoff-1"));
ok(() => assert.equal(claims.iss, env.TAKATAK_MIMT_ISSUER));
ok(() => assert.equal(claims.aud, "mimt"));
ok(() => assert.equal(claims.sub, "user_abc-123"));
ok(() => assert.equal(claims.exp - claims.iat, 60));
ok(() => assert.match(claims.jti, /^[0-9a-f-]{36}$/));
const publicKey = createPublicKey({ key: jwk as never, format: "jwk" });
ok(() => assert.equal(verify("RSA-SHA256", Buffer.from(`${h}.${p}`), publicKey, Buffer.from(s, "base64url")), true));
ok(() => assert.equal(verify("RSA-SHA256", Buffer.from(`${h}.${p}x`), publicKey, Buffer.from(s, "base64url")), false));
ok(() => assert.notEqual(signMimtHandoffToken(config, "user_abc-123", now), token));
ok(() => assert.throws(() => signMimtHandoffToken(config, "bad id!", now)));

async function main() {
  let seen: { url: string; auth: string; body: Record<string, unknown> } | null = null;
  const good = (async (url: string, init: RequestInit) => {
    seen = { url, auth: (init.headers as Record<string, string>).authorization, body: JSON.parse(init.body as string) };
    return new Response(JSON.stringify({ handoff_id: "h".repeat(32), expires_at: "2026-12-04T12:00:00Z" }), { status: 201 });
  }) as unknown as typeof fetch;
  const r = await announceMimtActivation(config, { globalUserId: "u1", workspaceId: "w1", planHint: "lock" }, good, now);
  assert.deepEqual(r, { ok: true, handoffId: "h".repeat(32), expiresAt: "2026-12-04T12:00:00Z" }); checks += 1;
  assert.equal(seen!.url, "https://api.mimt.ca/v1/handoff/activations"); checks += 1;
  assert.match(seen!.auth, /^Bearer [\w-]+\.[\w-]+\.[\w-]+$/); checks += 1;
  assert.deepEqual(seen!.body, { global_user_id: "u1", workspace_id: "w1", plan_hint: "lock", locale: "fr-CA" }); checks += 1;
  const bad = (async () => new Response("{}", { status: 401 })) as unknown as typeof fetch;
  assert.deepEqual(await announceMimtActivation(config, { globalUserId: "u1", workspaceId: "w1" }, bad), { ok: false, reason: "rejected" }); checks += 1;
  const down = (async () => { throw new Error("boom"); }) as unknown as typeof fetch;
  assert.deepEqual(await announceMimtActivation(config, { globalUserId: "u1", workspaceId: "w1" }, down), { ok: false, reason: "unreachable" }); checks += 1;
  assert.deepEqual(await announceMimtActivation(config, { globalUserId: "bad id", workspaceId: "w1" }, good), { ok: false, reason: "invalid_input" }); checks += 1;
  assert.deepEqual(await announceMimtActivation(config, { globalUserId: "u1", workspaceId: "w1", planHint: "gold" as never }, good), { ok: false, reason: "invalid_input" }); checks += 1;
  console.log(`mimt-handoff: ${checks} checks passed`);
}
main();
