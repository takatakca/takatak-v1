# SEOTAKATAK — audit snapshot CSV bridge handoff

**Date:** 2026-12-14 (America/Toronto)  
**V1 branch:** `feat/seotakatak-snapshot-csv-bridge-20261214`  
**Base at branch creation:** `d807861abd15748d081d37f6f33cae568382ae65`  
**Scope:** private, tenant-scoped read-only listing and download of already stored SEO audit snapshots. This is a V1 code-review branch, not a merged or deployed feature.

## Implemented on this branch

- Added an exact `GET /v1/sites/:siteId/audit/history?offset=N` allowlist to the server-only SEO bridge. Only GET is accepted; the active V1 workspace and `view_dashboard` + `view_reports` are required.
- The snapshot list is checked against the site IDs returned for the same selected workspace. Snapshot UUIDs and capture/expiry timestamps are validated; response shape, 25-row page size, offset and next-page cursor are checked.
- Added a separate raw `text/csv` download adapter for `GET /v1/sites/:siteId/audit/history/:snapshotId/export`. It signs the request using the current V1 tenant/profile, checks the requested site belongs to that workspace, accepts only `text/csv`, refuses redirects, uses `cache: no-store`, a 7-second timeout and a 2,000,000-byte streaming ceiling before UTF-8 decoding. The signing key never reaches the browser and this code does not pass the response through the JSON-only helper.
- Added private/no-store Next.js GET routes for history listing and CSV download, plus a snapshot history panel with capture/expiry times and paginated navigation in the existing client SEO evidence page.
- Extended `scripts/verify-seo-free-tools.ts`; V1 CI already runs `npm run qa:seo-free-tools` in the SEO free-tools/access-contract step. Exact-head CI for this new branch is still pending.
- The export reads one immutable, already stored snapshot. It does not crawl, refetch a page, schedule work, create history, change retention or write customer data.

## Backend contract and its present release state

The corresponding backend path is present on the SEOTAKATAK draft PR #15 branch, not on its production `main`. The backend branch advertises:
- `GET /v1/sites/:siteId/audit/history?offset=0` for active tenant/site snapshots;
- `GET /v1/sites/:siteId/audit/history/:snapshotId/export` for the stored snapshot CSV.

PR #15 remains OPEN / DRAFT / UNMERGED and is based on an older PR #14 head; the latest PR #15 head recorded on 2026-12-14 is `f53e4232efd43dd0c1777c74d577b567245fe68f`, with no exact-head CI evidence retrieved for that SHA in this pass. An earlier PR #15 code checkpoint `b9a9a42e6ef0c0396b7090cc95d64bbb4fcd600d` passed CI #185 / run `49230975468` (153/153 Node tests plus disposable PostgreSQL/PostgREST and Docker); do not transfer that result to the newer branch HEAD. The latest SEO production workflow #188 / run `49280251831` on main `4c233d8301272a8fa4faf44645158a1789cfecc2` was **SKIPPED**. No production API is proven to serve these routes.

## Fresh external release-gate evidence

### DNS — failed, direct public proof

GitHub-hosted public DNS/SNI probe PR #13, run `48832923642`, job `151619734901`, latest attempt 12, completed 2026-12-14 11:52 UTC:
- Local resolver, Google Public DNS (8.8.8.8) and Cloudflare (1.1.1.1) all returned `NXDOMAIN` for `seo.takatak.ca` A, AAAA and CNAME.
- Four .ca parent authorities delegate `takatak.ca` to `latte.ns.mochahost.com` and `mocha.ns.mochahost.com`.
- Those actually delegated authorities report child NS `ns1–ns4.mysecurecloudhost.com` (SOA MNAME `ns1.mysecurecloudhost.com`, serial `2026121001`) and answer authoritative NXDOMAIN for the SEO hostname.
- This confirms the published parent/child DNS delegation mismatch and absence of the `seo` hostname. No DNS record or NS delegation was changed.

### TLS / origin routing — failed, direct public proof

The same run connected to candidate IPs `31.220.96.134` and `209.145.49.63` using SNI `seo.takatak.ca`:
- Both presented a generic self-signed `TRAEFIK DEFAULT CERT` whose SAN does not cover `seo.takatak.ca`.
- Certificate-verified HTTPS GET requests to `/health`, `/ready` and `/v1/sites` returned HTTP 000 (TLS hostname validation failure).
- Explicitly insecure diagnostic GETs returned Coolify's generic 503 page for all three routes on both candidate IPs. This is not a successful request to the SEO app.

### `/ready` — not certified

There is no trusted-TLS response from the current public host. The insecure route probe reached the generic Coolify 503 page, not the SEO application's readiness JSON. Therefore current database connectivity, schema/migration presence and application readiness remain **unverified**. Earlier 2026-12-11 observations of an app-like `/health=200` and `/ready=503` at one candidate IP are historical and are superseded by the latest 2026-12-14 route probe for present-state reporting.

### V1 snapshot CSV — code implementation underway, not live

This V1 branch now contains the dedicated read-only adapter, routes and history links. The branch is not merged and has not been deployed. The backend endpoint is also not merged/deployed. The bridge integration cannot be called production-ready until both repository release paths are approved, merged and live, and V1 signed tenant A/B checks pass.

## Exact external / owner gates

