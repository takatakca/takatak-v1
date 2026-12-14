import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { resolve4, resolve6 } from "node:dns/promises";
import tls from "node:tls";

const origin = "https://lab.takatak.ca";
const timeoutMs = 15_000;

function digest(text) {
  return createHash("sha256").update(text).digest("hex");
}

function publicBodyHint(body, contentType = "") {
  const normalized = body.replace(/\s+/g, " ").trim();
  if (!normalized) return null;
  if (/application\/json|text\/plain/i.test(contentType)) {
    return normalized.slice(0, 240);
  }
  const title = normalized.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1];
  const h1 = normalized.match(/<h1[^>]*>([^<]{1,200})<\/h1>/i)?.[1];
  return (h1 || title || null)?.trim() ?? null;
}

function rootReady(root, expectedOrigin) {
  if (root.status === 200) {
    return /^text\/html(?:;|$)/i.test(root.headers["content-type"] ?? "") &&
      !/this site is not available at the moment/i.test(root.bodyHint ?? "");
  }
  if (![301,302,303,307,308].includes(root.status) || !root.headers.location) return false;
  try {
    const destination = new URL(root.headers.location, expectedOrigin);
    return destination.origin === expectedOrigin && /^\/(?:auth|login|signin)\/?$/.test(destination.pathname);
  } catch {
    return false;
  }
}
function modelsProtected(status) { return status === 401 || status === 403; }
function probeBodyHint(path, body, contentType) { return path === "/api/models" ? null : publicBodyHint(body, contentType); }

// Local, deterministic assertions before public GETs. No network or provider calls.
function selfTest() {
  const base = "https://lab.takatak.ca";
  assert.equal(rootReady({status:200,headers:{"content-type":"text/html; charset=utf-8"},bodyHint:"Open WebUI"},base),true);
  assert.equal(rootReady({status:200,headers:{"content-type":"text/html"},bodyHint:"This site is not available at the moment"},base),false);
  assert.equal(rootReady({status:200,headers:{"content-type":"application/json"}},base),false);
  assert.equal(rootReady({status:404,headers:{}},base),false);
  assert.equal(rootReady({status:503,headers:{}},base),false);
  assert.equal(rootReady({status:302,headers:{location:"/auth?next=%2F"}},base),true);
  assert.equal(rootReady({status:302,headers:{location:"https://example.com/auth"}},base),false);
  assert.equal(rootReady({status:302,headers:{location:"/missing"}},base),false);
  assert.equal(modelsProtected(401),true);
  assert.equal(modelsProtected(403),true);
  assert.equal(modelsProtected(200),false);
  assert.equal(modelsProtected(503),false);
  assert.equal(probeBodyHint("/api/models","test-private-model","application/json"),null);
  console.log("Lab readiness predicates: 13/13 passed");
}

function pickedHeaders(headers) {
  const names = [
    "content-type",
    "location",
    "server",
    "x-frame-options",
    "content-security-policy",
    "cache-control",
  ];
  return Object.fromEntries(
    names
      .map((name) => [name, headers.get(name)])
      .filter(([, value]) => value !== null),
  );
}

async function probe(path) {
  const url = new URL(path, origin);
  const started = Date.now();
  const response = await fetch(url, {
    method: "GET",
    redirect: "manual",
    cache: "no-store",
    headers: {
      Accept: path === "/health" || path === "/api/models" ? "application/json, text/plain;q=0.9, */*;q=0.1" : "text/html, */*;q=0.1",
      "User-Agent": "TAKATAK-Lab-Public-Probe/1.0",
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = await response.text();
  const result = {
    path,
    status: response.status,
    elapsedMs: Date.now() - started,
    bytes: Buffer.byteLength(body),
    sha256: digest(body),
    headers: pickedHeaders(response.headers),
    bodyHint: probeBodyHint(path, body, response.headers.get("content-type") ?? ""),
  };

  if (path === "/health" && response.status === 200) {
    try {
      const json = JSON.parse(body);
      result.healthStatus = json?.status ?? null;
    } catch {
      result.healthStatus = "invalid_json";
    }
  }

  console.log(JSON.stringify(result));
  return result;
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

async function probeAbsolute(label, url) {
  const started = Date.now();
  try {
    const response = await fetch(url, {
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
      error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    };
    console.log(JSON.stringify(result));
    return result;
  }
}

selfTest();
if (process.argv.includes("--self-test")) process.exit(0);

const hosts = ["takatak.ca", "lab.takatak.ca", "coolify.takatak.ca"];
const dns = await Promise.all(hosts.map(resolvePublicHost));
const tlsState = await Promise.all(hosts.map(probeTls));

const root = await probe("/");
const health = await probe("/health");
const models = await probe("/api/models");
const takatakReady = await probeAbsolute("takatak-readiness", "https://takatak.ca/api/health/ready");
const coolifyRoot = await probeAbsolute("coolify-root", "https://coolify.takatak.ca/");
const coolifyHealth = await probeAbsolute("coolify-health", "https://coolify.takatak.ca/api/v1/health");
const coolifyLogin = await probeAbsolute("coolify-login", "https://coolify.takatak.ca/login");
const coolifyDirectHistorical = await probeAbsolute("coolify-direct-209-port8000", "http://209.145.49.63:8000/");
const coolifyDirectProduction = await probeAbsolute("coolify-direct-31-port8000", "http://31.220.96.134:8000/");

const rootAlive = rootReady(root, origin);
const healthHealthy = health.status === 200 && health.healthStatus === true;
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
        contentSecurityPolicy: root.headers["content-security-policy"] ?? null,
      },
      publicRuntime: {
        takatakReadiness: takatakReady.status,
        coolifyRoot: coolifyRoot.status,
        coolifyHealth: coolifyHealth.status,
        coolifyLogin: coolifyLogin.status,
        coolifyDirect209Port8000: coolifyDirectHistorical.status,
        coolifyDirect31Port8000: coolifyDirectProduction.status,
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
