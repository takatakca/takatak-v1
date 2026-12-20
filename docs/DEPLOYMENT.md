# TAKATAK V1 — Deployment

2026-12-13 UTC — At 01:50 UTC the production readiness endpoint returned HTTP 200 with release 9ab5e0c. The dashboard redirected the unauthenticated browser to sign-in. Verify the new commit after promotion. New billing links require UPMIND_BRAND_ID or NEXT_PUBLIC_UPMIND_BRAND_ID. No credential value is recorded. Signed Codex.

Guardian observation — 2026-11-07T20:43Z. `X-TAKATAK-Release` on `https://takatak.ca/api/health/ready` was `6488d57e24885011034ff95b3578646f39d86ce6`. DNS for both `takatak.ca` and `www.takatak.ca` was 209.145.49.63. The apex certificate is Let's Encrypt for `takatak.ca` only, valid through 30 January 2027. `www` served `CN=TRAEFIK DEFAULT CERT` and Coolify 503. Do not treat a skipped GitHub production job as proof that native Coolify stayed still. Signed: TAKATAK GUARDIAN.

## Verified architecture and constraints
Actual takatak.ca target on 2026-11-07: VPS1 209.145.49.63, Coolify application lt05flq7furdzxfqtmfmujek, repository main, root Dockerfile, internal port3000. The older VPS2 application is not the current DNS target. Preserve both existing configurations and mail/DNS. Native Coolify webhook deploys pushes serially; GitHub skipped deployment jobs do not mean native deployment is disabled.

## Operator prerequisites
Exact reviewed revision, complete green Node22 CI, no unreviewed schema delta, healthy current release and retained rollback image/configuration. Review actual database backup/migration state before any schema operation. Credentials stay in the existing private runtime; never emit their values. Current integration adds no migration or startup migration command.

## Authorized promotion procedure
The owner expressly authorized reviewed merges/pushes/deploys one repository at a time. Merge the tested integration without force-push, let the existing native deployment queue complete, and verify image/source SHA, trusted HTTPS and process/database/Supabase readiness. Preserve existing workers/flags and do not activate providers or payments. If health regresses, use the retained previous verified image/configuration through the same controller. A successful public health probe does not prove authenticated tenant isolation or provider delivery.

Current release checkpoint — 2026-11-07T08:31:19.480459+00:00. Signed: Codex @ ChatGPT Work. This current checkpoint supersedes dated release-status assertions below; all prior main notes are preserved. Tracking: https://github.com/takatakca/takatak-v1/issues/259

---

## Earlier notes preserved

# SEO integration release — TAKATAK V1

This is a **SEO-scope supplement**. The general release runbooks remain `docs/TAKATAK_PRODUCTION_PROMOTION.md`, `docs/TAKATAK_V1_ENVIRONMENT_MATRIX.md` and `WORKLOG.md`.

1. Review PR #182 after its CI completes. **Do not merge or deploy V1** from another agent: the coordinator owns approval, migration gates and production promotion.
2. Deploy and verify the separate `takatakca/SEOTAKATAK` Node/Coolify service under its own approved database/release gate. Its `/ready` must prove DB connectivity.
3. Configure only in the V1 server runtime `SEOTAKATAK_API_URL` (trusted HTTPS origin) and `SEOTAKATAK_SIGNING_KEY` (same secret as SEO service, >=32 chars). Never put these in `NEXT_PUBLIC_*`, source or browser.
4. Existing Google integration needs `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` and client verified domain-linked Search Console property grants. No new OAuth user authority.
5. Coordinator promotes the validated V1 release. Smoke: unauthenticated tool redirects to TAKATAK login; client A sees only its sites and CSV; client B cannot read A by URL guessing; viewer cannot manage; linked verified GSC import works; unlinked GSC import fails safely; V1 other SEO pages remain functional.
6. Confirm actual V1 and SEO service running SHAs from release records. Until both have been checked, the integration is NOT live.

External requirements (no guessed values): Coolify application/token, approved DB/migration and V1 coordinator authority.

### New domain-ownership schema gate

Backend `sql/0002_domain_verification.sql` must be reviewed and applied in the authorized SEOTAKATAK DB **after** `sql/0001_seo_core.sql`. Test /v1/sites/:id/verification, /start and /check through the V1 workspace. The DNS host is `_seotakatak.<registered-domain>`, the TXT value is `seotakatak-verify=<random-token>`. Pending/incorrect/expired TXT must never appear as verified. The V1 forms must remain visible only to managers and must report unavailability truthfully before schema/runtime readiness. No V1 database migration is introduced by this feature.

### Additional V1 QA before coordinator promotion

Test content briefs for authorized client A (create + list, draft-only). Ensure client B cannot read/write A's site by changing siteId and read-only users cannot submit content briefs. The form must never claim that a draft was published. Recheck latest full V1 CI run after the `4f70342c` lint fix. SEO backend production `/ready` now checks migrations 0001 and 0002; Coolify still requires operator-provided environment settings.

### SEO site deletion smoke (approved staging only)

After backend Coolify and database approval, test the new portfolio's "Remove this SEO site" form on a disposable owned test site. Wrong domain and unchecked consent must fail; manager from another workspace must not see or delete it; authorized deletion must remove that site's SEO opportunities, prospects and briefs while leaving the TAKATAK identity intact. The `SEOTAKATAK` backend has mock/HTTP tests but **no approved production DB migration or deployed proof** yet. V1 PR #182 remains coordinator-only release.

### SEO editorial review release gate

