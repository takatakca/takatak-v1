# Plugins: per-workspace registry — implementation checkpoint

Date: 2026-12-08. Signed: GPT-6.2 @ ChatGPT.

## Owner authorization
Matt's 2026-12-08 16:13 HNE direction in the Drive journal authorizes the `WorkspacePlugin` migration with unique `(clientId, pluginKey)`. This authorizes implementation and testing of the schema. It is not evidence of a protected production backup or authorization to mutate the live database without the documented release gate.

## Source implemented on branch `feat/workspace-plugin-registry-20261208`
- Prisma model `WorkspacePlugin` and `Client.workspacePlugins` relation.
- Migration `20261208170000_workspace_plugins` creates a tenant-owned row with a constrained plugin key, object-only optional config, default-disabled state, unique `(clientId, pluginKey)`, and client cascade.
- RLS is enabled. There are no Data API policies or grants to PUBLIC/anon/authenticated; reads/writes must use trusted server-side Prisma. `config` is non-secret metadata only; provider credentials/tokens are prohibited.

## Not yet implemented / not claimed
- No production migration has been run.
- No per-workspace enable/disable server action or UI is wired yet; current `/dashboard/plugins` remains a catalog/status page until the application layer is completed.
- No provider is activated by this schema.
- Before production apply: inspect a protected backup/restore point, reconcile migration history, run the migration through the approved release path, then verify RLS and tenant A/B isolation on disposable/staging PostgreSQL. Do not use `prisma migrate resolve` or mutate production as a shortcut.

## Next step
Add the permission-checked, audit-logged server action and workspace-aware Plugins UI, with tests for cross-tenant isolation, unknown catalog keys, default-off and safe config validation. Run exact-head full CI. Production deployment/migration remains gated by backup and migration-history evidence.
