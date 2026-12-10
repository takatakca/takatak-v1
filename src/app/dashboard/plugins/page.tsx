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

export const dynamic = "force-dynamic";

type Search = { q?: string; category?: string; state?: string };

/**
 * Plugins: every capability TAKATAK can plug in (built in or via a provider),
 * with its real state, a search/filter, the page that manages it and, for
 * platform staff, a real connection test. No per-workspace install is faked:
 * Active means the platform really provides it (see docs/PLUGINS_MIGRATION_NEEDED.md).
 */
export default async function PluginsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const say = await accountSay();
  const { access, showSetupDetails } = await requireGrowthAccess("/dashboard/plugins");
  const fr = await growthReadsFrench(access);
  const filter = await searchParams;
  const all = toPlugins(getConnectorStatuses());
  const shown = filterPlugins(all, filter, CONNECTOR_CATEGORY_ORDER);
  const count = (s: string) => all.filter((p) => p.pluginState === s).length;

  return (
    <div className="space-y-6">
      <GrowthHeader
        fr={fr}
        title={say("Plugins · Plugins")}
        description={say("Les extensions de TAKATAK : ce qui est actif, ce qu'il reste à brancher et où le gérer. · TAKATAK extensions: what is active, what still needs connecting and where to manage it.")}
      />
      <section className="grid grid-cols-3 gap-3">
        <GrowthKpi fr={fr} label={say("Actifs · Active")} value={String(count("active"))} />
        <GrowthKpi fr={fr} label={say("À brancher · Needs setup")} value={String(count("needs_setup"))} />
        <GrowthKpi fr={fr} label={say("Prévus · Planned")} value={String(count("planned"))} />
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
            <option value="planned">{say("Prévus · Planned")}</option>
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
        {growthFr("A plugin is Active only when the platform really provides it (built in, or its server credentials are set). Per-workspace install is not available yet: it needs a database table that the owner must approve.", fr)}
        {showSetupDetails ? growthFr(" Platform operators can run a real connection test on supported plugins.", fr) : ""}
      </HonestyNote>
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
                {items.map((p) => (
                  <ConnectorCard key={p.key} connector={p} showSetupDetails={showSetupDetails} fr={fr} />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
