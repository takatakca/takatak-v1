import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { resolve4, resolve6 } from "node:dns/promises";
import tls from "node:tls";

const origin = "https://lab.takatak.ca";
const timeoutMs = 15_000;

// Diagnostics are restricted to named HTTPS endpoints. Historical IPs and
// arbitrary addresses require fresh operator attestation and are not probed.
const publicRuntimeTargets = Object.freeze({
  "takatak-readiness": "https://takatak.ca/api/health/ready",
  "coolify-root": "https://coolify.takatak.ca/",
  "coolify-health": "https://coolify.takatak.ca/api/v1/health",
  "coolify-login": "https://coolify.takatak.ca/login",
});

function isPublicRuntimeTarget(label, url) {
  return Object.hasOwn(publicRuntimeTargets, label) && publicRuntimeTargets[label] === url;
}

function digest(text) {
  return createHash("sha256").update(text).digest("hex");
}

const unavailableHint = "This site is not available at the moment";
const labIdentityHints = new Set(["Open WebUI", "TAKATAK Lab", "Lab TAKATAK"]);

// Public CI logs are allowlisted evidence, not a dump of arbitrary HTML/JSON.
function publicBodyHint(body, contentType = "") {
  const normalized = body.replace(/\s+/g, " ").trim();
  if (normalized.toLowerCase().includes(unavailableHint.toLowerCase())) return unavailableHint;
  if (/^application\/json\b/i.test(contentType)) {
    try {
      if (JSON.parse(body)?.message === "Server Error") return "Server Error";
    } catch { /* unknown response: do not log it */ }
    return null;
  }
  if (!/^text\/html(?:;|$)/i.test(contentType)) return null;
  const title = normalized.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1]?.trim();
  const h1 = normalized.match(/<h1[^>]*>([^<]{1,200})<\/h1>/i)?.[1]?.trim();
  return [title, h1].find((value) => labIdentityHints.has(value)) ?? null;
}

function isLoginRedirect(location, expectedOrigin) {
  if (!location) return false;
  try {
    const destination = new URL(location, expectedOrigin);
    return !destination.username && !destination.password &&
      destination.origin === expectedOrigin &&
      /^\/(?:auth|login|signin)\/?$/.test(destination.pathname);
  } catch {
    return false;
  }
}

function rootReady(root) {
  if (root.error) return false;
  if (root.status === 200) {
    return /^text\/html(?:;|$)/i.test(root.headers["content-type"] ?? "") &&
      labIdentityHints.has(root.bodyHint);
  }
  return [301, 302, 303, 307, 308].includes(root.status) && root.loginRedirect === true;
}

function modelsProtected(status) { return status === 401 || status === 403; }

function pickedHeaders(headers) {
  const names = ["content-type", "server", "x-frame-options", "cache-control"];
  const selected = Object.fromEntries(
    names.map((name) => [name, headers.get(name)]).filter(([, value]) => value !== null),
  );
  // No Location query/fragment or CSP nonce/script-src in public logs.
  const csp = headers.get("content-security-policy");
  const frameAncestors = csp?.split(";").map((directive) => directive.trim())
    .find((directive) => /^frame-ancestors(?:\s|$)/i.test(directive));
  if (frameAncestors) selected["frame-ancestors"] = frameAncestors;
  return selected;
}

function safeError(error) {
  return error?.name === "TimeoutError" || error?.name === "AbortError"
    ? "request timed out or aborted" : "network or response read failed";
}

