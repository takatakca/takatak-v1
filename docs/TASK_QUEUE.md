## 2026-12-14 — SEOTAKATAK snapshot history CSV bridge

- [x] Implemented, on isolated draft branch only: server-side, tenant/site-scoped history list and immutable snapshot CSV download; strict route and report-permission checks; redirect refusal; `text/csv` validation; 2 MB streaming limit; private/no-store routes; dashboard links and pagination; static QA assertions.
- [ ] Obtain exact-head V1 CI result for `feat/seotakatak-snapshot-csv-bridge-20261214`; fix any failures and open/maintain draft PR for coordinator review.
- [ ] Synchronize/review backend SEO PR #15 and obtain an approved production release; its current HEAD is still a draft and the production workflow is skipped.
- [ ] Owner-controlled: reconcile authoritative DNS; confirm actual vps1 public IPv4; configure host route and valid TLS certificate; prove `/health=200`, `/ready=200`, anonymous `/v1/sites=401` over trusted HTTPS and exact served SHA.
- [ ] DB owner to approve the existing PostgreSQL/PostgREST target, backup/restore, migrations 0001–0005 and runtime grants; approve optional migration 0006 and history retention/feature flag separately.
- [ ] After coordinated release only, run signed tenant A/B checks and verify history list + CSV downloads; do not enable scheduled crawling or retention automatically.

# FINALISATION executable queue — 2026-12-06

2026-12-13 UTC — After CI, compare the release header on /api/health/ready with merged main. Confirm the private dashboard, existing billing account and filters in an authorized session. No code by email, sign-out, payment or production data migration. Signed Codex.

