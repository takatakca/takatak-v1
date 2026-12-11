import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
assert.match(dockerCheckCode, /\/api\/health`/);
assert.match(dockerCheckCode, /data\?\.alive !== true/);
assert.doesNotMatch(dockerCheckCode, /health\/ready/);
assert.doesNotMatch(dockerCheckCode, /checks\?\.(database|supabase)/);

console.log("PASS 9 strict database/Auth readiness combinations and Coolify liveness-only container contract");
