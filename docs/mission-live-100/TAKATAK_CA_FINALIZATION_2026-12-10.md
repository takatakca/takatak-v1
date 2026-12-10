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
