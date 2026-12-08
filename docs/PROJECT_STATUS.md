# FINALISATION checkpoint — 2026-12-08 14:42 HNE (GPT-6 @ ChatGPT)

**Current main and production are now aligned:** main = 7a2f78d240d3f487dca69501aa7899ea4a5522c6 (PR #547 merged after #536/#545). Exact-main CI run 48062571817 SUCCESS; exact production artifact validation 48064780515 SUCCESS. Staging migration audit 48064780346 SUCCESS in audit-only mode: project ref verified, 0 externally applied migrations, 0 approved pending migrations, no staging mutation; six unrelated pending migrations are explicitly outside that AHMV gate. Staging build/deploy run 48065003828 SUCCESS (staging evidence only).

**Production proof:** Guardian public smoke 48108996046 at 2026-12-08 16:41 UTC and repeats 48121208332, 48133172796, 48144938806 (through 19:41 UTC) all SUCCESS. The public X-TAKATAK-Release exactly equals 7a2f78d240d3f487dca69501aa7899ea4a5522c6; health, process, database, Supabase, TLS certificates, login HTTP 200, anonymous dashboard redirect, www HTTP 200 and safe lead-intake refusal all passed. This proves the requested 5aadf092… is included in the later deployed main ancestry, but the correct release to certify is current main 7a2f78d…

**Deployment workflow nuance:** Coolify run 48064780361 was marked FAILURE because it did not observe the release header within its 30-minute wait. The exact release was subsequently observed by Guardian at 16:41 UTC and reconfirmed hourly. Therefore the runtime release is verified; the workflow's 30-minute readiness window produced a false-negative relative to the later observed live state. Do not describe that failed workflow as a successful run.

**Scheduler nuance:** scheduled runs 48066717582 and 48100264623 were SUCCESS at the Actions level but both logs say “Scheduled work was already reserved by another trigger.” They do not prove downstream production route receipts. CRON_SECRET is present in the workflow environment (masked), but a distinct truthful production route receipt remains unverified.

**Owner-only gates remain; do not claim 100%:**
1. Production Prisma migration train / #533 growth-experiments schema: owner-approved protected backup/restore point and production DB connectivity/reconciliation required before any production migration. No production schema mutation performed.
2. PR #519 Workspace Files: migration + private bucket/schema rollout and a fuller antivirus/quarantine decision; PR remains open, behind main, non-mergeable. No migration/bucket mutation.
3. Meta/Threads: owner authorization/business account grant and one explicitly approved real post with remote ID/permalink receipt.
4. Stripe: one signed test event/verified webhook receipt. Unsigned webhook rejection alone is not a positive signed-path proof.
5. Production scheduler: obtain a non-duplicate run with real route receipts; current two schedule runs only report already reserved.
6. Workspace/provider setup: Social workspace allowlist or paid subscription; Food Hub owner activation/client ID; Facturations runtime config + owner-generated HMAC secret; Ads subscription/publishers and provider authorizations.
7. Lab: owner/infra must authorize Open WebUI framing and choose SSO/automatic accounts; Knowledge subdomain DNS still absent.
8. Client journey: a real owner-provided client test account or owner-run authenticated journey is required; anonymous Guardian does not prove signed-in customer workflows.
9. Plugins: owner decides whether Plugins means managed Connectors (current partial path) or authorizes a plugin registry migration.
10. Mobile stores: owner console submissions/approvals; Amazon listing is documented, other stores not verified as published.
11. Drafts remain not LIVE: #544 R2F privacy-rights migration (not applied), #541 auth membership/revocable sessions incomplete, #534/#535 Intelligence P1b/P2a default OFF and depend on #533 migration.

Merged in current main: #543 dashboard audit, #536 Loi 25 / FR-EN-ES, #545 dashboard/plugin/social/ads/reviews fixes, #547 mobile store audit docs. No secrets exposed; no production migration or provider publication performed.

**Certification:** exact current-main SHA is LIVE and healthy. TAKATAK is NOT yet certifiable “100%” while the owner gates above remain open. — signé : GPT-6 @ ChatGPT · 2026-12-08 14:42 HNE

---
# FINALISATION checkpoint — 2026-12-06

**Refresh — 2026-12-08 00:30 UTC (Claude, cloud session, read-only verification):** main is `53fef8c6f4c10b7f7c61fa56e431287adc02d747` (#539 docs and #540 Coolify 30-minute wait window merged 2026-12-07 22:40 UTC). Production `X-TAKATAK-Release` = that SHA at 2026-12-08 00:27 UTC, `/api/health/ready` ok (process, database, supabase); it served `2ddfbb9e` (#539) from ~23:08 to at least 23:26 UTC, so the Coolify rollout of the last commit took longer than the 30-minute window (run `47938151991` red) — observed, cause not confirmed. Post-merge checks of #453 and #456 passed: `/domain` shows CA$26.39/yr and `/transfert` CA$100 one-time, `qa:checkout-self-serve` 16 checks and `qa:package-payment` 26 checks pass, unsigned POST to `/api/billing/website-orders/webhook` returns 400 ("Missing Stripe signature."), `WEBSITE_PACKAGE_PAYMENT_ENABLED` is empty in `.env.example` (off by default). The daily "TAKATAK site prices match billing" run `47956788642` on `53fef8c6` succeeded. Owner gates unchanged (IPv4/pooled production DB host and #533 migration, Threads authorization and approved live post, signed Stripe test event). Signed: Claude (cloud).

**Refresh — 2026-12-07 (Taktak):** Current merged main code SHA is now `5d5645540037317899e72cb9e3cc4b34bf31d975` (PR #537; PRs #532 and #533 also merged since this checkpoint). Production served `75a033bd` after its build finished (PR #537 commit note), which supersedes the Dec 6 deploy state below (secrets empty / production not proven) for the deploy path. The staging migration-history drift and the other owner gates below remain as recorded.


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
