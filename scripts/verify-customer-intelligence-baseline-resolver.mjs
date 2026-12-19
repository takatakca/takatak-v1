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
  'await reference.query("create role authenticated nologin");',
  "manage_employment already exists before baseline reconciliation",
  "EMPLOIDIRECT enum migration already has a history row",
  '"resolve", "--applied", TARGET',
]) assert.ok(resolver.includes(phrase), phrase);

assert.ok(!resolver.includes("do $ begin"), "reference role bootstrap must use a valid standalone SQL statement");
assert.ok(!resolver.includes('"deploy"'), "resolver must never invoke prisma migrate deploy");
assert.ok(!resolver.includes("alter type"), "resolver must not apply the EMPLOIDIRECT enum");
assert.ok(workflow.includes("BASELINE_REFERENCE_DATABASE_URL"));
assert.ok(workflow.includes("TAKATAK_PRODUCTION_DATABASE_URL"));
assert.ok(workflow.includes("postgres:16"));
assert.ok(!workflow.includes("workflow_dispatch"), "one-shot baseline must not expose an unguarded manual dispatch");
console.log("customer intelligence baseline resolver safeguards: PASS");
