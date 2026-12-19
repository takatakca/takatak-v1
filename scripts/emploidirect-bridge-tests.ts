import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { membershipGrantsPermission } from "../src/lib/experiences/sc4nner-inventory-permissions";
import type { Permission } from "../src/lib/security/roles";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

assert.equal(
  membershipGrantsPermission({ role: "owner", permission: "manage_employment" }),
  true,
);
assert.equal(
  membershipGrantsPermission({ role: "admin", permission: "manage_employment" }),
  true,
);
assert.equal(
  membershipGrantsPermission({ role: "manager", permission: "manage_employment" }),
  true,
);
for (const role of ["editor", "staff", "viewer"] as const) {
  assert.equal(
    membershipGrantsPermission({ role, permission: "manage_employment" }),
    false,
    `${role} must not get employer authority by default`,
  );
}
assert.equal(
  membershipGrantsPermission({
    role: "viewer",
    customRolePermissions: ["manage_employment"] as Permission[],
    permission: "manage_employment",
  }),
  true,
  "custom role may explicitly grant EMPLOIDIRECT",
);
assert.equal(
  membershipGrantsPermission({
    role: "owner",
    deniedPermissions: ["manage_employment"],
    permission: "manage_employment",
  }),
  false,
  "explicit membership denial wins even for owner",
);

const access = read("src/lib/experiences/emploidirect-experience-access.ts");
const launch = read("src/app/api/experiences/emploidirect/launch/route.ts");
const exchange = read("src/app/api/experiences/emploidirect/exchange/route.ts");
const workspaces = read("src/app/api/experiences/emploidirect/workspaces/route.ts");
const schema = read("prisma/schema.prisma");
const migration = read(
  "prisma/migrations/20261212141500_emploidirect_manage_employment/migration.sql",
);

for (const phrase of [
  'const PRODUCT = "emploidirect"',
  'const ENTITLEMENT = "emploidirect"',
  'permission: "manage_employment"',
  "secret.length >= 32",
  'url.origin !== "https://emploidirect.ca"',
  "url.search",
  "status: \"active\"",
  'membership.client.status === "paused"',
  'membership.client.status === "archived"',
  "updateMany",
  "usedAt: null",
  "listEmploiDirectWorkspaces",
]) {
  assert.ok(access.includes(phrase), phrase);
}
assert.ok(
  access.indexOf("updateMany") < access.indexOf("resolveIdentityContext(launch.identityId)"),
  "workspace authority is recalculated after one-time code consumption",
);
assert.ok(
  !access.includes("email:"),
  "bridge payload must not export email or candidate data",
);
assert.ok(launch.includes("ensureProfileForSupabaseUser"));
assert.ok(exchange.includes("authorizeEmploiDirectExchange"));
assert.ok(workspaces.includes("authorizeEmploiDirectExchange"));
assert.ok(schema.includes("manage_employment"));
assert.ok(migration.includes("ADD VALUE IF NOT EXISTS 'manage_employment'"));

console.log("PASS: EMPLOIDIRECT master-auth bridge is tenant-scoped and fail-closed.");

// Exact-head CI anchor: EMPLOIDIRECT bridge contract.
