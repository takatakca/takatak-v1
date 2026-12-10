// Plugins = the managed catalog of TAKATAK connectors, shown as installable
// capabilities. Pure data logic (no server-only imports) so it is unit-testable.
//
// Storage rule: there is no per-workspace plugin registry table (a new table
// needs an owner-approved migration, see docs/PLUGINS_MIGRATION_NEEDED.md).
// So "enabled" is never invented per workspace: a plugin is Active only when
// the platform really provides it (built in, or its server credentials are set).

import type { ConnectorCategory, ConnectorState, ConnectorStatus } from "./types";

export type PluginState = "active" | "needs_setup" | "planned";

export interface PluginView extends ConnectorStatus {
  pluginState: PluginState;
}

export function pluginStateOf(state: ConnectorState): PluginState {
  if (state === "built_in" || state === "configured_untested") return "active";
  if (state === "planned") return "planned";
  return "needs_setup";
}

export function toPlugins(statuses: ConnectorStatus[]): PluginView[] {
  return statuses.map((s) => ({ ...s, pluginState: pluginStateOf(s.state) }));
}

export interface PluginFilter {
  q?: string;
  category?: string;
  state?: string;
}

export function filterPlugins(plugins: PluginView[], filter: PluginFilter, categories: readonly ConnectorCategory[]): PluginView[] {
  const q = filter.q?.trim().toLowerCase() ?? "";
  const category = categories.includes(filter.category as ConnectorCategory) ? filter.category : "";
  const state = filter.state === "active" || filter.state === "needs_setup" || filter.state === "planned" ? filter.state : "";
  return plugins.filter(
    (p) =>
      (!q || `${p.name} ${p.purpose}`.toLowerCase().includes(q)) &&
      (!category || p.category === category) &&
      (!state || p.pluginState === state),
  );
}
