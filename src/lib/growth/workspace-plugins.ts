import "server-only";

import { getPrisma } from "@/lib/db/prisma";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import type { TenantAccess } from "@/lib/security/tenant-access";
import { getConnectorStatusMap } from "./status";

export async function readEnabledPlugins(access: TenantAccess): Promise<Set<string> | null> {
  if (access.mode !== "client_scoped" || !hasEffectivePermission(access, "view_dashboard")) return null;
  const db = getPrisma();
  if (!db) return null;
  try {
    const rows = await db.workspacePlugin.findMany({
      where: { clientId: access.activeClientId, enabled: true },
      select: { pluginKey: true },
    });
    return new Set(rows.map(row => row.pluginKey));
  } catch {
    // The catalog remains readable before migration or during a database outage.
    return null;
  }
}

export function isPluginEnabled(enabledKeys: ReadonlySet<string> | null, key: string) {
  return enabledKeys?.has(key) === true;
}

/** Resolve only catalog destinations that are enabled in the current server-selected workspace. */
export async function workspacePluginDestination(access: TenantAccess, workspace: string | null, key: string) {
  if (access.mode !== "client_scoped" || workspace !== access.activeClientId) return null;
  const plugin = getConnectorStatusMap().get(key);
  if (!plugin?.managedIn || (plugin.state !== "built_in" && plugin.state !== "configured_untested")) return null;
  return isPluginEnabled(await readEnabledPlugins(access), key) ? plugin.managedIn : null;
}

export async function setWorkspacePlugin(access: TenantAccess, form: FormData) {
  if (access.mode !== "client_scoped" || !hasEffectivePermission(access, "manage_integrations")) return "forbidden";
  // Reject stale forms if the user switched workspaces in another tab.
  const clientId = access.activeClientId;
  if (form.get("workspace") !== clientId) return "workspace_changed";
  const key = form.get("plugin");
  const desired = form.get("enabled");
  if (typeof key !== "string" || (desired !== "true" && desired !== "false") || form.has("config")) return "invalid";
  const plugin = getConnectorStatusMap().get(key);
  if (!plugin) return "invalid";
  const enabled = desired === "true";
  if (enabled && plugin.state !== "built_in" && plugin.state !== "configured_untested") return "unavailable";
  const db = getPrisma();
  if (!db) return "unavailable";
  try {
    await db.$transaction(async tx => {
      // A retried request changes nothing and creates no second audit record.
      const changes = enabled
        ? await tx.$executeRaw`INSERT INTO "workspace_plugins" ("clientId", "pluginKey", "enabled", "enabledByProfileId")
            VALUES (${clientId}::uuid, ${key}, true, ${access.profileId}::uuid)
            ON CONFLICT ("clientId", "pluginKey") DO UPDATE
            SET "enabled" = true, "enabledByProfileId" = EXCLUDED."enabledByProfileId", "updatedAt" = CURRENT_TIMESTAMP
            WHERE NOT "workspace_plugins"."enabled"`
        : (await tx.workspacePlugin.updateMany({
            where: { clientId, pluginKey: key, enabled: true },
            data: { enabled: false, enabledByProfileId: null },
          })).count;
      if (changes) await tx.auditLog.create({
        data: { clientId, profileId: access.profileId, action: enabled ? "plugin.enabled" : "plugin.disabled",
          entityType: "workspace_plugin", entityId: key },
      });
    });
  } catch {
    return "unavailable";
  }
  return "saved";
}
