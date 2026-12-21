import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { restoredMigrations, verifyRestoredHistory } from "./restored-production-migrations.mjs";

import {
  canonicalSql,
  normalizeHistoricalVehicleAuthority,
  reviewedWorkspaceAndPrivacyMigrations,
  requireWorkspaceAndPrivacyRestoreReceipt,
  verifyWorkspaceAndPrivacyMigrationSources,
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
// Pin the reviewed names and raw SQL bytes independently of the synthetic ledger.
// Deriving both sides from the checkout would let an edited historical file pass CI.
const manifest = applied.map(({ migration_name, checksum }) => migration_name + " " + checksum).sort().join("\n");
assert.equal(
  createHash("sha256").update(manifest).digest("hex"),
  "a14a32bc5c706117fa9e050f865b26885e90a9cb7cc0fe17e4e29ed27653f97b",
  "Restored migration manifest changed. Review the original SQL and completed Prisma entries.",
);
const files = applied.find((row) => row.migration_name === "20261201010000_workspace_files");
assert.equal(files?.checksum, "2e2a92dc5b3fbefd480918ffe6e1c601143789e6b034e0978b83252f7523863d");
verifyRestoredHistory(root, applied);
for (const entry of applied) {
  const missing = applied.filter((row) => row !== entry);
  assert.throws(() => verifyRestoredHistory(root, missing), /one completed Prisma entry/);
  assert.throws(() => verifyRestoredHistory(root, [...applied, entry]), /one completed Prisma entry/);
  const mismatch = applied.map((row) => row === entry ? { ...row, checksum: "0".repeat(64) } : row);
  assert.throws(() => verifyRestoredHistory(root, mismatch), /differs from the Prisma checksum/);
}
assert.throws(() => verifyRestoredHistory(join(root, "missing"), applied), { code: "ENOENT" });

// A consistent but unreviewed SQL/ledger pair must also fail at runtime.
const scratch = mkdtempSync(join(tmpdir(), "restored-history-"));
try {
  const drifted = applied.map(({ migration_name: name }, index) => {
    const bytes = readFileSync(join(root, name, "migration.sql"));
    const sql = index === 0 ? Buffer.concat([bytes, Buffer.from("\n-- fixture\n")]) : bytes;
    mkdirSync(join(scratch, name));
    writeFileSync(join(scratch, name, "migration.sql"), sql);
    return { migration_name: name, checksum: createHash("sha256").update(sql).digest("hex") };
  });
  assert.throws(() => verifyRestoredHistory(scratch, drifted), /reviewed manifest/);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

const workspaceAndPrivacy = [
  "20261201233500_workspace_files",
  "20261208010000_r2f_privacy_rights",
  "20261208170000_workspace_plugins",
];
assert.deepEqual(Object.keys(reviewedWorkspaceAndPrivacyMigrations), workspaceAndPrivacy);
const readMigration = (name) => readFileSync(join(root, name, "migration.sql"));
verifyWorkspaceAndPrivacyMigrationSources(readMigration);
for (const modified of workspaceAndPrivacy) {
  assert.throws(
    () => verifyWorkspaceAndPrivacyMigrationSources((name) => (
      name === modified ? Buffer.concat([readMigration(name), Buffer.from("\n-- changed\n")]) : readMigration(name)
    )),
    /differs from the reviewed SQL/,
  );
  assert.throws(() => requireWorkspaceAndPrivacyRestoreReceipt([modified], ""), /signed backup and isolated restore receipt/);
  assert.throws(
    () => requireWorkspaceAndPrivacyRestoreReceipt([modified], "https://github.com/takatakca/another-repo/issues/675#issuecomment-1"),
    /signed backup and isolated restore receipt/,
  );
}
requireWorkspaceAndPrivacyRestoreReceipt(workspaceAndPrivacy, "https://github.com/takatakca/takatak-v1/issues/675#issuecomment-1");
requireWorkspaceAndPrivacyRestoreReceipt(["20261212141500_emploidirect_manage_employment"], "");
const reconcile = readFileSync(new URL("./reconcile-production-migrations.mjs", import.meta.url), "utf8");
const receiptCheck = reconcile.indexOf("    requireWorkspaceAndPrivacyRestoreReceipt(");
const auditExit = reconcile.indexOf('if (mode === "audit") {');
assert.ok(auditExit >= 0 && receiptCheck > auditExit);
assert.ok(receiptCheck < reconcile.indexOf('    runPrisma(["resolve", "--applied", migration]'));
console.log("verify-production-migration-normalization: all checks passed");
