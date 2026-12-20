# TAKATAK V1 — Decisions

2026-12-13 UTC — Read inventory within a repeatable snapshot in batches of 1,000, with deterministic ordering. Display 50 results per page while retaining full search, totals and exports. The API response still scales with catalogue size. Upmind lookup remains read-only and never creates a customer. No change to access rules, billing plans or phone login. Signed Codex.

## Technical constraints
Preserve independent products, tenant boundaries, private credentials, historical notes and concurrent work. Resolve merge conflicts by understanding both changes; never replace newer source with an obsolete branch. No force pushes, blind migrations or invented integration status. Tests and actual served SHA are separate evidence.

## Decisions pending
Draft features, independent backend dependencies, live customer/provider tests and paid activation remain separate from this source-release operation. Existing Social/Studio implementation ownership is preserved.

Guardian, 2026-11-07, still pending a human decision: whether `www.takatak.ca` should redirect to the apex on the existing Coolify application, and whether native Coolify auto-deploy should remain active while `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED` is not `true`. This audit does not make either change.

## Owner authorization — 2026-11-07
The owner explicitly requested all GitHub repositories be reviewed, merged and pushed one by one, starting with BESOINAVOCAT, and required signed notes before, during and after coding. Codex coordinates this release operation under that instruction; earlier generic coordinator-only wording is not a request for repeated permission. Technical readiness, data preservation and actual production verification still apply. See issue #259. Signed: Codex.

Current release checkpoint — 2026-11-07T08:31:19.480459+00:00. Signed: Codex @ ChatGPT Work. This current checkpoint supersedes dated release-status assertions below; all prior main notes are preserved. Tracking: https://github.com/takatakca/takatak-v1/issues/259

---

## Earlier notes preserved

# TAKATAK V1 / SEOTAKATAK integration decisions

For the SEO work tracked in PR #182:

- TAKATAK V1 retains Supabase identity, client membership, selected workspace, permission checks and dashboard. The standalone SEOTAKATAK repo is a tenant-scoped backend only.
- A client signs in at `takatak.ca`; there is no independent SEOTAKATAK signup or cookie.
- `/free-tools` is public for SEO/registration discovery; running free tools is inside `/dashboard/seo/free-tools` and demands an authorized workspace.
- The signed bridge takes the tenant UUID exclusively from `getServerAccessContext()`, never from submitted body or query.
- `view_dashboard` allows free scans, `view_reports` allows scoped reporting/export, `manage_integrations` controls site registration, and both `view_reports` plus `manage_integrations` govern verified GSC ingest.
- Never claim Google indexing or AI search citations without verifiable provider results; the dashboard must show honest connection-required states.
- V1 `main` and production are controlled by its designated coordinator per `WORKLOG.md`; SEO agent work stays on PR #182 until approved.

- Editable backlink prospect states are limited to identified/researching/contacted/declined. The frontend cannot set 'earned': verifying a backlink needs independent publisher/crawler evidence not available in this deployment.

- Registering a site is not equivalent to owning it. The SEO backend issues unique cryptographic DNS TXT challenges, and the domain can only be marked verified after a live TXT match. Only V1 client managers can view/reissue/check challenges, and general site reads redact challenge tokens.

- SEO original content briefs in PR #182 are deliberate draft-only records; a keyword and editorial angle do **not** authorize publishing. The user must verify site ownership, the product must add editorial review/approval and CMS integration, and every release must use server-side workspace permission checks before publishing.

## SEO portfolio site deletion

A TAKATAK `manage_integrations` client manager may remove a **single SEO product site**, not the TAKATAK master customer. The V1 UI asks for the domain and a separate consent checkbox, and its server action revalidates the current workspace. The backend also demands a signed `seo:manage` token, `confirmDomain` matching its own stored hostname and `confirmDelete:true`; a second tenant's UUID never grants deletion. SQL 0001 already cascades child SEO records. No global ecosystem data erasure is implied. Use only disposable staging records in destructive smoke tests.

### Editorial governance
A draft brief can be approved or rejected exactly once by a client-scoped `manage_integrations` actor. Backend persists decision, authenticated profile and timestamp through a tenant-filtered PATCH constrained to `draft`; rejection requires meaningful explanation. Approval is not article generation, publishing or website mutation. Only a future separately authorized CMS workflow may publish after site ownership and content approval.

### SEO data portability boundary

