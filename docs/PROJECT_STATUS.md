## 2026-12-26 — Invitations d'équipe cassées en ligne, correctif en PR

Les liens d'invitation d'équipe et les liens du serveur MCP pointent vers `https://0.0.0.0:3000` sur takatak.ca. Le correctif et quatre autres sont sur la PR #684, ni fusionnée ni publiée (HOLD P0-15, #683). Détail : `docs/AGENT_HANDOFF.md`.

## 2026-12-25 — Code prêt en PR, publication retenue

La branche `claude/loving-faraday-pwv6sh` corrige des dépendances, la limite de requête KnowledgeAI, deux routes d'événements et la couverture CI. Elle n'est ni fusionnée ni publiée : le HOLD P0-15 (#683) et le reçu de sauvegarde et restauration (#675) restent requis. En ligne à 2026-12-25 21:05 EST : `c547944a`, readiness 200. Détail : `AGENT_HANDOFF.md`. — signé : Claude Code (ÉCRAN 1, agent takatak-v1) · 2026-12-25 21:05 EST

## 2026-12-21 — PR #678, phase A en attente

Correction documentaire de la consigne de retour arrière après migration réussie (P3012). Les cinq migrations et leurs contrôles restent inchangés. Aucune restauration de production certifiée par cette correction. — SOCIO, Agent Lévesque

# 2026-12-14 — SEOTAKATAK V1 snapshot CSV integration status

**Draft branch:** `feat/seotakatak-snapshot-csv-bridge-20261214` (from `d807861abd15748d081d37f6f33cae568382ae65`). New V1 code provides a tenant-checked snapshot-history listing and a separate immutable-snapshot CSV download route. The raw file bridge is private/no-store, rejects redirects, accepts only `text/csv`, applies a 7-second deadline and a 2,000,000-byte streaming limit, and signs with the selected workspace. The existing generic JSON bridge has not been relaxed. The dashboard lists saved snapshots with capture/expiry times and paginates. Static assertions were added to `qa:seo-free-tools`, which is already run by V1 CI. **Exact-head CI pending; draft branch only, not deployed.**

**External production status remains NO-GO:** newest GitHub-hosted DNS/SNI probe #11 attempt 12 (run `48832923642`, job `151619734901`, 2026-12-14 11:52 UTC) records delegated DNS NXDOMAIN and parent/child NS mismatch; both candidate IPs serve a default Traefik certificate without `seo.takatak.ca` SAN; trusted TLS GETs yield HTTP 000; insecure diagnostics show generic Coolify 503 for `/health`, `/ready` and `/v1/sites`. Thus `/ready` database/schema status is **not reached / not certified**, not a verified application 503. SEO main at `4c233d8301272a8fa4faf44645158a1789cfecc2`; production deploy #188 was SKIPPED. Backend history CSV remains on draft SEO PR #15; optional migration 0006/history feature flag remains separately owner-approved. Full evidence and exact owner gates: [snapshot CSV handoff](seo/SEOTAKATAK_SNAPSHOT_CSV_HANDOFF_2026-12-14.md).

Google Drive remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no mirror update is possible. No production DNS, TLS, Coolify, DB, migration or V1 runtime mutation was performed.

---

## Workspace plugins — 2026-12-10

11 December, 23:41 EST. The production readiness probe returned 200 on main d8df45db. The two fresh scheduled GitHub events detected existing reservations. The registry remains on #551. See #522 for operator evidence.

PR #551 adds workspace-specific settings. Its migration and service passed on disposable PostgreSQL 16.16. Production readiness returned HTTP 200 with the main SHA a6b859b during this pass. Issue #522 remains open for intermittent availability and the natural scheduler receipt.

# FINALISATION checkpoint — 2026-12-06

Public site, 12 December 2026. On 9ab5e0cc, the Spanish home used English metadata and all 10 Marketplace group links returned 30 results per domain. The proposed correction uses the existing public package IDs and includes the Spanish home and both legal pages in the sitemap. Confirm the actual behaviour on both domains after publication. Signed by Taktak / Codex.
2026-12-13 UTC — Removed the 5,000-product inventory pilot limit. The dashboard separates unavailable data from confirmed counts, preserves links to each source and displays the selected date range in FR, EN and ES. Newly linked Upmind accounts require a unique exact profile email and configured brand across a complete search. Signed Codex.

12 December 2026, 19:54 EST. #557. The Lab menu separates the user’s visible Open WebUI models from TAK-TAK relays. Local interaction checks cover 17 providers in FR, EN and ES, plus the outage fallback. Dashboard indicators and performance rows now link to their tools. Verify deployment separately. Live TAK-TAK reported seven configured text relays, not proof of inference. The separate Lab still needs recovery and signed-in verification. Signed Taktak / Codex Work.

11 December, 23:41 EST. The apex serves d8df45db. #565 passed CI 48724786678 before the mobile follow-up. The follow-up passed local header checks in three languages from 320 to 1440 px. The assistant accepts French and English prompts. The authenticated Lab flow remains blocked by HTTP 503.

11 December 2026, 00:51 EST. Production still serves main a6b859b. The apex readiness probe returned 200 and Lab /health returned Coolify 503. #551 and #565 are open PRs. For current deployment and scheduler evidence see issue #522, and for the Lab and dashboard language release see #557 and #565.

**Refresh — 2026-12-08 00:30 UTC (Claude, cloud session, read-only verification):** main is `53fef8c6f4c10b7f7c61fa56e431287adc02d747` (#539 docs and #540 Coolify 30-minute wait window merged 2026-12-07 22:40 UTC). Production `X-TAKATAK-Release` = that SHA at 2026-12-08 00:27 UTC, `/api/health/ready` ok (process, database, supabase); it served `2ddfbb9e` (#539) from ~23:08 to at least 23:26 UTC, so the Coolify rollout of the last commit took longer than the 30-minute window (run `47938151991` red) — observed, cause not confirmed. Post-merge checks of #453 and #456 passed: `/domain` shows CA$26.39/yr and `/transfert` CA$100 one-time, `qa:checkout-self-serve` 16 checks and `qa:package-payment` 26 checks pass, unsigned POST to `/api/billing/website-orders/webhook` returns 400 ("Missing Stripe signature."), `WEBSITE_PACKAGE_PAYMENT_ENABLED` is empty in `.env.example` (off by default). The daily "TAKATAK site prices match billing" run `47956788642` on `53fef8c6` succeeded. Owner gates unchanged (IPv4/pooled production DB host and #533 migration, Threads authorization and approved live post, signed Stripe test event). Signed: Claude (cloud).

**Refresh — 2026-12-07 (Taktak):** Current merged main code SHA is now `5d5645540037317899e72cb9e3cc4b34bf31d975` (PR #537; PRs #532 and #533 also merged since this checkpoint). Production served `75a033bd` after its build finished (PR #537 commit note), which supersedes the Dec 6 deploy state below (secrets empty / production not proven) for the deploy path. The staging migration-history drift and the other owner gates below remain as recorded.


**11 December 2026, historical migration review.** On main d8df45db the read-only preflight reported four blockers. This branch restores the missing workspace_files source and checks all 14 recovered SQL files by raw SHA-256 against completed history. All 14 matched the read-only snapshot. The unfinished and pending findings for 20261007190000 remain. Matt controls release.

- Current merged main code SHA: `7dbaae67b5df7caa08aee15a829e43c7fbf279f1` (PR #530). *(superseded — see the 2026-12-07 refresh above)*
- Exact-main CI run `47668041388`: **PASS**. Exact production artifact validation run `47668920539`: **PASS**. PR #530 public Chromium FR/EN smoke: **PASS**.
- Non-owner-gated work merged in #530: terminal social-publication failure alerts; Hosted Email → authorized live Upmind portal; OAuth access-log QA in CI; `/transfert` in public FR/EN browser smoke; secure Phone2 webhook receiver source; exact-SHA Coolify production delivery workflow.
- Production is **not proven on this SHA**. Run `47668920587` reached the Coolify deploy request and failed closed because GitHub production environment secrets `COOLIFY_TAKATAK_DEPLOY_WEBHOOK` and `COOLIFY_TAKATAK_API_TOKEN` are empty. The previous `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED` variable gate is no longer part of the production workflow.
- Staging migration audit run `47668920517` failed safely because staging reports applied migration `20261201010000_workspace_files`, which is missing from this checkout. Do not mark/resolve/apply migrations until the owner/database history is reconciled. PR #519's separate workspace-files migration/private bucket remains owner-gated.
- Other owner gates remain explicit: #518 privacy/consent/runtime decision; production `CRON_SECRET` alignment/scheduler receipt; Meta/Threads permission and first approved live provider receipt; Phone2 secret/Zapier wiring; provider billing/top-ups where applicable.
- Competitor benchmark: HighLevel's Social Planner can trigger workflows/notifications on failed posts; TAKATAK now creates a deduplicated in-dashboard notification only when a publication reaches terminal provider failure or requires reconnect. Retryable attempts remain silent until exhausted.
- **No “project completed 100%” claim is valid while the production secrets, exact live SHA/readiness, migration-history reconciliation and owner-controlled provider receipts remain outstanding.**

Signed: Taktak

---

# TAKATAK V1 — Project Status

## Current Social Manager P0 checkpoint — 2026-12-05

- Current main: `50ef07d1356c4b9e6fbd34e07f112a5775692809`.
- PR #504 merged; it includes PR #506's reschedule/replay fix. PR #500's PostgreSQL SQL-NULL lease correction is also present. Stale #502, #503 and #505 are closed.
- Exact-main CI run `47493232190` passed all 142 steps. The production build and clean artifact startup succeeded. Artifact ID `15921852939` belongs only to this SHA.
- **Not live on the current main revision yet.** The active production runbook is `docs/COOLIFY_DIRECT_PRODUCTION.md`. The Coolify production workflow skipped because `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED` is not `true`; the manual Coolify image build `47493662609` did not push or deploy.
- Owner release configuration: repository variable `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED=true`; production environment secrets `COOLIFY_TAKATAK_DEPLOY_WEBHOOK` and `COOLIFY_TAKATAK_API_TOKEN`; repository secret `CRON_SECRET` matching the Coolify runtime. Enabling the variable authorizes recurring main-CI-triggered production deploys.
- Scheduler: `.github/workflows/production-scheduler.yml` is the documented live route runner; no successful scheduled-run evidence was found in this audit. A manual hourly run is required after rollout.
- Provider state: Threads publishing grant code is present, but `threads_content_publish` still requires owner Meta authorization. No live social post receipt is verified.
- Optional PR #482 is a 113-commit-behind container-host scheduler cutover; do not merge it without a fresh rebase and a separate decision. The current documented scheduler remains GitHub Actions.

Guardian checkpoint — 2026-11-07T20:43Z. Production apex `takatak.ca` on 209.145.49.63 answered ready with database and Supabase ok at SHA `6488d57e24885011034ff95b3578646f39d86ce6`. The GitHub production workflow stayed skipped; native Coolify is what served that SHA. `www.takatak.ca` is not a working entry. Signed: TAKATAK GUARDIAN.

## Source of truth
GitHub main and exact CI/runtime evidence are authoritative. Initial main was 4706dad; owner-authorized coordination note 7c086815 and concurrent Facebook fix d21709e were preserved. PR #235 merged as bae2445. The separate codex/sequential-release-20261107 branch reconciles reviewed older changes; it is not yet merged or deployed.

## Release / live status
The actual takatak.ca DNS target is VPS1 (209.145.49.63), existing application lt05flq7furdzxfqtmfmujek. Native Coolify push deployment is active even though the GitHub Coolify workflow skips. Deployment of 7c086815 finished healthy; d21709e was building and bae2445 queued at inspection. VPS2 retains an older instance; do not create duplicate applications or change DNS. Database, Supabase and process readiness passed. No schema migration or provider activation is included in this reconciliation.

Current release checkpoint — 2026-11-07T08:31:19.480459+00:00. Signed: Codex @ ChatGPT Work. This current checkpoint supersedes dated release-status assertions below; all prior main notes are preserved. Tracking: https://github.com/takatakca/takatak-v1/issues/259

---

## Earlier notes preserved

# REVEW reputation scope — 2026-10-31

Implementation on `codex/review-ecosystem`: unified private first-party/Google/QMAPS view in the existing master dashboard; source-capability inventory covers 12 review/social platforms; scoped CSV and existing AI draft queue integration. QMAPS/FLEXS API request notes published on their `revew/review-api-handoff` branches. Source CI passed on 8c3cfb8 (https://github.com/takatakca/takatak-v1/actions/runs/41190779123); code is not merged/deployed and external vendor APIs are not newly connected. Google Drive note upload and email coordination remain unavailable to this session. [Evidence and limits](REVEW_REVIEW_ECOSYSTEM.md). — REVEW

# TAKATAK V1 — SEO integration status (scoped report)

This document records work on SEOTAKATAK integration only. For all other V1 modules, consult `WORKLOG.md` and `docs/DEV-TODO.md`.

2026-10-15 — PR **#182** open (`feat/seotakatak-free-tools-20261015`). TAKATAK V1 retains exclusive identity / client authority. Public `/free-tools`, private `/dashboard/seo/free-tools`, portfolio, verified Google Search Console import, tenant-scoped site summary and CSV export have been implemented on the PR branch. The original V1 Growth Suite SEO audit and Social UI are unchanged.

**Not deployed**: this PR must be merged by the designated coordinator after CI, then promoted using V1's existing protected release procedure. The SEOTAKATAK API/database/HTTPS Coolify runtime is also not yet confirmed live. Provider-backed LLM citations and competitor/backlink metrics remain gated, not invented.

Update 2026-10-15: the separate SEOTAKATAK API reached green CI at `c1be583a`; its Coolify infrastructure blocker is tracked at `takatakca/SEOTAKATAK#1`. On the V1 PR branch, the signed evidence-summary/CSV integration and SEO-specific access tests were also added. Latest complete V1 build validation remains pending.

The SEO report now displays actual imported keyword rows with click/impression/position figures and a visibly labeled heuristic priority, besides the downloadable CSV. The backend Coolify deploy runner now compares the deployed commit to CI SHA, but no production SEO service is yet running to verify.

2026-10-15 update: editorial backlink prospect CRUD-lite workflow is present within each authorized site's report (create/list/update status). Only identified, researching, contacted and declined statuses are offered; links are not marked earned without provider verification. TypeScript CI found a duplicate permission import at commit `5a392d98`, corrected at `be53990e` and awaiting latest CI confirmation.

### Ownership verification (2026-10-15)

The approved PR branch now includes a manager-only DNS TXT verification card on each SEO site report. The backend issues a random 7-day TXT challenge and only confirms ownership when the exact live DNS record matches. This is a **pending integration**, not live proof: the separate backend needs approved `sql/0001_seo_core.sql` and `sql/0002_domain_verification.sql`, HTTPS Coolify and V1 runtime secrets before the card can work in production. No automatic CMS publishing is enabled.

### 2026-10-15 content briefs and latest CI correction

Client site reports now include an editorial content brief queue with an actual TAKATAK-signed server action that saves drafts into the existing SEOTAKATAK `seo_briefs` table. A brief cannot auto-publish or claim a live article; status is draft-only. The reviewer/approver and CMS publisher remain future deliverables. The first V1 CI pass after this feature hit a JSX unescaped-entity lint error; corrected at `4f70342cb30efd5316a054e93c17cd3c76204b98`. Final full CI must be rechecked. Backend rate limiting and schema-aware readiness pass on backend SHA `c1d7861f` (run `38799814574`); production not deployed.

## Latest SEO data-lifecycle update — 2026-10-15

PR #182 now provides a functional, server-validated "Remove this SEO site" action in the portfolio. It requires the manager permission, an active tenant, the exact hostname typed by the operator and a separate checkbox, then calls the signed SEOTAKATAK API DELETE route. The SEO API enforces tenant ownership and cascade-deletes its own keywords, backlink prospects and content drafts through migration 0001's foreign-key rules. TAKATAK master client/company records are **not** deleted. Backend code commit `6308c81f` passed CI `38841219269`. The V1 PR's initial CI discovered a JSX punctuation lint error, repaired in `417edac2`; final updated CI outcome must be verified separately. Nothing is deployed in production yet.

### Human editorial decision workflow (2026-10-15)

V1 PR #182 now displays real SEO brief review forms in each client-owned site portfolio, with manager-only action and backend `PATCH /v1/sites/:siteId/briefs/:briefId/review`. Managers may approve for further editorial planning or reject with a meaningful review note. The API records authenticated actor and timestamp but not in public list JSON. No approved brief is a published article. SQL 0003 must be approved/applied after 0001 and 0002 before production readiness passes; this is **not deployed**. V1 code SHA `3c891263` and CI need verification.

## SEO customer data portability (2026-10-15)

PR #182 now offers `Export site SEO data (JSON)` in an authenticated client's site report. A server-only TAKATAK bridge checks active client membership, `view_dashboard` and `view_reports`, verifies the site belongs to the current workspace, then obtains a signed, tenant-scoped SEO API snapshot. The Next route `/api/seo/sites/[siteId]/snapshot.json` sends a private/no-store attachment without exposing the signed backend JWT or secret. The backend allowlists fields to exclude DNS challenge tokens, reviewer internal actor IDs and future unrecognized columns. Explicit 200-row-per-category caps mean this is a **bounded snapshot**, not a complete workspace or regulatory data export. Backend feature SHA `24b2c1b4` CI `38843705978` passed. Newest V1 CI still requires final verification, and nothing has been deployed.

## Paged workspace SEO export — 2026-10-15

PR #182 now includes `/dashboard/seo/exports` and `/api/seo/workspace/export/[collection]`. An authenticated user with active TAKATAK `client_scoped` workspace and `view_reports` can select sites, Search Console opportunities, editorial backlink prospects or content briefs, then download successive private JSON pages of up to 200 records. Backend returns `hasMore` and `nextOffset`, validates collection and offset, filters tenant based on the signed server JWT, and requests an allowlist of safe database fields. The browser never receives the signing secret. Users must collect all pages; changes between pages can cause inconsistent coverage and **this is not a transactionally consistent account backup or a full TAKATAK cross-product export**. Backend SHA `fd0ff79f` CI `38844277527` passed; newest V1 CI status needs final confirmation. No production data exported during development.

## 2026-10-16 — SEO deletion receipt dashboard (PR #196, not merged)

A separate feature branch `feat/seotakatak-deletion-receipts-20261016`, [PR #196](https://github.com/takatakca/takatak-v1/pull/196) **draft**, extends the already merged SEO portfolio with a manager-only `/dashboard/seo/deletions` page. The server-only `getSeoDeletionReceipts` bridge accepts only a validated API path and a TAKATAK `client_scoped` workspace with `view_dashboard` plus `manage_integrations`. Requests are signed for the active tenant and return only receipt UUID, deleted site UUID, timestamp and deleted SEO child-row counts; the backend restricts `actor_subject` to its database. The page expressly says these operational receipts are not certified full erasure across TAKATAK products. No production SEO service is online: backend new SQL `0004_site_deletion_receipts.sql` has only been tested on disposable PostgreSQL, and Coolify secrets/approved database remain missing. **Do not merge/deploy without designated V1 coordinator authorization and green full CI.**

### PR #196 complete CI milestone (2026-10-16)

The deletion receipts V1 branch `90f8fdeef6ea499e99f796c3563cefa4f6c8a6e9` passed full GitHub CI run `38884438610`, including SEO contract tests, typecheck, lint, webpack and project validations. PR #196 was explicitly marked **ready for review** but remains open/unmerged; only the V1 coordinator may merge and deploy. The independent backend SEO source `b41eae7f` passed CI `38885243320`, but its Coolify production job failed and migration 0004 is not applied live. No production SEO receipts were verified.

## R2F privacy rights — 2026-12-08
Draft implementation PR #544, branch feat/r2f-privacy-rights-20261208 from main 9ebcf5b9. Master endpoint POST /api/v1/integrations/r2f/privacy uses existing HMAC integration and configured client UUID (tenant ID never from body); SMTP-only email OTP, PostgreSQL challenge/request/event tables, single-use five-minute OTP, three sends/hour, five attempts. Access returns matching R2F Lead data up to 500 rows; larger results remain pending/manual. Marketing withdrawal updates metadata.consent.marketing=false; rectification/deletion are recorded pending authorized review, not auto-executed. Spanish preferredLanguage fr/en/es added. Migration 20261208010000 is source-only, not applied to hosted DB. CI run 47996289427 Typecheck success; signed privacy/Spanish step success on prior run 47995650036; ephemeral PostgreSQL step still pending at last poll. Owner runtime gates: R2F_INTAKE_ENABLED, integration ID/secret, client UUID, SMTP settings; no secret values in docs. Remaining: CI final head, staff handling workflow/receipts, retention and recipients policy, complete data-store export, higher assurance for phone-only, R2F client PR #16 CI, no merge/deploy without owner go.

## R2F privacy rights update — 2026-12-08
PR #544 draft, branch feat/r2f-privacy-rights-20261208. Implementation now includes signed integration endpoint POST /api/v1/integrations/r2f/privacy (SMTP email OTP, PostgreSQL challenge/request/event ledger, access export, marketing withdrawal, rectification/deletion intake), plus staff GET/PATCH /api/v1/privacy/requests and /dashboard/r2f-privacy with client-scoped manage_integrations permission, trusted-Origin writes, status history, AuditLog and notifications. Composite (requestId,clientId) FK prevents cross-tenant event attachment. Spanish preferredLanguage es added. Migration has RLS on all three privacy tables and is source-only.
R2F client PR #16 draft: CI 47997350189 SUCCESS, 68/68 tests, 14/14 files; latest client head 7260768550b8357a554276986da3d598e1743b36 includes a minor privacy-contact link/copy correction, new CI not yet returned. Master PR #544 latest head 5014ce0505f1561c99f09e49b0b6662a24660af4; CI 47998065600 was queued for prior head, latest-head certification still pending. Earlier run 47996289427 failed Security Advisor before RLS was added; do not count it as final.
Boundaries: email OTP is mailbox control, not full TAKATAK Auth session or government ID; phone-only records unsupported. Access includes R2F Leads only and auto-fulfils <=500 records; larger requests remain pending. Marketing consent withdrawal updates only lead metadata. Rectification/deletion are manually handled in staff dashboard; no automatic deletion. Retention schedule, recipients/processors, full data inventory and verified contact details remain owner decisions. SMTP env/integration secrets are not visible or verified; API disabled by default. No merge, production migration, deployment, customer POST or customer OTP email sent.
Next: certify latest master CI including ephemeral PostgreSQL tests; fix all failures; owner to verify SMTP/integration secrets, retention/recipients/contact, then separately authorize merge/migration/deployment. R2F popup remains blocked because /connexion explicitly says no customer account creation and no approved discount amount is in project notes. Production /health and /health/integration were inaccessible via web in this session; issue #11 remains open with prior 503 unconfigured.

## Workspace files / AI File Organizer continuation — 2026-12-05

- Current main at continuation start: `b8de99f0c610c5a37d14f6f683fab84ad652ed33`. Original PR #469 is stale and unmergeable; current-main successor is draft PR #519 (`codex/workspace-files-current-main-20261205-v3`), with uploader/checksum/audit and disposable PostgreSQL QA. Exact-head CI is pending.
- Read-only production: legacy `workspace_files` table exists, 0 rows; brand library tables `workspace_file_folders` and `workspace_brand_files` do not yet exist. New migration `20261201233500_workspace_files` is not applied.
- Private bucket `workspace-files`: `public=false`, 25 MiB limit, MIME allowlist null, 0 objects. No Storage object policies target this bucket; all access remains server-only through signed 60-second downloads.
- An unresolved Prisma migration attempt for `20261007190000_customer_intelligence_foundation` remains in production history (42P07: `customer_profiles` already exists). Backup, schema reconciliation and coordinator approval are mandatory before applying any later Prisma migration.
- The file library's current signature screen is not full antivirus. AI Organizer still handles Studio proposals only; arbitrary uploaded-file classification is not implemented. No live migration, upload, AI processing, billing activation or production deploy is claimed.