1. **DNS owner:** select one authoritative DNS provider; reconcile .ca parent delegation with child-zone NS records while preserving apex, www, MX, SPF, DKIM and unrelated records. Infrastructure operator must confirm the actual public IPv4 of Coolify's app-assigned vps1 before publishing `seo A`. Do not assume the apex A or vps2 address is the vps1 address.
2. **Coolify/infrastructure operator:** confirm app/server UUIDs, public vps1 IP, actual running image SHA, hostname route, Traefik router and trusted hostname-valid TLS certificate; inspect queue/auto-deploy/rollback state read-only. Do not weaken immutable-SHA checks.
3. **Database owner:** identify/approve the existing PostgreSQL/PostgREST target, independent backup/restore and runtime grants. Verify migrations 0001–0005 and `/ready`. Optional migration 0006 and its retention policy/history activation are a separate approval gate; `SEO_AUDIT_HISTORY_ENABLED` defaults false and must not be turned on to bypass approval.
4. **V1 coordinator:** review the V1 PR, ensure the compatible backend PR is synchronized/reviewed, then approve merge and deployment separately. After live release, validate private/no-store CSV for tenant A, denial for tenant B, anonymous refusal, redirect refusal, type/size limits and exact served SHA. No authenticated production tenant credentials were used in this pass.
5. **Repository governance:** V1 main currently reports `protected=false`; designated owner/coordinator controls merge/deploy. No main branch protection or production release was changed here.

## Workspace access / coordination limits

- Google Drive connector was rechecked and is `DISABLED_BY_ADMIN` / `NOT_AVAILABLE` / `installed=false`. No Drive project dossier was returned by Library SEO searches; no Drive read or write can be claimed. This GitHub note is the accessible continuity record; an administrator must restore Drive availability for the mirror update.
- The pinned global agent-board issue `foodhubca#105` is closed and GitHub rejected a new comment with HTTP 403: commenting is disabled after 2,500 comments. The failed claim was not silently represented as posted; this V1 work is recorded in its branch `WORKLOG.md` and handoff instead.
- No email, external customer message, purchase/payment, DNS/Coolify/database mutation, production deploy, migration, live crawl, reset or account disconnect was performed.

**Disposition:** backend/V1 code paths are being prepared on draft branches; production remains **NO-GO / NOT LIVE**. Do not claim full readiness until DNS, trusted TLS, app `/ready=200`, anonymous `/v1/sites=401`, exact served SHA, approved database/migration evidence and V1 tenant-isolation receipts all pass.


## Backend API route inventory — V1 integration audit

The following contract is present in the SEOTAKATAK backend source/README on its draft implementation branch. Presence in source is not proof that the endpoint is deployed.

| Backend method/path | Purpose / backend scope | V1 bridge state on this branch |
|---|---|---|
| `GET /health`, `GET /ready` | Public liveness; dependency/schema readiness. | Not proxied through the customer dashboard; must be tested from infrastructure after DNS/TLS are fixed. |
| `GET/POST /v1/sites`, `GET /v1/sites/:siteId`, `DELETE /v1/sites/:siteId` | Tenant-scoped site portfolio, add, read and confirmed deletion. | Existing V1 portfolio bridge. |
| `GET /v1/sites/:siteId/verification`, `POST .../verification/start`, `POST .../verification/check` | DNS TXT ownership proof. | Existing V1 verification UI/actions; requires manage permission. |
| `GET /v1/sites/:siteId/summary`, `GET .../opportunities`, `GET .../opportunities.csv` | Sampled site summary, imported queries and CSV. | Existing V1 bridge/routes; summary/report access is permission-gated. |
| `POST /v1/sites/:siteId/opportunities/import` | Real Search Console rows; dedicated `seo:import`. | Existing server-side importer, bound to verified Search Console property and active workspace. |
| `GET/POST .../prospects`, `PATCH .../prospects/:id/status` | Editorial backlink prospect list/actions. | Existing V1 bridge and UI. This is not independent earned-backlink proof. |
| `GET/POST .../briefs`, `PATCH .../briefs/:id/review` | Unpublished content drafts and one-time human review. | Existing V1 bridge and UI. Review never publishes to a CMS. |
| `GET /v1/workspace/export?collection=...`, `GET /v1/workspace/deletion-receipts`, `GET .../sites/:siteId/export` | Paginated tenant exports, operational deletion receipts, bounded JSON snapshot. | Existing V1 JSON export routes/permissions. |
| `GET /v1/sites/:siteId/opportunity-insights` | Sampled weighted CTR suggestions. | Backend route exists; not currently in the V1 bridge allowlist/UI. |
| `POST .../audit/technical`, `POST .../audit/pages`, `POST .../audit/pages/export` | Caller-supplied bounded page observations and CSV findings; requires DNS proof and `seo:manage`. | Backend routes exist; no V1 bridge/route in this branch. No automatic crawl is implied. |
| `POST .../backlinks/verify-observation`, `POST .../backlinks/verify` | Submitted link observation or bounded independent HTTPS source check; requires DNS proof and `seo:manage`. | Backend routes exist; not currently bridged to V1. |
| `POST .../merchant/inspect`, `POST .../merchant/diagnostics` | Merchant API read checks; dedicated `seo:import` and server-side per-merchant OAuth binding. | Backend routes exist; V1 merchant account mapping and OAuth proof are not complete. |
| `GET/POST .../audit/policy`, `GET/POST .../audit/history`, `GET .../audit/history/:snapshotId` | Optional retention consent/policy, capture/list and immutable snapshot detail/comparison. | Listing is now exposed in PR #619; policy writes, manual capture and detail/comparison remain unbridged. |
| `GET .../audit/history/:snapshotId/export` | Raw CSV from an existing active immutable snapshot; history feature must be enabled and site DNS verified. | Dedicated V1 CSV path/UI is added in PR #619; awaiting exact-head CI, coordinator review and backend release. |

**Important distinctions:** `seo:manage` does not substitute for `seo:import`; Merchant inspection remains server-bound; a DNS challenge is not an A-record/TLS fix for the SEO API origin; caller-supplied audits are not independently fetched; and a successful unit/CI test does not prove production route availability. The V1 integration deliberately does not enable optional history or scheduled crawling.