async function probe(path, fetchImpl = fetch, log = console.log) {
  const url = new URL(path, origin);
  const started = Date.now();
  const result = {
    path, status: 0, elapsedMs: 0, bytes: null, sha256: null,
    headers: {}, bodyHint: null, loginRedirect: false, error: null,
  };
  try {
    const response = await fetchImpl(url, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: {
        Accept: path === "/health" || path === "/api/models" ? "application/json, text/plain;q=0.9, */*;q=0.1" : "text/html, */*;q=0.1",
        "User-Agent": "TAKATAK-Lab-Public-Probe/1.0",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    result.status = response.status;
    result.headers = pickedHeaders(response.headers);
    result.loginRedirect = path === "/" && isLoginRedirect(response.headers.get("location"), origin);
    // A status code is sufficient for the anonymous authorization check.
    // Never read, hash, count, or print an unexpectedly public model catalogue.
    if (path === "/api/models") {
      await response.body?.cancel().catch(() => {});
    } else {
      const body = await response.text();
      result.bytes = Buffer.byteLength(body);
      result.sha256 = digest(body);
      result.bodyHint = publicBodyHint(body, response.headers.get("content-type") ?? "");
      if (path === "/health" && response.status === 200) {
        try {
          const status = JSON.parse(body)?.status;
          result.healthStatus = typeof status === "boolean" ? status : null;
        } catch { result.healthStatus = null; }
      }
    }
  } catch (error) {
    // A failed root/health request must not prevent the remaining probes.
    result.error = safeError(error);
  }
  result.elapsedMs = Date.now() - started;
  log(JSON.stringify(result));
  return result;
}

// Deterministic fixtures only: no network, secrets, real catalogue or providers.
async function selfTest() {
  let count = 0;
  const check = (actual, expected) => { assert.equal(actual, expected); count++; };
  const html = {"content-type": "text/html; charset=utf-8"};
  check(rootReady({status:200,headers:html,bodyHint:"Open WebUI"}),true);
  check(rootReady({status:200,headers:html,bodyHint:"TAKATAK Lab"}),true);
  check(rootReady({status:200,headers:html,bodyHint:"Lab TAKATAK"}),true);
  check(rootReady({status:200,headers:html,bodyHint:null}),false);
  check(rootReady({status:200,headers:html,bodyHint:"Unrelated site"}),false);
  check(rootReady({status:200,headers:html,bodyHint:unavailableHint}),false);
  check(rootReady({status:200,headers:{"content-type":"application/json"},bodyHint:"Open WebUI"}),false);
  check(rootReady({status:404,headers:{},loginRedirect:true}),false);
  check(rootReady({status:503,headers:{},loginRedirect:true}),false);
  check(rootReady({status:302,headers:{},loginRedirect:true}),true);
  check(rootReady({status:302,headers:{},loginRedirect:false}),false);
  check(rootReady({status:302,headers:{},loginRedirect:true,error:"network failure"}),false);
  check(isLoginRedirect("/auth?next=%2F",origin),true);
  check(isLoginRedirect("https://lab.takatak.ca/login#fixture",origin),true);
  check(isLoginRedirect("https://example.com/auth",origin),false);
  check(isLoginRedirect("/missing",origin),false);
  check(isLoginRedirect("https://fixture@lab.takatak.ca/login",origin),false);
  check(publicBodyHint("<title>Open WebUI</title><h1>Welcome</h1>","text/html"),"Open WebUI");
  check(publicBodyHint("<title>Open WebUI</title><h1>"+unavailableHint+"</h1>","text/html"),unavailableHint);
  check(publicBodyHint("<title>private-fixture</title>","text/html"),null);
  check(publicBodyHint('{"status":"private-fixture"}',"application/json"),null);
  check(publicBodyHint('{"message":"Server Error","detail":"private-fixture"}',"application/json"),"Server Error");
  check(modelsProtected(401),true);
  check(modelsProtected(403),true);
  check(modelsProtected(200),false);
  check(modelsProtected(503),false);
  const headers = pickedHeaders(new Headers({
    location: "/auth?code=private-fixture#private-fragment",
    "content-security-policy": "script-src 'nonce-private-fixture'; frame-ancestors 'self'",
  }));
  check("location" in headers,false);
  check(headers["frame-ancestors"],"frame-ancestors 'self'");
  check(JSON.stringify(headers).includes("private-fixture"),false);
  const logs = [];
  const log = (line) => logs.push(line);
  const failed = await probe("/", async () => { throw new Error("private-fixture"); }, log);
  check(failed.status,0);
  check(failed.error,"network or response read failed");
  const healthy = await probe("/health", async () => new Response('{"status":true}',{headers:{"content-type":"application/json"}}),log);
  check(healthy.healthStatus,true);
  const malformed = await probe("/health", async () => new Response('{"status":"private-fixture"}',{headers:{"content-type":"application/json"}}),log);
  check(malformed.healthStatus,null);
  let read = false;
  const model = await probe("/api/models", async () => ({
    status:200, headers:new Headers({"content-type":"application/json"}),
    body:{cancel:async()=>{}}, text:async()=>{read=true;return "private-fixture";},
  }),log);
  check(read,false);
  check(model.status,200);
  check(model.bytes,null);
  check(model.sha256,null);
  check(model.bodyHint,null);
  const redirect = await probe("/",async()=>new Response(null,{status:302,headers:{location:"/login?code=private-fixture#private-fragment"}}),log);
  check(rootReady(redirect),true);
  check(logs.join("\n").includes("private-fixture"),false);
  for (const [label, url] of Object.entries(publicRuntimeTargets)) {
    check(isPublicRuntimeTarget(label, url), true);
  }
  for (const [label, url] of [
    ["unknown", publicRuntimeTargets["coolify-root"]],
    ["coolify-root", publicRuntimeTargets["coolify-health"]],
    ["coolify-root", "http://coolify.takatak.ca/"],
    ["coolify-root", "https://127.0.0.1:8000/"],
    ["coolify-root", "https://coolify.takatak.ca/?fixture=1"],
    ["coolify-root", "https://coolify.takatak.ca/#fixture"],
    ["coolify-root", "https://fixture@coolify.takatak.ca/"],
    ["toString", "https://coolify.takatak.ca/"],
  ]) {
    check(isPublicRuntimeTarget(label, url), false);
  }
  let unexpectedFetch = false;
  await assert.rejects(probeAbsolute("coolify-root", "http://127.0.0.1:8000/", async () => {
    unexpectedFetch = true;
    return new Response(null);
  }), /Unapproved public runtime probe target/);
  count++;
  check(unexpectedFetch, false);
  console.log("Lab readiness predicates: "+count+"/"+count+" passed");
}

async function resolvePublicHost(host) {
  const [v4, v6] = await Promise.allSettled([resolve4(host), resolve6(host)]);
  const result = {
    host,
    a: v4.status === "fulfilled" ? v4.value : [],
    aaaa: v6.status === "fulfilled" ? v6.value : [],
    errors: [
      v4.status === "rejected" ? `A: ${v4.reason?.code || v4.reason?.message || String(v4.reason)}` : null,
      v6.status === "rejected" ? `AAAA: ${v6.reason?.code || v6.reason?.message || String(v6.reason)}` : null,
    ].filter(Boolean),
  };
  console.log(JSON.stringify({ dns: result }));
  return result;
}

function probeTls(host) {
  return new Promise((resolve) => {
    const started = Date.now();
    const socket = tls.connect({
      host,
      port: 443,
      servername: host,
      rejectUnauthorized: true,
    });
    const finish = (payload) => {
      socket.destroy();
      const result = { host, elapsedMs: Date.now() - started, ...payload };
      console.log(JSON.stringify({ tls: result }));
      resolve(result);
    };
    socket.setTimeout(10_000, () => finish({ ok: false, error: "timeout" }));
    socket.once("secureConnect", () => {
      const cert = socket.getPeerCertificate();
      finish({
        ok: true,
        authorized: socket.authorized,
        authorizationError: socket.authorizationError ?? null,
        protocol: socket.getProtocol(),
        subjectCN: cert?.subject?.CN ?? null,
        issuerCN: cert?.issuer?.CN ?? null,
        validFrom: cert?.valid_from ?? null,
        validTo: cert?.valid_to ?? null,
      });
    });
    socket.once("error", (error) => finish({ ok: false, error: `${error.name}: ${error.message}` }));
  });
}

async function probeAbsolute(label, url, fetchImpl = fetch) {
  if (!isPublicRuntimeTarget(label, url)) {
    throw new Error("Unapproved public runtime probe target");
  }
  const started = Date.now();
  try {
    const response = await fetchImpl(url, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: {
        Accept: "application/json, text/html;q=0.9, text/plain;q=0.8, */*;q=0.1",
        "User-Agent": "TAKATAK-Public-Runtime-Probe/1.0",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = await response.text();
    const result = {
      label,
      url,
      status: response.status,
      elapsedMs: Date.now() - started,
      bytes: Buffer.byteLength(body),
      sha256: digest(body),
      headers: pickedHeaders(response.headers),
      bodyHint: publicBodyHint(body, response.headers.get("content-type") ?? ""),
      error: null,
    };
    console.log(JSON.stringify(result));
    return result;
  } catch (error) {
    const result = {
      label,
      url,
      status: 0,
      elapsedMs: Date.now() - started,
      bytes: 0,
      sha256: null,
      headers: {},
      error: safeError(error),
    };
    console.log(JSON.stringify(result));
    return result;
  }
}

await selfTest();
if (process.argv.includes("--self-test")) process.exit(0);

const hosts = ["takatak.ca", "lab.takatak.ca", "coolify.takatak.ca"];
const dns = await Promise.all(hosts.map(resolvePublicHost));
const tlsState = await Promise.all(hosts.map(probeTls));

const root = await probe("/");
const health = await probe("/health");
const models = await probe("/api/models");
const takatakReady = await probeAbsolute("takatak-readiness", publicRuntimeTargets["takatak-readiness"]);
const coolifyRoot = await probeAbsolute("coolify-root", publicRuntimeTargets["coolify-root"]);
const coolifyHealth = await probeAbsolute("coolify-health", publicRuntimeTargets["coolify-health"]);
const coolifyLogin = await probeAbsolute("coolify-login", publicRuntimeTargets["coolify-login"]);

const rootAlive = rootReady(root);
const healthHealthy = !health.error && health.status === 200 && health.healthStatus === true;
const modelsAlive = [200, 401, 403].includes(models.status);
const modelsAuthRequired = modelsProtected(models.status);

console.log(
  JSON.stringify({
    summary: {
      rootAlive,
      healthHealthy,
      modelsAlive,
      modelsAuthRequired,
      framing: {
        xFrameOptions: root.headers["x-frame-options"] ?? null,
        frameAncestors: root.headers["frame-ancestors"] ?? null,
      },
      publicRuntime: {
        takatakReadiness: takatakReady.status,
        coolifyRoot: coolifyRoot.status,
        coolifyHealth: coolifyHealth.status,
        coolifyLogin: coolifyLogin.status,
        dns,
        tls: tlsState,
      },
    },
  }),
);

if (!rootAlive) {
  throw new Error(`Lab root is not publicly reachable: HTTP ${root.status}`);
}
if (!healthHealthy) {
  throw new Error(
    `Lab health is not healthy: HTTP ${health.status}, status=${String(health.healthStatus)}`,
  );
}
if (!modelsAlive || !modelsAuthRequired) {
  throw new Error(`Lab models endpoint did not require anonymous authentication: HTTP ${models.status}`);
}
