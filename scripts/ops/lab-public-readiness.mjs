import { createHash } from "node:crypto";

const origin = "https://lab.takatak.ca";
const timeoutMs = 15_000;

function digest(text) {
  return createHash("sha256").update(text).digest("hex");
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
  };

  if (path === "/health" && response.status === 200) {
    try {
      const json = JSON.parse(body);
      result.healthStatus = json?.status ?? null;
    } catch {
      result.healthStatus = "invalid_json";
    }
  }

  if (path === "/api/models" && response.status === 200) {
    try {
      const json = JSON.parse(body);
      result.modelsCount = Array.isArray(json?.data)
        ? json.data.length
        : Array.isArray(json)
          ? json.length
          : null;
    } catch {
      result.modelsCount = "invalid_json";
    }
  }

  console.log(JSON.stringify(result));
  return result;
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

const root = await probe("/");
const health = await probe("/health");
const models = await probe("/api/models");
const takatakReady = await probeAbsolute("takatak-readiness", "https://takatak.ca/api/health/ready");
const coolifyHealth = await probeAbsolute("coolify-health", "https://coolify.takatak.ca/api/v1/health");
const coolifyLogin = await probeAbsolute("coolify-login", "https://coolify.takatak.ca/login");

const rootAlive = root.status >= 200 && root.status < 500;
const healthHealthy = health.status === 200 && health.healthStatus === true;
const modelsAlive = [200, 401, 403].includes(models.status);

console.log(
  JSON.stringify({
    summary: {
      rootAlive,
      healthHealthy,
      modelsAlive,
      framing: {
        xFrameOptions: root.headers["x-frame-options"] ?? null,
        contentSecurityPolicy: root.headers["content-security-policy"] ?? null,
      },
      publicRuntime: {
        takatakReadiness: takatakReady.status,
        coolifyHealth: coolifyHealth.status,
        coolifyLogin: coolifyLogin.status,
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
if (!modelsAlive) {
  throw new Error(`Lab models endpoint is not alive/protected: HTTP ${models.status}`);
}
