import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { getPrisma, disconnectPrisma } from "../src/lib/db/prisma";
import { isPluginEnabled, readEnabledPlugins, setWorkspacePlugin, workspacePluginDestination } from "../src/lib/growth/workspace-plugins";
import type { ClientScopedAccess } from "../src/lib/security/workspace-guard";

type Seed = { clientId: string; profileId: string };

function access({ clientId, profileId }: Seed): ClientScopedAccess {
  return { mode: "client_scoped", role: "owner", activeClientId: clientId, allowedClientIds: [clientId],
    profileId, customPermissions: [], deniedPermissions: [] };
}

function change(workspace: string, enabled: boolean, plugin = "takatak_social") {
  const form = new FormData();
  form.set("workspace", workspace);
  form.set("enabled", String(enabled));
  form.set("plugin", plugin);
  return form;
}

async function run() {
  const host = new URL(process.env.DATABASE_URL ?? "").hostname;
  assert.ok(process.env.EPHEMERAL_SUPABASE === "1" && ["localhost", "127.0.0.1"].includes(host));
  const seed = JSON.parse(readFileSync(process.env.EPHEMERAL_SEED_PATH!, "utf8")) as { a: Seed; b: Seed };
  const a = access(seed.a);
  const b = access(seed.b);
  assert.notEqual(a.activeClientId, b.activeClientId);
  const db = getPrisma()!;
  const key = "takatak_social";
  const enable = change(a.activeClientId, true);
  const check = async (scope: ClientScopedAccess) => {
    const keys = await readEnabledPlugins(scope);
    assert.ok(keys, "workspace registry must be readable");
    return isPluginEnabled(keys, key);
  };
  assert.equal(await check(a), false);
  assert.equal(await check(b), false);
  assert.equal(await setWorkspacePlugin(b, enable), "workspace_changed");
  assert.equal(await setWorkspacePlugin({ ...a, role: "viewer", deniedPermissions: ["manage_integrations"] }, enable), "forbidden");
  assert.equal(await setWorkspacePlugin(a, change(a.activeClientId, true, "absent")), "invalid");
  const withConfig = change(a.activeClientId, true);
  withConfig.set("config", "{}");
  assert.equal(await setWorkspacePlugin(a, withConfig), "invalid");
  // An invalid audit actor makes the transaction roll back the plugin update.
  assert.equal(await setWorkspacePlugin({ ...a, profileId: randomUUID() }, enable), "unavailable");
  assert.equal(await check(a), false);
  assert.deepEqual(await Promise.all([setWorkspacePlugin(a, enable), setWorkspacePlugin(a, enable)]), ["saved", "saved"]);
  assert.equal(await check(a), true);
  assert.equal(await workspacePluginDestination(a, a.activeClientId, key), "/dashboard/social");
  assert.equal(await workspacePluginDestination(b, a.activeClientId, key), null);
  assert.equal(await workspacePluginDestination(b, b.activeClientId, key), null);
  assert.equal(await check(b), false);
  assert.equal(await setWorkspacePlugin(b, change(b.activeClientId, true)), "saved");
  assert.equal(await setWorkspacePlugin(a, change(a.activeClientId, false)), "saved");
  assert.equal(await check(a), false);
  assert.equal(await check(b), true);
  assert.equal(await workspacePluginDestination(a, a.activeClientId, key), null);
  const rows = await db.auditLog.findMany({ where: { clientId: a.activeClientId, entityType: "workspace_plugin", entityId: key } });
  assert.deepEqual(rows.map(row => row.action).sort(), ["plugin.disabled", "plugin.enabled"]);
  assert.ok(rows.every(row => row.profileId === a.profileId));
  const [rights] = await db.$queryRaw<{ rls: boolean; exposed: boolean }[]>`
    SELECT relrowsecurity AS rls,
      has_table_privilege('anon', oid, 'SELECT, INSERT, UPDATE, DELETE') OR
      has_table_privilege('authenticated', oid, 'SELECT, INSERT, UPDATE, DELETE') AS exposed
    FROM pg_class WHERE oid = 'public.workspace_plugins'::regclass`;
  assert.deepEqual(rights, { rls: true, exposed: false });
  console.log("Workspace plugin PostgreSQL isolation, atomic audit, retry and grants passed.");
}

run().finally(disconnectPrisma).catch(error => { console.error(error); process.exitCode = 1; });
