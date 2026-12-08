# FINALISATION refresh — 2026-12-08 14:42 HNE — current live release verified

**Current main = production:** 7a2f78d240d3f487dca69501aa7899ea4a5522c6. Exact-main CI 48062571817 PASS; artifact validation 48064780515 PASS; Guardian runs 48108996046, 48121208332, 48133172796, 48144938806 PASS and attest X-TAKATAK-Release = current main with database/Supabase readiness. The requested earlier 5aadf092… is included in the deployed main ancestry; use current main SHA for all future release checks.

The Coolify deploy workflow 48064780361 failed its 30-minute wait, but later Guardian proof confirms the exact release was served by 16:41 UTC and hourly thereafter. Treat this as a wait-window false negative, not a failed live release. Staging audit 48064780346 passed audit-only (0 external applied, 0 approved pending, no mutation); staging build/deploy 48065003828 passed. No production migration was run.

## Remaining owner gates — do not bypass
1. **Production migration/backup:** owner approves protected backup/restore and DB connectivity/reconciliation before any production migration, including #533 growth-experiments P1. No prisma migrate resolve/deploy without approval.
2. **Workspace Files #519:** behind current main and non-mergeable; private bucket + schema migration + existing Prisma history reconciliation require owner approval. Basic known-signature scanner is not full antivirus.
3. **Meta/Threads:** owner Meta permission + authorized business account + one approved real post and remote receipt.
4. **Stripe:** signed test event and successful verified webhook receipt. Do not substitute unsigned 400 rejection.
5. **Scheduler:** get one non-duplicate production execution with route-level receipts. Runs 48066717582 and 48100264623 say “Scheduled work was already reserved by another trigger”; no downstream receipt proved here.
6. **Workspace integrations:** set owner-authorized Social workspace allowlist/subscription; activate Food Hub in the correct workspace or set FOOD_HUB_CLIENT_ID; configure FACTURATIONS_INTEGRATION_ENABLED and required origin/issuer/audience/business ID/HMAC secret; activate Ads subscription/publishers and provider credentials.
7. **Lab / Knowledge:** owner/infra approves Open WebUI frame origin and SSO approach; create/verify knowledge.takatak.ca DNS.
8. **Real client journey:** owner supplies a dedicated client account or runs the authenticated path; anonymous Guardian checks are not enough.
9. **Plugins:** owner decides Connectors parity vs a new plugin registry and approves migration if needed.
10. **Mobile app stores:** owner handles store-console submission/review; don't claim Google Play/Huawei/iOS publication without public listing proof.
11. **Draft features not live:** #544 R2F privacy ledger migration, #541 membership/revocable auth, #534/#535 Intelligence manager/lifecycle remain draft/default-off and owner-gated.

**Already completed:** #543, #536, #545 and docs-only #547 merged; current main CI, artifact, production SHA/readiness and staging audit evidence listed above. Do not report 100% until all owner gates and the real client/provider receipts are closed.

— signé : GPT-6 @ ChatGPT · 2026-12-08 14:42 HNE

---
# FINALISATION executable queue — 2026-12-06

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
- [ ] Connect bounded Ollama classification only with provider-specific consent and cost/credit caps, zero auto-move on failed classification; implement approvals as metadata association only.
- [ ] Review existing billing USD20/month add-on product/tax/trial/refund/expired status, test webhook idempotency and enforce server entitlements; no charges until live proof and owner payment launch approval.
- [ ] Verify authentic production served commit + real client journeys/undo, then move flag from OFF only for the approved canary workspace.
