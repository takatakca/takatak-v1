import { createHash } from "node:crypto";

export function canonicalSql(sql) {
  return String(sql ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/--[^\n]*/g, "")
    .replace(/COMMENT\s+ON\s+(?:SCHEMA|TABLE)\s+[\s\S]*?;/gi, "")
    .replace(/\s+/g, "")
    .replace(/"/g, "")
    .toLowerCase();
}

export function normalizeHistoricalVehicleAuthority(sql) {
  return String(sql ?? "")
    .replace(
      /\s*OR\s+COALESCE\(auth\.role\(\)\s*=\s*'service_role',\s*false\);/gi,
      ";",
    )
    .replace(
      /COALESCE\(\s*rentauto\.has_role\(\s*'admin'::rentauto\.app_role\s*\)\s*,\s*false\s*\)/gi,
      "rentauto.has_role('admin'::rentauto.app_role)",
    );
}

export const reviewedWorkspaceAndPrivacyMigrations = Object.freeze({
  "20261201233500_workspace_files": "02afcc0435fdb487b4d9e669d383508798869982229387cd6c5bf979e14174d9",
  "20261208010000_r2f_privacy_rights": "4c2e6f7724cbb770e28d1b5634228b0f418c77aaaa976106ad6cc8b8b43ad648",
  // #551 tenant-scoped plugin registry. Reviewed 2026-12-20 (docs/COORDINATOR_PACK_2026-12-20.md):
  // additive, default-off, RLS on, no Data API grants. Same receipt gate as the two entries above.
  "20261208170000_workspace_plugins": "2450f324bd37e89c9107af2eec2b1e069e9ded81ce83ad58fbf737f70e75eb97",
});

export function verifyWorkspaceAndPrivacyMigrationSources(readMigration) {
  for (const [name, expected] of Object.entries(reviewedWorkspaceAndPrivacyMigrations)) {
    const actual = createHash("sha256").update(readMigration(name)).digest("hex");
    if (actual !== expected) {
      throw new Error("Workspace/R2F migration differs from the reviewed SQL: " + name);
    }
  }
}

export function requireWorkspaceAndPrivacyRestoreReceipt(pending, receipt) {
  if (!pending.some((name) => Object.hasOwn(reviewedWorkspaceAndPrivacyMigrations, name))) return;
  if (!/^https:\/\/github\.com\/takatakca\/takatak-v1\/issues\/675#issuecomment-[1-9]\d*$/.test(String(receipt ?? "").trim())) {
    throw new Error("Before applying the workspace/R2F train, provide the signed backup and isolated restore receipt from issue #675.");
  }
}
