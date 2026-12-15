// Only after qa:tenant-isolation on a disposable database. Its deliberately
// mismatched relations must be visible to the read-only audit.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

assert.equal(process.env.AUDIT_TARGET, "ephemeral");
const script = fileURLToPath(new URL("./audit-customer-intelligence-readonly.mjs", import.meta.url));
const result = spawnSync(process.execPath, [script], { encoding: "utf8" });
assert.equal(result.status, 2, "the audit must reject the isolation fixtures");
const report = JSON.parse(result.stdout);
assert.equal(report.transactionReadOnly, true);
assert.equal(report.target, "ephemeral");
const mismatches = Object.fromEntries(report.integrity.filter(row => row.count).map(row => [row.name, row.count]));
assert.deepEqual(mismatches, {
  reservation_profile_client_mismatch: 2,
  interaction_profile_client_mismatch: 2,
  evidence_profile_client_mismatch: 2,
  profile_brand_client_mismatch: 2,
});
assert.equal(report.rls.length, 5);
assert.ok(report.rls.every(row => row.rls_enabled && row.all_policies_select_only && row.policy_count > 0));
assert.ok(report.migrationHistory.every(row => row.unresolved === 0));
assert.ok(report.migrationHistory.some(row =>
  row.migration_name === "20261007190000_customer_intelligence_foundation" && row.applied === 1));
console.log("PASS customer audit detected all eight intentional workspace mismatches");
