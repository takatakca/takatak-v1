import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { restoredMigrations, verifyRestoredHistory } from "./restored-production-migrations.mjs";

import {
  canonicalSql,
  normalizeHistoricalVehicleAuthority,
} from "./production-migration-normalization.mjs";

const currentAuthority = `
v_is_admin := COALESCE(
  rentauto.has_role('admin'::rentauto.app_role),
  false
)
  OR COALESCE(auth.role() = 'service_role', false);
`;

const historicalAuthority = `
v_is_admin := rentauto.has_role('admin'::rentauto.app_role);
`;

assert.equal(
  canonicalSql(normalizeHistoricalVehicleAuthority(currentAuthority)),
  canonicalSql(historicalAuthority),
);

assert.equal(
  canonicalSql('-- comment\nSELECT "Example";'),
  "selectexample;",
);

const root = join(process.cwd(), "prisma", "migrations");
const applied = restoredMigrations.map((name) => ({
  migration_name: name,
  checksum: createHash("sha256").update(readFileSync(join(root, name, "migration.sql"))).digest("hex"),
}));
assert.equal(new Set(restoredMigrations).size, 14);
const files = applied.find((row) => row.migration_name === "20261201010000_workspace_files");
assert.equal(files?.checksum, "2e2a92dc5b3fbefd480918ffe6e1c601143789e6b034e0978b83252f7523863d");
verifyRestoredHistory(root, applied);
assert.throws(() => verifyRestoredHistory(root, applied.slice(1)), /one completed Prisma entry/);
assert.throws(() => verifyRestoredHistory(root, [...applied, files]), /one completed Prisma entry/);
const mismatch = applied.map((row) => row === files ? { ...row, checksum: "0".repeat(64) } : row);
assert.throws(() => verifyRestoredHistory(root, mismatch), /differs from the Prisma checksum/);
assert.throws(() => verifyRestoredHistory(join(root, "missing"), applied), { code: "ENOENT" });

console.log("verify-production-migration-normalization: all checks passed");
