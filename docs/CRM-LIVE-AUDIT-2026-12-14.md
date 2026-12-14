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
