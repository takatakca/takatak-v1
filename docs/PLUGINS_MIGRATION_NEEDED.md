# Plugins: what exists and what needs an owner-approved migration

Date: 2026-12-08. Signed: Claude Code (cloud, takatak-v1). No secrets.

## Built now (no migration)
`/dashboard/plugins` (menu: Growth Suite > Plugins) lists every connector in the catalog (`src/lib/growth/connectors.ts`) as a plugin with its real state:
- Active: built in, or all server credentials present.
- Needs setup: a credential is missing (variable names shown to platform staff only).
- Planned: no adapter yet.
It has search and category/state filters, an "Open" link to the page that manages each plugin, and, for platform staff, a real read-only connection test (Stripe, Twilio SMS, Cloudflare, Upmind).

## Why no per-workspace install/activate
The schema has no per-workspace settings or key-value store. `IntegrationAccount` is keyed by the fixed `Provider` enum (metricool, upmind, tryholo, openai, qmaps, flexs, stripe, supabase, internal, rentauto), so it cannot hold arbitrary plugins without changing the enum (a migration). Nothing was invented.

## Migration needed (owner approval required)
Add `WorkspacePlugin { id, clientId -> Client, pluginKey text, enabled bool, config Json?, enabledByProfileId, createdAt, updatedAt, @@unique([clientId, pluginKey]) }` with RLS matching other tenant tables, then:
1. Server action to enable/disable (permission `manage_integrations`, audit-logged).
2. Plugins page reads the rows to show per-workspace enabled state.
3. Features consult `isPluginEnabled(clientId, key)`.