Only users with an active `client_scoped` TAKATAK workspace plus both `view_dashboard` and `view_reports` may request per-site JSON export. The server-only Next route obtains a new short-lived signed JWT for the SEO service and verifies the requested site belongs to that workspace. The SEO backend itself checks the tenant and emits allowlisted, privacy-minimized columns. The snapshot explicitly says `guaranteedComplete:false` and is capped at 200 rows per collection; do not market it as a complete history, cross-product export, or proof of regulatory access-fulfillment. Download response is private/no-store.

### Whole workspace SEO data portability

Only current client-scoped TAKATAK users with `view_dashboard` and `view_reports` may request paged SEO exports. Data is fetched from `/v1/workspace/export` over the signed V1 server bridge. Four collections are individually navigable and downloads are `private, no-store`. Pagination is fixed at 200 records, ordered by database ID and carries `hasMore`/`nextOffset`. SQL SELECT allowlists omit DNS ownership challenge secrets and reviewer profile IDs. Changes during pagination can alter coverage; this is a user-readable export capability, not an immutable or regulatory-complete backup and not a modification to TAKATAK master identity.

## 2026-10-16 — SEO operational deletion audit within V1

TAKATAK V1 remains the identity/client/permission master. A new independent site-deletion receipt view is restricted by current client workspace and `manage_integrations` on the server. The SEO API separately requires signed `seo:manage`, which cannot be granted by a browser. The receipt list does not expose authenticated reviewer subjects, deleted hostname plaintext, secrets or other clients' records. Backend `seo_delete_site_with_receipt` is a single-transaction SECURITY INVOKER RPC (proposed SQL 0004) that records an operational receipt and FK cascade; PostgreSQL direct RPC access is limited to `service_role`. The UI does not assert regulator-certified erasure or completion of backup retention. A new V1 PR is required and coordinator approval/merge remains mandatory.

### PR #196 review readiness (2026-10-16)

A passing V1 full CI allows the feature PR to be marked ready for designated-coordinator review only. It does not authorize an automatic merge, alteration of TAKATAK V1 production environments or backend SQL migration. PR #196 SHA `90f8fdeef6ea499e99f796c3563cefa4f6c8a6e9` passed CI `38884438610`; production SEO remains blocked by Coolify and database owner approval.

## 2026-12-14 — SEOTAKATAK stored-snapshot CSV bridge (draft branch)

- Preserve the JSON-only `callSeo` contract. Raw audit CSV must use a separate exact-path server-only helper and route; do not broaden the generic JSON proxy.
- Snapshot listing and download require a current `client_scoped` workspace with `view_dashboard` + `view_reports`, verify the site belongs to that workspace, issue a short-lived V1-signed JWT from the trusted access context, refuse redirects, and return private/no-store files. CSV is accepted only as `text/csv` and bounded during stream reading (2,000,000 bytes). No browser JWT/key, no client-supplied tenant ID, no re-crawl, no write or relabel of provenance.
- The V1 branch `feat/seotakatak-snapshot-csv-bridge-20261214` is for review only. Main stays owner/coordinator controlled; no merge/deploy follows from a passing CI.
- Backend endpoints remain on SEO draft PR #15. Optional history migration 0006 and `SEO_AUDIT_HISTORY_ENABLED` must not be activated until database-owner review, backup/restore proof and explicit retention approval.

## 2026-12-05 — TAKATAK workspace file storage boundary

- Preserve the legacy client-level `public.workspace_files` table unchanged. The brand library uses separate `workspace_file_folders` and `workspace_brand_files` tables with composite client+brand foreign keys, so a folder or file cannot cross workspace or brand boundaries.
- Store objects in the dedicated private `workspace-files` bucket (configurable only through server-side `WORKSPACE_FILES_BUCKET`, default `workspace-files`). Do not reuse website-lead attachments or expose a public bucket. Browser clients never receive Storage admin credentials or direct metadata/table permissions; uploads and 60-second signed downloads go through permission-checked server routes.
- Record uploader profile, SHA-256 and audit events. Preserve original objects; no delete/move/AI transformation in the initial library.
- Current upload checks are allowlisted MIME/signature checks plus a small known-malware signature screen, not full antivirus. Do not claim AV-grade protection until a scanner/quarantine workflow is deployed.
- AI File Organizer may later classify this library only after verifying the owner-identified TAKATAK Knowledge/Ollama endpoint, authentication, data locality, cost controls and tenant boundaries, and after explicit client consent. Classification is additive metadata and must not overwrite or move originals.
