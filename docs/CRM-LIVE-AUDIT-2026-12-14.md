# TAKATAK CRM — live audit and tenant-isolation follow-up

**Audit date:** 2026-12-14 (America/Toronto)  
**Repository:** `takatakca/takatak-v1`  
**Baseline main SHA:** `d807861abd15748d081d37f6f33cae568382ae65`  
**Status:** **NOT CERTIFIED LIVE**. No customer data was imported, modified, deleted, or copied during this audit.

## Verified source, schema and migration history

- CRM is the canonical Customer Database in `/dashboard/customers`, implemented by `src/lib/customers/access.ts`, `src/lib/customers/customer-data.ts` and the five `customer_*` tables. PR [#128](https://github.com/takatakca/takatak-v1/pull/128) merged on 2026-11-14 as `8a84bb34710772000a9e487cdc4960290999ee2c`.
- Exact-main CI [run 49069017437](https://github.com/takatakca/takatak-v1/actions/runs/49069017437) completed SUCCESS on `d807861abd15748d081d37f6f33cae568382ae65`. It includes static RLS checks, the two-tenant `qa:tenant-isolation` suite, identity isolation and production-artifact startup checks. These CI checks use disposable/local test services; they are not a production UI or authenticated-user receipt.
- The customer-intelligence baseline workflow [run 49069017410](https://github.com/takatakca/takatak-v1/actions/runs/49069017410), job `150937981394`, completed SUCCESS on the same SHA. Its log confirms: the five customer tables' columns, indexes, constraints, policies, RLS flags and helper-function fingerprint matched the checked-in migration; the known failed, zero-step `42P07 relation already exists` attempt was reconciled by marking only `20261007190000_customer_intelligence_foundation` applied in Prisma history; the run explicitly reports **“No migration SQL or EMPLOIDIRECT enum was applied.”**
- The customer schema consists of `customer_profiles`, `customer_reservations`, `customer_source_evidence`, `customer_interactions` and `customer_import_batches`. RLS is enabled on all five with SELECT policies restricted through `private.has_client_access("clientId")`. The CRM migration adds no client-facing INSERT/UPDATE/DELETE RLS policies.
- The baseline receipt proves schema equivalence and the targeted Prisma history reconciliation; it does **not** prove production data row counts, cross-row tenant integrity, an imported Havana dataset in production, or an authenticated UI journey.

## Integrity findings requiring careful handling

The migration's foreign keys for customer-to-customer and customer-to-brand relationships reference the single parent `id`, not a composite `(clientId, id)` key. Therefore the database schema does not itself reject every cross-workspace relationship (for example a reservation row with client A referencing a profile owned by client B, or a profile's brand ID belonging to another client). This is a schema-level integrity gap, **not evidence that such production rows currently exist**.

The server data layer correctly scopes the root customer rows using `clientWhere(scope)`, but the original nested relation includes, relation counts, reservation-number search and brand-name join did not all independently scope the related rows. Since the Prisma server connection bypasses Supabase RLS, those nested relations must also enforce the active workspace. The follow-up branch `fix/crm-tenant-isolation-20261214` adds those read filters and extends the disposable PostgreSQL two-tenant suite with deliberately cross-linked synthetic records. The test must pass exact-head CI before it can be treated as verified.

Before any composite-FK migration is proposed/applied, run a read-only production integrity audit and record aggregate counts (no PII) for:
1. reservations whose `clientId` differs from the referenced customer profile's `clientId`;
2. interactions whose `clientId` differs from the referenced profile's `clientId`;
3. source-evidence rows whose `clientId` differs from either referenced profile or reservation;
4. profile, reservation and import-batch `businessBrandId` references whose brand `clientId` differs from the row's `clientId`.
Do not auto-null, relink, delete, or rewrite any such row. Decide on a repair plan only after the counts are known and an owner-approved preservation/backup route exists.

## Live production evidence

- Current GitHub main at audit start: `d807861abd15748d081d37f6f33cae568382ae65`.
- Production deploy and artifact-validation runs tied to this main SHA are repeatedly skipped; no exact served `X-TAKATAK-Release` SHA was available in the inspected GitHub records.
- Guardian run [49205910050](https://github.com/takatakca/takatak-v1/actions/runs/49205910050), production job `151374100186`, recorded readiness HTTP 503, missing full release SHA header and 503s for the request intake. The independent real-browser run [49207938982](https://github.com/takatakca/takatak-v1/actions/runs/49207938982), job `151380626193`, returned HTTP 503 for all 34/34 tested public page views on `https://takatak.ca`.
- A fresh web-reader attempt for `/api/health`, `/api/health/ready`, `/dashboard/customers` and `/login` could not retrieve the site. This does not supersede the timestamped GitHub probes.
- The available tools do not expose authenticated Coolify/container logs or the PostgreSQL read-only aggregate checks. No restart, deploy, secret change, migration apply, or database write was attempted.

## Remaining gates — no false completion

1. **CRM query-scope fix:** review the draft branch and require exact PR CI, including synthetic cross-tenant CRM relations.
2. **Data integrity:** run the read-only production aggregate checks above; preserve all customer rows. Do not add/validate composite constraints until existing rows are understood.
3. **Migration history:** targeted baseline for `20261007190000_customer_intelligence_foundation` is reconciled. Other migration work (including the distinct EMPLOIDIRECT permission enum/migration) remains separate and must not be treated as part of the CRM baseline or applied by this audit.
4. **Production service:** restore the existing Coolify application through its authorized operator, then verify process + DB + Supabase readiness and exact served SHA. Public health alone is insufficient.
5. **Authenticated CRM acceptance:** with authorized test workspaces A and B, prove A cannot read B's profile, reservations, interactions, evidence, brand, counts or search results; prove the reverse; verify owner/admin global access is explicitly labelled; verify ordinary workspace roles remain scoped.
6. **Drive:** Google Drive connector is `DISABLED_BY_ADMIN` / `NOT_AVAILABLE` in this session. No Drive notes were read or written; no bypass or reconnect was attempted.

**Live completion:** **0% certified live / NOT-GO** until exact served SHA, healthy production routes, read-only integrity results and authenticated tenant A/B acceptance are recorded. The source/schema groundwork and the targeted Prisma baseline are verified independently; they are not counted as live completion.

Signed: GPT-6 / TAKATAK CRM successor audit — 2026-12-14.


## Additional verified deployment and integrity evidence — 2026-12-14 07:48 EST

### Correct production host mapping

The current canonical runbook `docs/COOLIFY_DIRECT_PRODUCTION.md` identifies the production Coolify/Contabo host as **31.220.96.134**, Traefik, application source `takatakca/takatak-v1`, `main`, internal port 3000, public origin `https://takatak.ca`. The older `209.145.49.63` address in `docs/DEPLOYMENT.md` is an obsolete November 7 snapshot and must not be used as the current DNS target. The 2026-12-14 independent public readiness probe run [49279064887](https://github.com/takatakca/takatak-v1/actions/runs/49279064887) resolved the apex to 31.220.96.134 and recorded the Coolify-style HTTP 503 at root and health/readiness paths; TLS for `takatak.ca` was trusted at that check. The same probe found the Coolify dashboard hostname at 209.145.49.63 but could not retrieve the dashboard health/login routes. **No DNS change is justified from this evidence.**

### Read-only integrity automation added to this branch

- Added `scripts/audit-customer-intelligence-readonly.mjs` and `npm run qa:customer-integrity`.
- The script requires `BEGIN TRANSACTION READ ONLY`, confirms PostgreSQL `transaction_read_only=on`, applies a 20-second statement timeout, and executes only aggregate `SELECT` checks. It never prints customer identifiers, names, email, phone, source material, or connection strings. It closes with `ROLLBACK`.
- It reports aggregate table counts for the five CRM tables; cross-client mismatches in profile/reservation/interaction/evidence/brand associations; orphan references; duplicate natural keys; RLS enablement/policy count and SELECT-only command shape; and unresolved Prisma migration history. It verifies that the CRM baseline migration is applied exactly once.
- Exact-head CI runs it against the disposable ephemeral database. The existing customer baseline workflow is extended to run it against the production connection (after the already-existing guarded baseline step) when the change reaches main. This production step is designed to remain read-only and fails closed on schema/history/integrity findings.
- **Execution status:** the PR update has queued fresh exact-head CI; no completed result is claimed yet. The production-only read-only step cannot run until the branch reaches the canonical main workflow. No customer data or production schema was changed.

### Live root-cause boundary

The latest page body matches Coolify's no-available-server / maintenance fallback family. Coolify's current documentation says this can reflect maintenance mode, no healthy routed container, failed health checks, domain/port mismatch, or proxy trouble. Public probes cannot distinguish those cases without the authenticated resource's maintenance/status/health and container/proxy logs. The current tool set has no authenticated Coolify/SSH/Contabo access and no read-only container log endpoint. Thus the exact container-side cause remains UNKNOWN; no blind restart, deploy, DNS edit, secret action, or rollback was attempted.


### Latest scheduler and deploy-gate verification

- Exact-main scheduler run [49271294221](https://github.com/takatakca/takatak-v1/actions/runs/49271294221), job `151589935559`, completed FAILURE at `2026-12-14T11:02:58.3870452Z`. The original log line is `Could not reserve scheduled work (HTTP 503).` This is current-main production route failure evidence; it does not identify whether the proxy, container, health check, or app service caused the 503.
- The current source of truth for the deployment job is `.github/workflows/coolify-production-deploy.yml`: the deploy job requires a completed **successful CI workflow_run whose originating event is push and branch is main**. The current file does not test `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED`; that variable remains mentioned in the runbook/older coordination note, so there is documentation drift. Recent workflow_run deployment and artifact-validation runs (e.g. [49289926739](https://github.com/takatakca/takatak-v1/actions/runs/49289926739) / [49289926839](https://github.com/takatakca/takatak-v1/actions/runs/49289926839)) are SKIPPED. The GitHub API connector does not permit reading Actions variable/production-secret metadata through its restricted fetch endpoint. **Do not infer missing secret values or trigger a deployment from this evidence.**
- Latest main push CI and CRM schema baseline remain exact-main SUCCESS: [49069017437](https://github.com/takatakca/takatak-v1/actions/runs/49069017437) and [49069017410](https://github.com/takatakca/takatak-v1/actions/runs/49069017410). There is no newer successful push-to-main CI receipt in the inspected runs.
- The independent browser run [49279064887](https://github.com/takatakca/takatak-v1/actions/runs/49279064887) and readiness job [151619262654](https://github.com/takatakca/takatak-v1/actions/runs/49279064887) remain the latest measured public failure record in the inspected fleet notes: all 34/34 page views failed HTTP 503; `/api/health/ready` returned 503 with the Coolify outage page and no full release SHA; Coolify root/API health/login timed out. A fresh web-reader open of apex health, readiness, CRM dashboard and Coolify root was inaccessible at this continuation, so no newer HTTP/SHA claim is made.
- The general agent board `foodhubca#105` cannot accept new comments (GitHub 403: comments disabled after 2,500). Drive connector lookup returns `DISABLED_BY_ADMIN` / `NOT_AVAILABLE`. This project update is therefore maintained in this GitHub branch/PR only; Drive and the agent-board comment were not written.


### Per-brand authorization coverage — additional source finding

The canonical role contract has no separate `view_customers` permission. The CRM page's documented rule permits authenticated workspace members with `view_dashboard`; owners/admins retain the explicitly labelled global view. However, the same repository has a distinct `ClientMembershipBrandAccess` restriction for non-owner/admin members. Canonical helpers are `loadBrandRestriction` and `businessBrandIdFilter`; reporting already applies this restriction. The CRM had not applied it.

The current PR branch now applies the canonical per-brand restriction to customer-profile roots, reservation search/list/count/detail, plus source-evidence rows linked to reservations of other brands. Interactions stay attached to the visible customer profile and client scope. The synthetic PostgreSQL test now checks:
- a member assigned to brand A can see customer A, but cannot find a same-workspace customer assigned to brand B;
- direct-ID detail for the other brand returns not-found;
- reservation search, nested reservations, counts and source evidence linked to brand B are excluded;
- owners/admins retain global access.

Exact-head CI for this latest test addition is queued, so this is code/test coverage added but **not yet CI-certified** or deployed.
