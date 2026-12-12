# Plugins: per-workspace registry — implementation checkpoint

Date: 2026-12-08. Signed: GPT-6.2 @ ChatGPT.

## Owner authorization
Matt's 2026-12-08 16:13 HNE direction in the Drive journal authorizes the `WorkspacePlugin` migration with unique `(clientId, pluginKey)`. This authorizes implementation and testing of the schema. It is not evidence of a protected production backup or authorization to mutate the live database without the documented release gate.

## Source implemented on branch `feat/workspace-plugin-registry-20261208`
- Prisma model `WorkspacePlugin` and `Client.workspacePlugins` relation.
- Migration `20261208170000_workspace_plugins` creates a tenant-owned row with a constrained plugin key, object-only optional config, default-disabled state, unique `(clientId, pluginKey)`, and client cascade.
- RLS is enabled. There are no Data API policies or grants to PUBLIC/anon/authenticated; reads/writes must use trusted server-side Prisma. `config` is non-secret metadata only; provider credentials/tokens are prohibited.

## Application and verification — 2026-12-10

The Plugins page reads enabled keys for the selected workspace and shows controls to users with manage_integrations. In the workspace catalog, the Open link rechecks the current server-selected workspace, availability and saved state at launch, including after a workspace switch or a concurrent disable. Existing product routes retain their own authorization and billing rules. A missing registry is shown as unavailable. The form accepts the desired state and catalog key, accepts no configuration payload, and checks the displayed workspace against the active server session before writing. An enable or disable and its audit entry commit together. Retries are idempotent.

The branch migration and the application service passed on a disposable PostgreSQL 16.16 instance with two synthetic workspaces. The test covers default-off, isolation, stale workspace submissions, missing permissions, unknown keys, config rejection, concurrent retries, audit rollback, and RLS/grants for the two Data API roles. CI runs the same test after its ephemeral database migration and seed.

## Production handoff

Issue #522 records a successful host reservation at 23:07 EST on 11 December, followed by two independent GitHub schedule events that detected an existing reservation. Confirm the historical gaps with operator logs. Reconcile staging and production migration histories, including the distinct workspace_files migration IDs, and verify a protected backup by restoring it separately before production apply. Then verify the exact release, database privileges, authenticated workspace flows and provider-specific entitlements in the deployed application.
