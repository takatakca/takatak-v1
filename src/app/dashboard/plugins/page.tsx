import Link from "next/link";

import { ConnectorCard } from "@/components/growth/connector-card";
import { GrowthHeader, GrowthKpi, HonestyNote } from "@/components/growth/growth-header";
import { accountSay } from "@/lib/dashboard/account-language";
import { requireGrowthAccess } from "@/lib/growth/access";
import { CONNECTOR_CATEGORY_LABELS, CONNECTOR_CATEGORY_ORDER } from "@/lib/growth/connectors";
import { growthReadsFrench } from "@/lib/growth/language";
import { filterPlugins, toPlugins } from "@/lib/growth/plugins";
import { getConnectorStatuses } from "@/lib/growth/status";
import { growthFr } from "@/lib/growth/growth-fr";

import { isPluginEnabled, readEnabledPlugins } from "@/lib/growth/workspace-plugins";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { changeWorkspacePlugin } from "./actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; category?: string; state?: string; result?: string };

export default async function PluginsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const say = await accountSay();
  const { access, showSetupDetails } = await requireGrowthAccess("/dashboard/plugins");
  const fr = await growthReadsFrench(access);
  const filter = await searchParams;
  const workspace = access.mode === "client_scoped" ? access.activeClientId : null;
  const enabledKeys = await readEnabledPlugins(access);
  const canManage = hasEffectivePermission(access, "manage_integrations");
  const all = toPlugins(getConnectorStatuses());
  // Clients only see plugins they can act on now; staff keep the full catalog.
  const visible = showSetupDetails ? all : all.filter((p) => p.pluginState !== "planned");
  const shown = filterPlugins(visible, filter, CONNECTOR_CATEGORY_ORDER);
  const count = (s: string) => all.filter((p) => p.pluginState === s).length;

  return (
    <div className="space-y-6">
      <GrowthHeader
        fr={fr}
        title={say("Plugins · Plugins")}
        description={say("Les extensions de TAKATAK : ce qui est actif, ce qu'il reste à brancher et où le gérer. · TAKATAK extensions: what is active, what still needs connecting and where to manage it.")}
      />
      <section className={`grid gap-3 ${showSetupDetails ? "grid-cols-3" : "grid-cols-2"}`}>
        <GrowthKpi fr={fr} label={say("Actifs · Active")} value={String(count("active"))} />
        <GrowthKpi fr={fr} label={say("À brancher · Needs setup")} value={String(count("needs_setup"))} />
        {showSetupDetails ? <GrowthKpi fr={fr} label={say("À activer · To activate")} value={String(count("planned"))} /> : null}
      </section>
      <form method="get" className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-medium text-slate-700">
          {say("Rechercher · Search")}
          <input name="q" defaultValue={filter.q ?? ""} className="mt-1 block min-h-10 w-56 rounded-lg border border-slate-300 px-3 text-sm" />
        </label>
        <label className="text-xs font-medium text-slate-700">
          {say("Catégorie · Category")}
          <select name="category" defaultValue={filter.category ?? ""} className="mt-1 block min-h-10 rounded-lg border border-slate-300 px-3 text-sm">
            <option value="">{say("Toutes · All")}</option>
            {CONNECTOR_CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>{growthFr(CONNECTOR_CATEGORY_LABELS[c], fr)}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-700">
          {say("État · State")}
          <select name="state" defaultValue={filter.state ?? ""} className="mt-1 block min-h-10 rounded-lg border border-slate-300 px-3 text-sm">
            <option value="">{say("Tous · All")}</option>
            <option value="active">{say("Actifs · Active")}</option>
            <option value="needs_setup">{say("À brancher · Needs setup")}</option>
            {showSetupDetails ? <option value="planned">{say("À activer · To activate")}</option> : null}
          </select>
        </label>
        <button type="submit" className="min-h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700">
          {say("Filtrer · Filter")}
        </button>
        <Link href="/dashboard/plugins" className="inline-flex min-h-10 items-center text-sm text-slate-600 hover:text-slate-900">
          {say("Réinitialiser · Reset")}
        </Link>
      </form>
      <HonestyNote>
        {say("Le catalogue indique la disponibilité des extensions sur la plateforme. L’activation dans cet espace ne connecte aucun compte fournisseur. · The catalog shows platform availability. Enabling a workspace plugin does not connect a provider account.")}
        {showSetupDetails ? growthFr(" Platform operators can run a real connection test on supported plugins.", fr) : ""}
        {workspace && enabledKeys === null ? <p>{say("Le registre de cet espace est indisponible. · This workspace’s plugin registry is unavailable.")}</p> : null}
      </HonestyNote>
      {filter.result ? (
        <p role="status">{filter.result === "unavailable_plugin"
          ? say("Cette extension est indisponible dans cet espace. · This plugin is unavailable in this workspace.")
          : filter.result === "saved"
          ? say("Préférence enregistrée. · Preference saved.")
          : say("Modification non enregistrée. Vérifiez l’espace sélectionné et la disponibilité du plugin. · Change not saved. Check the selected workspace and plugin availability.")}</p>
      ) : null}
      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-600">{say("Aucun plugin ne correspond. · No plugin matches.")}</p>
      ) : (
        CONNECTOR_CATEGORY_ORDER.map((category) => {
          const items = shown.filter((p) => p.category === category);
          if (items.length === 0) return null;
          return (
            <section key={category} className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">{growthFr(CONNECTOR_CATEGORY_LABELS[category], fr)}</h2>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {items.map(p => {
                  const enabled = isPluginEnabled(enabledKeys, p.key);
                  const openInWorkspace = enabled && p.pluginState === "active" && p.managedIn
                    ? `/dashboard/plugins/open/${encodeURIComponent(p.key)}?workspace=${encodeURIComponent(workspace ?? "")}`
                    : undefined;
                  const connector = workspace ? { ...p, managedIn: openInWorkspace } : p;
                  return (
                    <div key={p.key} className="flex flex-col gap-2">
                      <ConnectorCard connector={connector} showSetupDetails={showSetupDetails} fr={fr} />
                      {workspace && enabledKeys !== null ? (
                        <div className="flex items-center justify-between gap-2 px-1 text-sm">
                          <span>{enabled ? say("Activé dans cet espace · Enabled in this workspace") : say("Désactivé dans cet espace · Disabled in this workspace")}</span>
                          {canManage && (enabled || p.pluginState === "active") ? (
                            <form action={changeWorkspacePlugin}>
                              <input type="hidden" name="workspace" value={workspace} />
                              <input type="hidden" name="plugin" value={p.key} />
                              <input type="hidden" name="enabled" value={String(!enabled)} />
                              <button className="min-h-10 font-semibold text-indigo-700" type="submit">
                                {enabled ? say("Désactiver · Disable") : say("Activer · Enable")}
                                <span className="sr-only"> {p.name}</span>
                              </button>
                            </form>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