**Refresh — 2026-12-07 (Taktak):** main is now `5d5645540037317899e72cb9e3cc4b34bf31d975` (PRs #532, #533 and #537 merged since this queue was written). Gate 1 below is superseded for the deploy path: production served `75a033bd` through the exact-SHA workflow after its build finished (PR #537 commit note), so the two Coolify production secrets are no longer the recorded deploy blocker. Gates 2–6 remain as recorded.


**Completed by agent:** PR #530 merged to main `7dbaae67b5df7caa08aee15a829e43c7fbf279f1`; exact-main CI `47668041388` PASS; immutable artifact validation `47668920539` PASS; public FR/EN Chromium smoke PASS. The obsolete `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED` switch has been removed from the production workflow.

**Owner-only gates — parked, do not block other engineering:**
1. Add GitHub **production environment secrets** `COOLIFY_TAKATAK_DEPLOY_WEBHOOK` and `COOLIFY_TAKATAK_API_TOKEN`. Verified deploy run `47668920587` failed closed only because both were empty. Then rerun the exact-main production deploy and require `/api/health/ready` to prove the served release SHA plus database/Supabase readiness.
2. Reconcile staging Prisma history: staging reports applied `20261201010000_workspace_files`, absent from main. Do not use `prisma migrate resolve` or apply #519 until the owner/database history is identified and approved. #519 also requires its private storage bucket.
3. Confirm production `CRON_SECRET` matches the runtime and obtain one truthful production scheduler receipt.
4. Complete Meta/Threads permission/business-account owner authorization and one explicitly approved live provider post with remote receipt.
5. If Phone2 is to be activated, set `PHONE2_WEBHOOK_SECRET` and configure the Zapier POST; receiver code is already merged and does not call externally by itself.
6. Keep #518 parked until privacy/consent and a real LIVE runtime path are owner-approved; its prior source-only “feature OFF” state is not a LIVE deliverable.

**Do not re-add:** `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED`. The production workflow now starts automatically after successful current-main CI and fails loudly when required production secrets are absent.

Signed: Taktak

---

# TAKATAK V1 — Executable Task Queue

## Current P0 — Social Manager production release (2026-12-05)

**Code status:** merged to main; exact-main CI green. **Production status:** deployment and provider live verification still pending.

1. Owner configures repository variable `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED=true` and production environment secrets `COOLIFY_TAKATAK_DEPLOY_WEBHOOK`, `COOLIFY_TAKATAK_API_TOKEN`. This enables recurring deployments after successful main CI. Do this before the next main push.
2. Owner confirms repository secret `CRON_SECRET` matches the value in the Coolify production runtime.
3. After the next successful main CI, verify the Coolify deployment is healthy and that `https://takatak.ca/api/health/ready` reports the exact deployed `X-TAKATAK-Release` SHA and database/Supabase readiness.
4. Manually run `.github/workflows/production-scheduler.yml` once after deployment. Verify `/api/cron/social-sync-jobs`, growth agents, studio agent and hourly review/report routes return successful, truthful receipts. The scheduler can process approved due work; it is not a mock/test call.
5. Complete the owner-controlled Meta permission grant for Threads, connect the authorized business account, and verify one explicitly approved real post using the provider's remote ID/permalink receipt.
6. Keep cPanel `release-production.yml` unused for this app while Coolify remains the active documented production target. Do not merge stale PR #482 (113 commits behind); it is an optional scheduler cutover requiring separate rebase/review.

**Release evidence:** main `50ef07d1`, CI `47493232190` passed 142/142 steps, artifact `15921852939`. The artifact is tied to this SHA; if main advances, use the new main CI result and exact release revision. No production deployment or live provider post is claimed yet.

## Safe work cycle
Review current main, AGENTS, WORKLOG, active PRs and foodhubca#105 before changing files. Respect active Social/Studio ownership. Reconcile reviewed changes on a separate branch, preserve newer source and all agent notes, run focused and complete CI, merge only the reviewed tested revision, then verify the actual runtime SHA and readiness. Leave signed before/during/after GitHub and Drive notes.

## Current next actions

Guardian, 2026-11-07: keep the public smoke on its branch until CI is green. The owner, not an agent, attaches `www.takatak.ca` in Coolify and replaces the Traefik default certificate. Do not change the release-workflow concurrency groups in this audit; the release coordinator still owns that cancellation behavior. No test account was available, so sign-in, dashboard contents, and payments remain unverified.

Finish integration checks, publish the review branch and observe Node22 CI. Reconcile any concurrent main changes before release. Let Coolify finish its existing serial queue; verify the resulting production SHA instead of starting a competing deployment. Drafts and integration/migration dependencies remain explicit separate work; no paid activation, social publication, DNS or live migration is implied.

Current release checkpoint — 2026-11-07T08:31:19.480459+00:00. Signed: Codex @ ChatGPT Work. This current checkpoint supersedes dated release-status assertions below; all prior main notes are preserved. Tracking: https://github.com/takatakca/takatak-v1/issues/259

---

## Earlier notes preserved

# REVEW review API follow-up — 2026-10-31

- Focused CI passed on 8c3cfb8 (https://github.com/takatakca/takatak-v1/actions/runs/41190779123); coordinator review/merge only.
- QMAPS agent: accept its signed [API handoff](https://github.com/takatakca/qmaps/blob/revew/review-api-handoff/docs/TAKATAK_REVIEW_API_HANDOFF.md), including scoped review/business reads and counterpart reply ownership checks.
- FLEXS agent: accept its signed [API handoff](https://github.com/takatakca/flexsca/blob/revew/review-api-handoff/docs/TAKATAK_REVIEW_API_HANDOFF.md), complete authorized business/lead/review feeds and dedicated credentials.
- Reverify blocked official API documentation, production approval, scopes and source content rights before unlocking Facebook/Yelp/Tripadvisor/other adapters.
- Gmail/Drive/30-minute email task: tools unavailable; not read/uploaded/scheduled. Copies are Drive-ready only.

— REVEW

# TAKATAK V1 — SEO integration queue (PR #182)

The general V1 backlog remains `docs/DEV-TODO.md`. This file tracks the additional SEO integration scope.

- [x] Public TAKATAK-branded directory and account registration link for 23 SEO tools.
- [x] Require TAKATAK session and active client workspace for tools/portfolio; repeat access checks in server actions and API.
- [x] Basic technical checkers, document generators, Google Index Inspection for verified properties.
- [x] Signed server-to-server portfolio bridge; server-only signing secret; `seo:import` scope separate from `seo:manage`.
- [x] Domain-matched, current-workspace-verified Search Console import button and error handling.
- [x] Summary and CSV download under V1's dashboard and tenant session.
- [x] Add actual client-scoped content brief creation and draft-only listing in site report.
- [ ] Add content editorial review / approval and approved CMS publishing only after verified ownership, product rights, audit trail and owner approval.
- [x] Build manager-scoped domain ownership UI with real challenge issuance, TXT display and DNS verification action; add CI contract coverage.
- [ ] Verify live DNS ownership after owner-approved SEO backend migration 0002 and production configuration.
- [ ] Check latest CI run for PR #182 and repair any regression.
- [ ] Coordinator reviews and merges PR #182; no non-coordinator direct main push/production deploy.
- [ ] Configure SEOTAKATAK separate approved database and Coolify HTTPS service; verify real server-to-server calls and two separate customer workspaces.
- [ ] Enable Google service account and verify Search Console property/domain evidence and quota failure paths end-to-end.
- [x] Implement tenant-safe editorial backlink prospect creation/list/status UI; never mark earned until independent verification.
- [x] Add signed manager-only brief approval/rejection with review reason and explicit not-published state.
- [ ] Obtain database approval for migration 0003 after 0001+0002 and test real draft-review transitions.
- [ ] Extend true backlink-provider evidence, original CMS publishing with verified ownership/consent and observed LLM citation integrations; don't label placeholders as live.
- [ ] Schedule imports with quota/rate limiting, per-site logs and approvals once V1 auth/go-live is stable.


- [x] Add a separate PR #196 with signed, tenant-scoped deletion receipt viewer for managers; preserve existing SEO portfolio and TAKATAK Auth.
- [x] Verify PR #196 code/docs full CI 38884438610 and mark ready for designated V1 coordinator review.
- [ ] Designated V1 coordinator reviews/merges PR #196, deploys approved V1 release and validates SEO staging/production receipts; not delegated to this development agent.
- [ ] Owner approves existing/non-billable SEO PostgreSQL and `sql/0004_site_deletion_receipts.sql` after 0001→0003; run manager/viewer/client B negative tests and disposable staging site deletion.
- [ ] Agree a written retention policy for SEO deletion receipts, backup purge/subject access and cross-product erasure boundaries before regulated use.


## AI File Organizer — real TAKATAK-V1 release path (2026-11-16)
- [x] Code: manager-only bilingual Studio settings/consent preview, existing owner/role/billing guard and CI-tested pure rules.
- [x] Code: tenant-limited audited filing proposal/decision metadata ledger (PR #331 integrated at `c6b6bbcd`), flag OFF.
- [ ] Review, test and merge native Studio filing inbox with Proposer / Approuver / Modifier / Refuser / Annuler and post-cancellation undo, branch `feat/ai-file-organizer-native-inbox-20261116`.
- [ ] Real protected production database backup + verified migration manifest for organizer policy, consent gate and approval ledger; no automatic migration or new table claim until actual production evidence.
- [ ] Provision dedicated private files bucket only with actual tenant RLS, upload limits, scanner/quarantine, retention/export/delete and source preservation; test on signed client A/client B.
- [ ] Verify the owner-identified TAKATAK Knowledge/Ollama endpoint, authentication, data locality and tenant boundaries; then integrate only with explicit client consent and bounded cost/credit caps. Never auto-move originals.
- [ ] Review existing billing USD20/month add-on product/tax/trial/refund/expired status, test webhook idempotency and enforce server entitlements; no charges until live proof and owner payment launch approval.
- [ ] Verify authentic production served commit + real client journeys/undo, then move flag from OFF only for the approved canary workspace.

## R2F privacy rights — 2026-12-08
Draft implementation PR #544, branch feat/r2f-privacy-rights-20261208 from main 9ebcf5b9. Master endpoint POST /api/v1/integrations/r2f/privacy uses existing HMAC integration and configured client UUID (tenant ID never from body); SMTP-only email OTP, PostgreSQL challenge/request/event tables, single-use five-minute OTP, three sends/hour, five attempts. Access returns matching R2F Lead data up to 500 rows; larger results remain pending/manual. Marketing withdrawal updates metadata.consent.marketing=false; rectification/deletion are recorded pending authorized review, not auto-executed. Spanish preferredLanguage fr/en/es added. Migration 20261208010000 is source-only, not applied to hosted DB. CI run 47996289427 Typecheck success; signed privacy/Spanish step success on prior run 47995650036; ephemeral PostgreSQL step still pending at last poll. Owner runtime gates: R2F_INTAKE_ENABLED, integration ID/secret, client UUID, SMTP settings; no secret values in docs. Remaining: CI final head, staff handling workflow/receipts, retention and recipients policy, complete data-store export, higher assurance for phone-only, R2F client PR #16 CI, no merge/deploy without owner go.

## R2F privacy rights update — 2026-12-08
PR #544 draft, branch feat/r2f-privacy-rights-20261208. Implementation now includes signed integration endpoint POST /api/v1/integrations/r2f/privacy (SMTP email OTP, PostgreSQL challenge/request/event ledger, access export, marketing withdrawal, rectification/deletion intake), plus staff GET/PATCH /api/v1/privacy/requests and /dashboard/r2f-privacy with client-scoped manage_integrations permission, trusted-Origin writes, status history, AuditLog and notifications. Composite (requestId,clientId) FK prevents cross-tenant event attachment. Spanish preferredLanguage es added. Migration has RLS on all three privacy tables and is source-only.
R2F client PR #16 draft: CI 47997350189 SUCCESS, 68/68 tests, 14/14 files; latest client head 7260768550b8357a554276986da3d598e1743b36 includes a minor privacy-contact link/copy correction, new CI not yet returned. Master PR #544 latest head 5014ce0505f1561c99f09e49b0b6662a24660af4; CI 47998065600 was queued for prior head, latest-head certification still pending. Earlier run 47996289427 failed Security Advisor before RLS was added; do not count it as final.
Boundaries: email OTP is mailbox control, not full TAKATAK Auth session or government ID; phone-only records unsupported. Access includes R2F Leads only and auto-fulfils <=500 records; larger requests remain pending. Marketing consent withdrawal updates only lead metadata. Rectification/deletion are manually handled in staff dashboard; no automatic deletion. Retention schedule, recipients/processors, full data inventory and verified contact details remain owner decisions. SMTP env/integration secrets are not visible or verified; API disabled by default. No merge, production migration, deployment, customer POST or customer OTP email sent.
Next: certify latest master CI including ephemeral PostgreSQL tests; fix all failures; owner to verify SMTP/integration secrets, retention/recipients/contact, then separately authorize merge/migration/deployment. R2F popup remains blocked because /connexion explicitly says no customer account creation and no approved discount amount is in project notes. Production /health and /health/integration were inaccessible via web in this session; issue #11 remains open with prior 503 unconfigured.

## Workspace file library and AI File Organizer — 2026-12-05
- [x] Carry forward the open #469 implementation onto current main; preserve legacy `workspace_files` and use brand-scoped `workspace_brand_files` / `workspace_file_folders`.
- [x] Use dedicated private `workspace-files` bucket (10 MiB app limit), server-only storage access, tenant+brand composite ownership, 60-second signed downloads.
- [x] Add uploader profile, SHA-256 integrity value, upload/folder/download audit entries, folder validation and DB isolation tests.
- [ ] Finish exact-head CI and hand successor PR to designated V1 release coordinator; no merge/deploy by non-coordinator.
- [ ] Verify production backup/restore evidence; reconcile unresolved `20261007190000_customer_intelligence_foundation` Prisma history before applying `20261201233500_workspace_files`.
- [ ] Confirm Coolify runtime `WORKSPACE_FILES_BUCKET=workspace-files`, then run signed-in A/B tenant+brand upload/download tests and verify audit entries.
- [ ] Add a real malware scanner and quarantine lifecycle; the current EICAR/executable signature screen is not full antivirus.
- [ ] Integrate uploaded file metadata/content with AI Organizer only after explicit workspace consent, bounded Ollama processing, source hashes/provenance and human approval. Keep original objects immutable; no auto-move.