Backend schema now proposes SQL `0003_brief_editorial_review.sql` (after 0001 and 0002). Apply solely to owner-approved existing/non-billable staging database first. Verify `/ready` rejects missing review columns, one draft can be approved/rejected only once, another tenant's manager receives no write access, and reviewed_by profile ID stays server-only. V1 PR #182 remains coordinator-only merge/release. Human approval does not automatically publish content.

### SEO site JSON snapshot smoke

After an approved backend database/HTTPS deployment and coordinator-approved V1 PR merge, sign in as client A with `view_reports`. In `/dashboard/seo/portfolio/{siteId}` download the JSON snapshot. Validate `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, `format:seotakatak-site-snapshot`, `coverage.guaranteedComplete:false`, up-to-200 collection caps, and no `verification_token` or `reviewed_by`. A read-only import token, anonymous browser or client B must not retrieve client A data. The snapshot does not include TAKATAK master account records or all SEO history. No live data was exported during development.

### Paginated workspace SEO JSON export smoke

On an approved staging-only SEO backend with migrations and current client A/B accounts, visit `/dashboard/seo/exports` under client A and `view_reports` permission. Download every page of sites, opportunities, prospects and briefs from `/api/seo/workspace/export/[collection]?offset=N`, following `nextOffset` only while `hasMore=true`; verify private/no-store headers, no reviewer IDs/DNS secrets and no rows belonging to B. A viewer lacking `view_reports` must not access export UI or route; an import-only backend token must be forbidden. When there are more than 200 rows, verify the second page continues correctly and no response exceeds its fixed page limit. No live export, migration or deployment is claimed.

### SEO deletion receipts release gate — PR #196

V1 only supplies the authorized UI/bridge; the SEO API is a separately deployed Docker service. The owner must first approve an existing/non-billable Supabase project and migrations 0001→0002→0003→0004, configure a Coolify HTTPS app and GitHub production vars/secrets, and verify the backend `/ready` on the exact commit. The PR #196 manager dashboard at `/dashboard/seo/deletions` may merge/deploy only via TAKATAK V1's designated coordinator after complete CI. In approved staging: confirm viewer denied, another client B sees no A receipts, fake/invalid offsets rejected, and an authorized manager sees actual receipt counts after deleting a disposable test site. It is an operational log, not an erasure compliance certificate. Do not run SQL against TAKATAK's master identity database or publish a fake receipt.

### Latest release status (2026-10-16)

PR #196 full branch CI passed: SHA `90f8fdeef6ea499e99f796c3563cefa4f6c8a6e9`, run `38884438610`; the PR is open and ready for V1 coordinator review, not merged. The SEOTAKATAK backend main SHA `b41eae7f4981f325668065ce4fc4e7e3a5860710` passed CI `38885243320`, but Coolify deploy `38885295728` failed. Owner-approved SQL 0004 and live /ready plus two-tenant staging deletion audit are still mandatory.


## AI File Organizer guarded release note — 2026-11-16
Source PR #331 is merged at `c6b6bbcd`; its protected organizer filing migrations exist **only in GitHub source**, not confirmed against the actual production database. Native filing UI branch `feat/ai-file-organizer-native-inbox-20261116` adds manual record/review/change/undo with no file or AI side effects; source CI still pending. The feature gate `TAKATAK_AI_FILE_ORGANIZER_ENABLED` stays OFF. Next operator-only live step is a non-destructive verified database schema + backup review, then the relevant ordered migrations with explicit authorization, signed-in two-workspace tests and served-SHA proof. Never infer a live feature from main push, GitHub CI, or a skipped CI deploy job. USD20 billing remains OFF; no content bytes are uploaded/moved by this feature.

## R2F privacy rights update — 2026-12-08
PR #544 draft, branch feat/r2f-privacy-rights-20261208. Implementation now includes signed integration endpoint POST /api/v1/integrations/r2f/privacy (SMTP email OTP, PostgreSQL challenge/request/event ledger, access export, marketing withdrawal, rectification/deletion intake), plus staff GET/PATCH /api/v1/privacy/requests and /dashboard/r2f-privacy with client-scoped manage_integrations permission, trusted-Origin writes, status history, AuditLog and notifications. Composite (requestId,clientId) FK prevents cross-tenant event attachment. Spanish preferredLanguage es added. Migration has RLS on all three privacy tables and is source-only.
R2F client PR #16 draft: CI 47997350189 SUCCESS, 68/68 tests, 14/14 files; latest client head 7260768550b8357a554276986da3d598e1743b36 includes a minor privacy-contact link/copy correction, new CI not yet returned. Master PR #544 latest head 5014ce0505f1561c99f09e49b0b6662a24660af4; CI 47998065600 was queued for prior head, latest-head certification still pending. Earlier run 47996289427 failed Security Advisor before RLS was added; do not count it as final.
Boundaries: email OTP is mailbox control, not full TAKATAK Auth session or government ID; phone-only records unsupported. Access includes R2F Leads only and auto-fulfils <=500 records; larger requests remain pending. Marketing consent withdrawal updates only lead metadata. Rectification/deletion are manually handled in staff dashboard; no automatic deletion. Retention schedule, recipients/processors, full data inventory and verified contact details remain owner decisions. SMTP env/integration secrets are not visible or verified; API disabled by default. No merge, production migration, deployment, customer POST or customer OTP email sent.
Next: certify latest master CI including ephemeral PostgreSQL tests; fix all failures; owner to verify SMTP/integration secrets, retention/recipients/contact, then separately authorize merge/migration/deployment. R2F popup remains blocked because /connexion explicitly says no customer account creation and no approved discount amount is in project notes. Production /health and /health/integration were inaccessible via web in this session; issue #11 remains open with prior 503 unconfigured.
