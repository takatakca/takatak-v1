import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const resolver = readFileSync(new URL("./resolve-customer-intelligence-baseline.mjs", import.meta.url), "utf8");
const workflow = readFileSync(new URL("../.github/workflows/resolve-customer-intelligence-baseline.yml", import.meta.url), "utf8");

for (const phrase of [
  "20261007190000_customer_intelligence_foundation",
  "20261212141500_emploidirect_manage_employment",
  "fingerprint differs",
  "Expected exactly one unresolved failed baseline attempt",
  "applied_steps_count",
  "42P07",
  "manage_employment already exists before baseline reconciliation",
  "EMPLOIDIRECT enum migration already has a history row",
  '"resolve", "--applied", TARGET',
]) assert.ok(resolver.includes(phrase), phrase);

// A duplicate completed attempt is ambiguous, both before and after resolution.
const duplicates = resolver.indexOf("if (applied.length > 1) fail(");
const alreadyApplied = resolver.indexOf("if (applied.length === 1)");
assert.ok(duplicates >= 0 && duplicates < alreadyApplied, "reject duplicates before reporting success");
assert.ok(
  resolver.includes("Number(post.rows[0]?.applied_count) !== 1 || Number(post.rows[0]?.unresolved_count) !== 0"),
  "post-resolution history must have exactly one completed entry and no unresolved entries",
);

// Keep the DO block delimited and terminated. A single dollar sign is not a SQL quote.
const roleSetup = resolver.match(/await reference\.query\("(do [^"\n]*create role authenticated nologin[^"\n]*)"\);/i);
assert.ok(roleSetup, "reference role SQL must exist");
assert.match(
  roleSetup[1],
  /^do (\$[a-z_][a-z_0-9]*\$) begin create role authenticated nologin; exception when duplicate_object then null; end; \1;$/i,
  "reference role setup must be a complete dollar-quoted PostgreSQL DO block",
);

assert.ok(!resolver.includes('"deploy"'), "resolver must never invoke prisma migrate deploy");
assert.ok(!resolver.includes("alter type"), "resolver must not apply the EMPLOIDIRECT enum");
assert.ok(workflow.includes("BASELINE_REFERENCE_DATABASE_URL"));
assert.ok(workflow.includes("TAKATAK_PRODUCTION_DATABASE_URL"));
assert.ok(workflow.includes("postgres:16"));
assert.ok(!workflow.includes("workflow_dispatch"), "one-shot baseline must not expose an unguarded manual dispatch");
console.log("customer intelligence baseline resolver safeguards: PASS");
