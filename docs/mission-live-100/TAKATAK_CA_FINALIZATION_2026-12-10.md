# takatak.ca — production finalization reconciliation

**Audit date:** 2026-12-10 (America/Toronto)  
**Status:** **NOT 100% FINALIZED — do not send the completion email.**  
**Canonical production repository:** `takatakca/takatak-v1`  
**Out of scope:** `takatakca/takatakbackend` (separate project chat), Food Hub and the other TAKATAK ecosystem repositories.

This is an additive, read-only evidence handoff. It does not authorize a merge to `main`, a production deployment, a database migration, a provider action, a customer message, or any payment.

## 1. Repository and release baseline

- `takatakca/takatak` is the legacy redirect/export repository. The canonical source for `https://takatak.ca` is `takatakca/takatak-v1`, deployed through Coolify.
- GitHub `main` was verified at **`a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1`**.
- Exact-main CI run [48162721838](https://github.com/takatakca/takatak-v1/actions/runs/48162721838) is `completed / success` for that exact SHA. This is source/build CI evidence, not a substitute for current production availability or authenticated E2E.
- The live-release runbook remains `docs/COOLIFY_DIRECT_PRODUCTION.md`: require exact served SHA through `X-TAKATAK-Release`, trusted TLS and `/api/health/ready` with process/database/Supabase all `ok`; a public page alone does not prove those conditions or tenant isolation.

## 2. Current public evidence

Evidence collected during this session and parallel project notes is deliberately separated by source:

1. **Public homepage:** the web reader successfully opened [https://takatak.ca/](https://takatak.ca/) on 2026-12-10 and returned the current public page, including FR/EN/ES controls, the services navigation and public pricing. This proves that the page was retrievable through that reader at that time; it does not certify every origin, API, or authenticated path.
2. **Readiness endpoint from this reader:** [https://takatak.ca/api/health/ready](https://takatak.ca/api/health/ready) returned a reader-side internal error. No HTTP status or JSON payload was obtained from this route through this channel. A local `curl` attempt also failed DNS resolution in this execution environment (curl code 6); neither failure alone proves a global production outage.
3. **Guardian production smoke:** run [48645963057](https://github.com/takatakca/takatak-v1/actions/runs/48645963057) completed successfully at 2026-12-10 20:58:09Z. The two more recent attempts, [48657786333](https://github.com/takatakca/takatak-v1/actions/runs/48657786333) and [48658393719](https://github.com/takatakca/takatak-v1/actions/runs/48658393719), failed before receiving an HTTP response. Their production-job logs show connection `ETIMEDOUT` to `31.220.96.134:443` and IPv6 `ENETUNREACH` to `2605:a144:2362:1936::1:443`, during the first health fetches in `scripts/guardian-public-smoke.mjs`. These are runner-to-origin transport failures, not evidence that the application returned a particular HTTP 5xx.
4. **Scheduler / database incident:** the production scheduler run [48651228659](https://github.com/takatakca/takatak-v1/actions/runs/48651228659) failed. Parallel Codex evidence recorded in [issue #522](https://github.com/takatakca/takatak-v1/issues/522) reports a scheduled reservation HTTP 503, a readiness response reporting database unavailable during the incident window, then a later one-off readiness HTTP 200 with process/database/Supabase all `ok` and the expected main SHA. The intermittent recovery is not a sustained recovery certificate; the next natural scheduler reservation/route receipts still need confirmation.
5. **Production DB/migration note from the parallel #522 investigation:** the read-only SQL observation recorded there reported 12 sessions / 60 max connections and no `workspace_plugins` table; the ledger recorded `20261201010000_workspace_files`, while PR #519 proposes `20261201233500_workspace_files`. These migration identifiers are distinct and must not be conflated. This session did not access Coolify or the database and did not apply or resolve any migration.

## 3. Work already owned by concurrent project chats — preserved

Do not duplicate or overwrite these active scopes:

- [Issue #522](https://github.com/takatakca/takatak-v1/issues/522): PostgreSQL/readiness 503 incident, Coolify/proxy correlation and first natural scheduler recovery. The next step already recorded there is operator-side log correlation and a successful natural scheduler pass.
- [PR #563](https://github.com/takatakca/takatak-v1/pull/563): public-homepage Services heading/accessibility correction. This session made no changes to its files or branch.
- [PR #555](https://github.com/takatakca/takatak-v1/pull/555): Social Manager release evidence and Meta/provider gates.
- [PR #558](https://github.com/takatakca/takatak-v1/pull/558): current-main project-status refresh.
- [PR #552](https://github.com/takatakca/takatak-v1/pull/552): production blocker handoff checkpoint.
- PRs #519 and #544 also update shared handoff/status/task-queue files and remain migration-gated. Other active lint, auth, plugin and intelligence PRs were left untouched.

At the time of this audit there were 17 open PRs. Multiple open PRs update the shared `WORKLOG.md`, `docs/AGENT_HANDOFF.md`, `docs/PROJECT_STATUS.md`, and/or `docs/TASK_QUEUE.md` (including #519, #544, #552, #555, #558 and #563). To avoid clobbering concurrent work, this branch adds this standalone record only; it does not rewrite those shared files. This addendum should be folded into the canonical notes after the active documentation PRs are reconciled.

## 4. Remaining executable queue and genuine owner/operator gates

1. **Stabilize and prove production readiness.** An authorized operator with Coolify access must correlate application/container and proxy logs for the readiness/DB 503 interval, confirm the correct existing database endpoint/configuration, then obtain repeated fresh HTTPS readiness checks with the exact `X-TAKATAK-Release` SHA equal to current `main`. Do not infer a cause from connection timeouts alone.
2. **Prove the scheduler recovers naturally.** After readiness is stable, observe the next scheduled reservation and its route-level receipts. Do not dispatch a run that could consume real due work without operator coordination. Record exact UTC times, run IDs, HTTP statuses, reservation identity and hourly history.
3. **Resolve migration state before schema work.** The production/staging migration registry and checked-out migration files must be reconciled against the actual protected backup/restore evidence. In particular, keep the two workspace-files migration IDs separate. PR #519's private bucket/schema and PR #551's `WorkspacePlugin` registry remain owner-controlled. Do not run `migrate deploy`, `migrate resolve`, create a table, or mutate history without explicit owner approval and verified recovery.
4. **Complete authenticated acceptance.** An owner-provided test client and staff account are needed for real sign-in, workspace access, two-tenant isolation, permissions and the core customer/staff journeys. Anonymous redirects and mock data are not equivalent.
5. **Complete provider receipts under the existing approvals.** Social/Threads permissions and an explicitly approved provider-confirmed post remain outstanding in the Social Manager track; any other provider, billing or messaging action must use the existing project-specific authorization. No test purchase/payment or customer send was made in this session.
6. **Close the current website PR safely.** PR #563 must pass its exact-head checks and receive owner/coordinator review. After its authorized merge/deployment, its own acceptance steps must verify the served SHA and run `python3 scripts/ops/audit-home-seo.py https://takatak.ca`. This audit does not duplicate or certify those checks.
7. **Reconcile the shared notes.** Once the open PRs affecting the canonical continuity files settle, incorporate this handoff/status/queue/worklog evidence into `docs/AGENT_HANDOFF.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md` and the top of `WORKLOG.md`. Do not force-push or overwrite another agent's work.

## 5. Drive availability

Google Drive was searched in the connected-app directory. The Google Drive connector is **DISABLED_BY_ADMIN** with installation policy **NOT_AVAILABLE** in this account, so Drive notes could not be read or updated from this session. No Drive write is claimed. The standalone GitHub addendum is the available handoff record.

## 6. Worklog record for this session

`2026-12-10 | GPT-6 @ ChatGPT | docs/takatak-ca-finalization-audit-20261210 → PR pending | read-only production reconciliation and additive handoff; canonical main a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1; main CI 48162721838 SUCCESS; public homepage retrievable through web reader; latest Guardian 48657786333/48658393719 runner-to-origin timeout; scheduler 48651228659 FAILURE with intermittent readiness recovery reported in #522; Google Drive disabled by admin | next: owner/operator stabilize Coolify/database readiness, prove next natural scheduler pass, reconcile protected migration history and complete authenticated/provider acceptance; do not send completion email until all pass`

**Actions not taken:** no changes to `main`; no production deployment, DNS/runtime configuration, secret handling, schema migration, provider connection/publication, customer message, purchase or payment. No completion email was sent. No local project tests were run by this documentation-only session; this branch must receive its own exact-head CI before any review/merge.

— GPT-6 @ ChatGPT, 2026-12-10


---

## 7. Fresh continuation — 2026-12-11 10:53 HNE

This section supersedes the 2026-12-10 operational findings above where the release, Guardian, browser and scheduler evidence has advanced. Historical failures remain in the record; do not erase them.

### 7.1 Current source / CI / deployment state

- Current `main`: **`d8df45db7059afe4b257b29bb9b797d7f353ed0c`**, signed documentation-only commit `docs(newbuy): record 2026-12-11 live verification and blockers`; it has no application code changes.
- Exact-main CI: [48733752379](https://github.com/takatakca/takatak-v1/actions/runs/48733752379) = **SUCCESS** for that exact SHA. Retained artifact: **16495394289**, `takatak-ci-d8df45db7059afe4b257b29bb9b797d7f353ed0c`.
- Production artifact validation: [48735592313](https://github.com/takatakca/takatak-v1/actions/runs/48735592313) = **SUCCESS** for the same SHA.
- The first exact-SHA Coolify delivery [48735592009](https://github.com/takatakca/takatak-v1/actions/runs/48735592009) failed after 96/96 polls: health and database/Supabase were OK but `X-TAKATAK-Release` did not match the requested SHA before the 30-minute window expired. This failure is historical, not the latest production truth.
- A later Guardian rerun [48727887752, attempt 3](https://github.com/takatakca/takatak-v1/actions/runs/48727887752) completed **SUCCESS**. Exact production job [150034787156](https://github.com/takatakca/takatak-v1/actions/runs/48727887752) at **2026-12-11 09:12:52 HNE** returned `blocking: []`; `apex_ready` = database and Supabase `ok`; `apex_release` = full exact SHA **`d8df45db7059afe4b257b29bb9b797d7f353ed0c`**; apex certificate trusted; WWW certificate trusted; WWW HTTP 200; lead intake enabled (empty probe rejected with 403 without storing anything). This clears the earlier release-convergence block at the time of that probe.
- Later GitHub workflow-run events [48810673832](https://github.com/takatakca/takatak-v1/actions/runs/48810673832), [48810673832] and [48815171567](https://github.com/takatakca/takatak-v1/actions/runs/48815171567) show the Coolify deploy job **SKIPPED**, with no steps executed. Do not treat a skipped deploy as a deployment receipt; no new deployment was needed to explain the later Guardian's exact-SHA proof.
- At 10:53 HNE the public homepage is currently retrievable in the web reader and visibly exposes FR/EN/ES controls, service navigation and live catalogue prices. This reader cannot fetch `/api/health` or `/api/health/ready`; use the dated Guardian job above for API/readiness evidence, not a fabricated HTTP status.

### 7.2 Natural scheduler and public journey receipts

- Natural production-scheduler events [48760918389](https://github.com/takatakca/takatak-v1/actions/runs/48760918389) (05:09 HNE) and [48769720888](https://github.com/takatakca/takatak-v1/actions/runs/48769720888) (06:05 HNE) completed **SUCCESS** on current main. Both GitHub runner logs say `Scheduled work was already reserved by another trigger`; those are successful backup contenders, not route-level work receipts by themselves.
- The latest read-only production DB/owner evidence recorded in [issue #522](https://github.com/takatakca/takatak-v1/issues/522) (comment at 2026-12-11 09:14 HNE) identifies `host_schedule` as the winning trigger through the **09:07 HNE** slot. It records hourly `growth-reviews-sync` and `monthly-reports` receipts at 07:07, 08:07 and 09:07 HNE on exact served SHA `d8df45db...`, each HTTP 200, failed=0. This database/AuditLog evidence is attributed to that parallel read-only investigation; this session did not independently connect to production SQL. **No newer host-scheduler AuditLog read is available in this session after 09:07 HNE**, so the next step is to refresh that read-only receipt.
- Public real-browser workflow [48462530113, attempt 2](https://github.com/takatakca/takatak-v1/actions/runs/48462530113) / job `150032448492` succeeded at 09:12:57 HNE: **34/34** page views HTTP 200, 17 French and 17 English across home, login, SEO, Clover, Food Hub, hosting, domains, transfer, Takbot, pricing, about, marketplace, services and gig/category pages. No sign-in and no form submission.
- Read-only pricing workflow [48715586316, attempt 2](https://github.com/takatakca/takatak-v1/actions/runs/48715586316) / job `150032610147` succeeded at 09:10 HNE: **all 8 prices and 4 hosting plan card texts matched billing**.

### 7.3 PR / CI inventory relevant to this finalization

| PR | Current state at audit | Exact CI / gate |
|---|---|---|
| [#564](https://github.com/takatakca/takatak-v1/pull/564) this handoff | OPEN, draft; current head before this addendum `89889bc8`, base snapshot `a6b859ba`; no reviews | exact-head CI on `89889bc8` passed (run 48659364566); this branch needs another CI after the new addendum and must be reconciled with current main before merge |
| [#567](https://github.com/takatakca/takatak-v1/pull/567) instability note | OPEN, ready, clean against current main | exact-head CI 48812805096 SUCCESS; documentation-only incident evidence; operator cause remains unconfirmed |
| [#572](https://github.com/takatakca/takatak-v1/pull/572) liveness-only Docker HEALTHCHECK | OPEN, ready, clean against current main | exact-head CI + build SUCCESS; this separates liveness from strict readiness but is a code/config change and requires owner/coordinator review and an authorized release before any production effect |
| [#563](https://github.com/takatakca/takatak-v1/pull/563) homepage/login/register accessibility | OPEN, ready; base snapshot `a6b859ba`, stale to current main | exact-head CI SUCCESS; rebase/merge review and post-deployment browser/SEO checks still required |
| [#565](https://github.com/takatakca/takatak-v1/pull/565) Spanish dashboard/Lab | OPEN, draft; base snapshot `a6b859ba`, stale to current main | policy, CI, preview and transfer checks SUCCESS; coordinator rebase/review and live ES acceptance still needed |
| [#566](https://github.com/takatakca/takatak-v1/pull/566) Guardian transport evidence | OPEN, ready; base snapshot `a6b859ba`, stale to current main | exact-head CI SUCCESS; production Guardian deliberately SKIPPED on PR; diagnostic only, rebase/review required; no infrastructure fix implied |
| [#551](https://github.com/takatakca/takatak-v1/pull/551) WorkspacePlugin registry | OPEN, draft; base snapshot `a6b859ba` | exact-head CI SUCCESS, but production `workspace_plugins` table is absent; protected backup/restore and migration-history decision required before any schema change |
| [#519](https://github.com/takatakca/takatak-v1/pull/519) private workspace files | OPEN, ready; base snapshot `a6b859ba` | exact-head CI and companion preview/policy/transfer checks SUCCESS; migration-history reconciliation and owner-approved private bucket/backup remain gates |
| [#555](https://github.com/takatakca/takatak-v1/pull/555) Social Manager | OPEN, ready; separate Social Manager owner/chat scope | exact-head CI SUCCESS; preserve its provider/scheduler work there; do not duplicate its tests or provider actions here |

The open PRs above were not rebased, merged, retargeted or otherwise mutated in this continuation. Main is owner/release-coordinator-controlled. PR #573 is the separate BMBD/backend scope and was not touched.

### 7.4 What is materially cleared vs what is still NOT 100%

**Cleared by current evidence (at the timestamps above):** main CI and artifact validation; exact main SHA served and Guardian readiness; TLS apex/www and public WWW; public 34-view FR/EN smoke; pricing parity; successful host-scheduler hourly receipts through 09:07 HNE.

**Still not a truthful 100% global certification:**

1. **Authenticated acceptance / tenant isolation:** no fresh real-client + staff session proving client A vs client B permissions, workspace access and core journeys. Exact next action: Matt provides an already-authorized client and staff browser session/context; run the existing read-only authenticated acceptance without logging out, triggering OTP, or sending mail.
2. **Workspace schema and private files:** Supabase read-only report in #522 says project `pcjfahhlozsseqqevimi` ACTIVE_HEALTHY, zero CRITICAL advisor findings, `workspace_files` exists, `workspace_plugins` absent, 147 migrations finished, latest finished `20261201010000_workspace_files`. PR #519 proposes a different workspace-files migration ID (`20261201233500_workspace_files`); do not conflate. Exact next action: owner supplies verified protected backup + restore evidence and authorizes reconciliation of the actual migration ledger before any migration/DDL or bucket action.
3. **Monitoring operational proof:** no independent worker receipt, signed accepted snapshot, SMTP delivery/recovery receipt or watchdog proof has been presented. Exact next action: owner/operator provides authorized read-only access to host/container env **names only**, worker process/logs and existing SMTP/watchdog status; then an explicitly approved snapshot and delivery test can be planned. Do not expose secret values or enable a paid service.
4. **Studio agent:** `TAKATAK_STUDIO_ENABLED` / `TAKATAK_STUDIO_AGENT_ENABLED` are documented default-off gates; no real `takatakstudio_agent_v1` job was seen in the latest read-only DB aggregation. Exact next action: owner decides whether to authorize flags and any queued AI-credit-consuming work, then a controlled real run/receipt. Do not toggle flags or spend credits here.
5. **Social/provider receipts:** owner Meta/Threads permissions, connected authorized accounts and real provider-confirmed post receipts remain in PR #555 / its dedicated chat. No post was created in this scope.
6. **Current scheduler freshness:** last reported host-schedule DB receipt coverage ends at 09:07 HNE; no fresh AuditLog read after that timestamp is available here. Exact next action: authorized read-only query of `AuditLog` for `scheduler.slot_claimed` and hourly run receipts through the current slot, confirming `source`, `runId`, exact served SHA and failed counts. Do not dispatch duplicate real work.
7. **Open code review items:** coordinator to rebase/review #563/#565/#566 and decide #572. Only after authorized merge/deploy should each change receive exact-SHA Guardian + FR/EN/ES browser acceptance. No branch was merged in this session.

### 7.5 Google Drive availability

Rechecked plugin availability on 2026-12-11: Google Drive is still **`DISABLED_BY_ADMIN`**, installation policy **`NOT_AVAILABLE`**. The official project Docs access path also requires the Google approval/login that the owner previously declined. No alternate-account sign-in, approval retry or duplicate Drive document was attempted. **No Drive read/write/sync is claimed.** This GitHub handoff is the only updated note in this continuation.

### 7.6 Worklog update — this continuation

`2026-12-11 10:53 HNE | GPT-6 @ Chat | docs/takatak-ca-finalization-audit-20261210 → PR #564 | updated exact-SHA LIVE/scheduler/browser/pricing evidence; main d8df45db; CI 48733752379 SUCCESS + artifact 16495394289 + validation 48735592313 SUCCESS; Guardian 48727887752 attempt 3/job 150034787156 SUCCESS with blocking=[] and served d8df45db; scheduler host receipts via issue #522 through 09:07 HNE; browser 34/34 FR/EN; prices 8/8 + four cards; no production mutation; Drive DISABLED_BY_ADMIN/NOT_AVAILABLE | next: refresh authorized scheduler AuditLog through current slot; obtain client/staff authenticated session for A/B tenant E2E; owner backup/restore + migration-ledger approval; Monitoring worker/SMTP/watchdog receipt; Studio flag/credit decision; coordinator review and rebase of open PRs; no email or payment`

**Actions not taken:** no `main` change; no Coolify/host/DNS/runtime action; no database or migration write; no secret inspection or exposure; no Studio enablement or AI-credit use; no Social/provider post; no authenticated sign-in, OTP, email, customer message, purchase, payment, or PR merge. The production deploy job's most recent main event in this audit was skipped (no steps); the live exact-SHA proof above comes from Guardian, not that skipped job.

— GPT-6 @ ChatGPT, 2026-12-11
