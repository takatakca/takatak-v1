import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { GET as getLiveness } from "../src/app/api/health/live/route";
import { resolve } from "node:path";

import {
  isRuntimeReady,
  type RequiredReadinessState,
} from "../src/lib/ops/runtime-readiness";

const states: RequiredReadinessState[] = [
  "ok",
  "unavailable",
  "not_configured",
];

for (const database of states) {
  for (const supabase of states) {
    assert.equal(
      isRuntimeReady({ database, supabase }),
      database === "ok" && supabase === "ok",
      `database=${database}, supabase=${supabase} must fail closed`,
    );
  }
}

const route = readFileSync(
  resolve(process.cwd(), "src/app/api/health/ready/route.ts"),
  "utf8",
);
const dockerCheck = readFileSync(
  resolve(process.cwd(), "scripts/container-healthcheck.cjs"),
  "utf8",
);
assert.match(route, /isRuntimeReady\(\{ database, supabase \}\)/);
assert.match(route, /\{ status: ok \? 200 : 503 \}/);
assert.match(route, /"Cache-Control", "no-store"/);
// Readiness (database + Supabase, fail closed) lives on /api/health/ready for
// external monitors. The container HEALTHCHECK is liveness-only so a dependency
// slowdown cannot get the container pulled from routing.
const dockerCheckCode = dockerCheck
  .split("\n")
  .filter((line) => !line.trim().startsWith("//"))
  .join("\n");
assert.match(dockerCheckCode, /\/api\/health\/live`/);
assert.match(dockerCheckCode, /data\?\.alive !== true/);
assert.doesNotMatch(dockerCheckCode, /health\/ready/);
assert.doesNotMatch(dockerCheckCode, /checks\?\.(database|supabase)/);

async function verifyLivenessIntegration() {
  const previousDetails = process.env.HEALTH_DETAILS_ENABLED;
  process.env.HEALTH_DETAILS_ENABLED = "true";
  const requests: string[] = [];
  let mode: "healthy" | "not-alive" | "unavailable" | "malformed" = "healthy";
  const server = createServer(async (request, response) => {
    requests.push(request.url ?? "");
    if (request.url !== "/api/health/live") {
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ ok: false, checks: { database: "unavailable", supabase: "unavailable" } }));
      return;
    }
    if (mode === "healthy") {
      const live = getLiveness();
      response.writeHead(live.status, Object.fromEntries(live.headers.entries()));
      response.end(await live.text());
      return;
    }
    response.writeHead(mode === "unavailable" ? 503 : 200, { "Content-Type": "application/json" });
    response.end(mode === "malformed" ? "not-json" : JSON.stringify({ alive: mode === "unavailable" }));
  });
  try {
    await new Promise<void>((resolveListen, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolveListen);
    });
    const port = (server.address() as AddressInfo).port;
    const ready = await fetch("http://127.0.0.1:" + port + "/api/health/ready");
    assert.equal(ready.status, 503);
    await ready.text();
    const runCheck = () => new Promise<number>((resolveExit, reject) => {
      execFile(process.execPath, [resolve(process.cwd(), "scripts/container-healthcheck.cjs")],
        { env: { NODE_ENV: "production", PATH: process.env.PATH, PORT: String(port), HEALTH_DETAILS_ENABLED: "true" }, timeout: 8000 },
        (error) => {
          if (!error) resolveExit(0);
          else if (typeof error.code === "number") resolveExit(error.code);
          else reject(error);
        });
    });
    assert.equal(await runCheck(), 0, "liveness survives simulated dependency failure");
    mode = "not-alive";
    assert.equal(await runCheck(), 1);
    mode = "unavailable";
    assert.equal(await runCheck(), 1);
    mode = "malformed";
    assert.equal(await runCheck(), 1);
    assert.deepEqual(requests, ["/api/health/ready", ...Array(4).fill("/api/health/live")]);
    const live = getLiveness();
    assert.equal(live.status, 200);
    assert.equal(live.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await live.json(), { alive: true });
    console.log("PASS 9 readiness combinations and 4 subprocess HTTP liveness cases (simulated dependency outage)");
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolveClose) => server.close(() => resolveClose()));
    if (previousDetails === undefined) delete process.env.HEALTH_DETAILS_ENABLED;
    else process.env.HEALTH_DETAILS_ENABLED = previousDetails;
  }
}

verifyLivenessIntegration().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
