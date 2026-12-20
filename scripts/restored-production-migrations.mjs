import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// These files were recovered after their original production deployment.
// Only finished, non-rolled-back Prisma rows may be passed to this check.
export const restoredMigrations = [
  "20260924010000_bluesky_oauth_encrypted_store",
  "20260924030000_google_business_independent_provider",
  "20261001010000_web_site_provider",
  "20261001020000_web_site_uniqueness",
  "20261001030000_blog_provider",
  "20261001040000_blog_uniqueness",
  "20261001050000_twitch_account_uniqueness",
  "20261001060000_meta_ads_provider",
  "20261001070000_meta_ads_uniqueness",
  "20261001080000_google_ads_provider",
  "20261001090000_google_ads_uniqueness",
  "20261001100000_looker_studio_provider",
  "20261001110000_looker_studio_uniqueness",
  "20261201010000_workspace_files",
];

// Same independently reviewed baseline as the offline normalization check.
const REVIEWED_MANIFEST_SHA256 =
  "a14a32bc5c706117fa9e050f865b26885e90a9cb7cc0fe17e4e29ed27653f97b";

export function verifyRestoredHistory(migrationsRoot, appliedRows) {
  const manifest = [];
  for (const name of restoredMigrations) {
    const entries = appliedRows.filter((row) => row.migration_name === name);
    if (entries.length !== 1) {
      throw new Error("Expected one completed Prisma entry for " + name);
    }
    const file = readFileSync(join(migrationsRoot, name, "migration.sql"));
    const checksum = createHash("sha256").update(file).digest("hex");
    if (entries[0].checksum !== checksum) {
      throw new Error("Restored migration differs from the Prisma checksum: " + name);
    }
    manifest.push(name + " " + checksum);
  }
  // A matching ledger and checkout can still drift together.
  const digest = createHash("sha256").update(manifest.sort().join("\n")).digest("hex");
  if (digest !== REVIEWED_MANIFEST_SHA256) {
    throw new Error("Restored migration history differs from the reviewed manifest.");
  }
}
