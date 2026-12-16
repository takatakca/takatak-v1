# TAKATAK V1 — direct Coolify production deployment

## Current P0 release checkpoint — 2026-12-05

- V1 main: `50ef07d1356c4b9e6fbd34e07f112a5775692809`. PR #504 is merged; the merged branch includes PR #506's safe reschedule/replay fix. PR #500's PostgreSQL NULL-metadata correction is also included.
- Exact-main CI run `47493232190` completed successfully, including typecheck, lint, social publishing tests, ephemeral PostgreSQL queue/worker tests, Threads authorization database tests, production build and clean artifact startup. Artifact ID: `15921852939` (363 MB; retained until 2027-03-05).
- **Not deployed yet.** `.github/workflows/coolify-production-deploy.yml` skipped because the owner-controlled repository variable `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED` is not `true`. The separate Coolify image-build run `47493662609` built without push/secrets; it is not a deployment.
- Current deployment authority is Coolify, per this runbook. Do not use the alternate cPanel `release-production.yml` path for this application.
- Production scheduler: `.github/workflows/production-scheduler.yml` calls the real production cron routes every 15 minutes and requires repository secret `CRON_SECRET`, matching the Coolify runtime value. No successful scheduled-run evidence was found in this audit; after deployment, run it once manually and verify route receipts.
- Threads grant code is merged, but the owner must authorize `threads_content_publish` through the eligible Meta app role/tester or App Review. No real Threads publish receipt is claimed.
- The optional container-host scheduler PR #482 is 113 commits behind current main; leave it open for a separate rebase. The documented GitHub scheduler remains the current cadence.


**Target:** `https://takatak.ca` only. **No staging deployment.** This runbook
adds a Docker runtime and does **not** authorize schema changes or activate
integrations. It preserves the independent AHMV experience and TAKATAK's
tenant-scoped identity model.

## Release authority

`WORKLOG.md` records an active release lock: only the designated release
coordinator merges into `main` or deploys production. Obtain an explicit
coordinator release handoff before merging this PR and before changing live
DNS/traffic. The work here is safely reviewable without touching production.

## Coolify configuration

* **Dashboard:** `https://coolify.takatak.ca`
* **Server:** Contabo/Coolify `31.220.96.134`; existing Traefik proxy
* **Application source:** GitHub `takatakca/takatak-v1`, branch `main`
* **Build pack:** Dockerfile; **Dockerfile location:** `/Dockerfile`;
  **build context:** repository root `/`
* **Network:** internal container port `3000`; **public domain:**
  `https://takatak.ca`; HTTPS via existing Coolify Traefik
* **Process:** one web container only; no cron or Redis workers
* **Health:** two separate checks.
  * **Container liveness (Docker HEALTHCHECK `scripts/container-healthcheck.cjs`):**
    calls `/api/health/live` and requires HTTP 200 with `alive: true`, even when
    `HEALTH_DETAILS_ENABLED=true`. It does not
    depend on the database or Supabase, so a dependency slowdown cannot get the
    container marked unhealthy and removed from Traefik routing (the cause
    suspected for the 2026-12-10 outage windows, see
    `docs/incidents/2026-12-10_takatak-ca_instability.md`).
  * **Dependency readiness (`/api/health/ready`, for Guardian and external
    monitors):** returns HTTP **503** whenever either required service is
    `unavailable` **or** `not_configured`; only both `ok` return HTTP 200. A
    superficial HTTP 200 on `/api/health` is NOT evidence that the database or
    Supabase work. This is a configuration/database readiness gate, not evidence
    of a delivered Twilio SMS, working Stripe payment, or full two-tenant E2E.
    Monitor this endpoint; do not treat container "healthy" as "ready".

### Environment variables (values only in Coolify)

| Name | Build time | Runtime | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_URL=https://takatak.ca` | yes | yes | Correct public origin |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | yes | Supabase project URL (public) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | yes | Public browser auth key |
| Other `NEXT_PUBLIC_*` used for enabled widgets | yes | yes | Public browser config |
| `DATABASE_URL` | **no** | yes | PostgreSQL pool connection |
| `DIRECT_URL` | **no** | yes | PostgreSQL direct migrations (if approved) |
| `SUPABASE_SECRET_KEY` (or legacy service-role key) | **no** | yes | Server-only auth |
| `EMAIL_USER` + `EMAIL_PASSWORD`, or `SENDGRID_API_KEY` | **no** | yes | OTP delivery |
| `NODE_ENV=production`, `PORT=3000` | no | yes | Process settings |
| `TRUSTED_PROXY_HOPS=1` | no | yes | One trusted Traefik hop |
| `TAKATAK_QUEUE_ENABLED=false` | no | yes | No queue activation |

The `NEXT_PUBLIC_*` values are the **only** values passed as Docker build
arguments. Never set **Build time** for `DATABASE_URL`, authentication secrets,
Stripe, Twilio or OAuth client secrets. Enable Coolify **Runtime** for private
values. Do not duplicate keys in Coolify's environment list. Enabling the
optional public integrations requires the additional corresponding public
build-time values (see `.env.example`). Keep unused providers disabled.

## Direct-production procedure (no staging)

1. Verify the exact `main` SHA and completed green CI run, review release
   lock and all migrations since the currently running production release.
2. Verify production database backups and recovery; run only approved,
   preflighted migrations under the established release coordinator. **No
   automatic `prisma migrate deploy` in Dockerfile/startup**.
3. Create the Coolify app with the settings above, configure variables
   privately, and build. Do not enable automatic production deployment
   before CI gating; do not activate workers, Stripe, Twilio or OAuth without
   their own review.
4. Verify container readiness AND full authenticated production E2E:
   sign-in, profile sync, owner bootstrap (authorized account only), membership
   enforcement, and a two-tenant isolation check. A passing /api/health by
   itself cannot prove these.
5. Before altering public DNS, test Coolify against its own public IP using
   `curl --resolve takatak.ca:443:31.220.96.134 https://takatak.ca/api/health/ready`,
   without `-k`. The certificate must be trusted. Coordinate any production
   domain cutover so existing services, sessions and mail records are retained.
6. Switch **only** the intended web A record after a successful go/no-go;
   verify `https://takatak.ca`, `/api/health`, `/api/health/ready`,
   login and cross-tenant isolation. Keep a rollback to the previous IP and
   immutable release. Do not automatically change `dashboard`, `api`,
   MX or other DNS.
7. After first manual production acceptance, enable automatic deployment from
   green current-`main` CI only:
   * In Coolify, enable API access (`Settings → Advanced`) and create an
     API token with **Deploy** permission. Copy the application's authenticated
     webhook from `Application → Webhooks`.
   * In GitHub, set production environment **secrets**
     `COOLIFY_TAKATAK_DEPLOY_WEBHOOK` (e.g.,
     `https://coolify.takatak.ca/api/v1/deploy?uuid=<application-uuid>`) and
     `COOLIFY_TAKATAK_API_TOKEN`. Never include token in a URL or commit it.
   * Set repository **variable**
     `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED=true` after the owner/release
     coordinator authorizes recurring production deploys. Leave unset otherwise.
   * `.github/workflows/coolify-production-deploy.yml` then triggers only
     on a successful `main` **push** CI and checks that the attested SHA is
     still current `main` before POSTing to Coolify.
   * Check Coolify's deployment state and health after each run. A queued
     deploy does not prove a successful rollout. Avoid a second competing
     Coolify Auto Deploy on push.

**No public keys, tokens, database credentials, SSH keys, or secrets are
committed to this repository.** The release is not live merely because the
Dockerfile or this runbook lands in `main`.

## Production schedule

The production image starts the web server and the scheduler together. The
scheduler uses the existing production `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`
and Coolify `SOURCE_COMMIT`. Only the image serving its revision on
`https://takatak.ca` can reserve work. The GitHub schedule remains a backup
trigger and supports older serving revisions during rollout.

The container paces work at these UTC times. If a host scheduler already
runs the commands, it can use the same deployed script and runtime secret:

| Cron (UTC) | Command |
| --- | --- |
| `22,37,52 * * * *` | `TAKATAK_SCHEDULER_SOURCE=host_schedule node scripts/ops/run-production-scheduler.mjs regular` |
| `7 * * * *` | `TAKATAK_SCHEDULER_SOURCE=host_schedule node scripts/ops/run-production-scheduler.mjs hourly` |

For scheduled triggers, PostgreSQL grants each quarter-hour batch and each
hourly batch once per slot. Losing contenders skip reserved work. If a
process stops after reserving work, its workers recover due work at their
next scheduled slot. During rollout ensure any separate host task uses the
current script. Manual runs can process pending production work and should
be coordinated with the operator calendar.

Validate with consecutive scheduled runs and confirm the results in the
affected workspaces. In Admin → Jobs, the hourly reviews and reports share a
run identifier. The rows show the trigger, timestamp, result and web release
recorded by the server.
The command logs the route, HTTP status
and a short outcome without response data. It exits nonzero when a route
fails, reports work needing attention, or an hourly route cannot confirm its
admin history entry, even if the HTTP status is 200.

## Passive post-deployment inspection (safe default)

From an authorized operator environment, run:

```sh
node scripts/ops/live-readiness.mjs --origin https://takatak.ca
```

Without `--active-probes`, this executes GET-based checks only; it does **not**
submit a synthetic login request, invoke cron, or POST to billing webhooks.
The mandatory `/api/health/ready` probe succeeds **only** for HTTP 200 with
`ok: true` and `checks.process`, `checks.database`, and `checks.supabase`
all explicitly equal to `ok`. Redirects, 503 responses and malformed or
incomplete JSON fail even when an upstream server claims `ok: true`.

An operator may explicitly opt into synthetic, state-changing POST probes with
`--active-probes` after examining their effects. Never enable active probes
inside unattended monitoring, and do not treat public phone-provider settings
as evidence that an SMS was delivered. This command **does not** attest the
serving Git SHA, verify customer login, or prove tenant isolation: obtain
those separately under the release coordinator's acceptance checklist.

For an **exact runtime revision check** after an authorized deployment, provide
the full 40-character CI-reviewed commit SHA:

```sh
node scripts/ops/live-readiness.mjs --origin https://takatak.ca --expect-sha FULL_40_CHARACTER_COMMIT_SHA
```

Coolify [predefines `SOURCE_COMMIT` at runtime](https://coolify.io/docs/applications/configuration/environment-variables).
The `/api/health/ready` route sends `X-TAKATAK-Release` **only if** that
runtime variable is a valid full Git SHA. The passive probe refuses missing
or mismatched attestations when `--expect-sha` is supplied. If Coolify did
not inject `SOURCE_COMMIT`, do **not** synthesize one or claim success:
inspect the live resource settings with the release coordinator. This check
is a public server assertion over verified HTTPS, not a cryptographic supply
chain attestation or a substitute for an authenticated two-tenant smoke test.

The offline regression suite `node --test scripts/ops/live-readiness.test.mjs`
is exercised in the normal pull-request CI with a fully mocked HTTP layer.


## 2026-12-13 — Production recovery and health-check correction (implementation candidate)

### Verified state
- Current main at the start of this implementation pass: `d807861abd15748d081d37f6f33cae568382ae65`.
- Main CI and production artifact validation had successful historical runs, but the production deploy request timed out and no Coolify receipt or exact serving SHA was established.
- The public apex, www and readiness endpoint have repeatedly returned HTTP 503 in the linked production journal. A prior public 503 page does not identify whether the cause is the application process, reverse proxy, container health, PostgreSQL, or host.
- Public DNS observations recorded in the fleet journal differ by hostname: apex resolves to `31.220.96.134`; `coolify.takatak.ca` was observed resolving to `209.145.49.63`. This is an unresolved infrastructure discrepancy, not proof of the authoritative server or a reason to change DNS.

### Health contract being implemented
- `GET /api/health/live`: process-only response, HTTP 200, JSON `{ "alive": true }`, `Cache-Control: no-store`; no database, Supabase, auth, or external provider calls.
- `GET /api/health/ready`: unchanged strict dependency gate. It must continue returning HTTP 503 unless both PostgreSQL and Supabase readiness are explicitly `ok`.
- Docker HEALTHCHECK: call only `/api/health/live`; never use dependency readiness as container liveness.
- Guardian and external monitors: continue to call `/api/health/ready`. A healthy container must never be reported as a ready application solely on the basis of liveness.

### Implementation / QA
- Candidate branch: `fix/healthcheck-liveness-current-main-20261213`, based on the current main SHA above.
- Reapplies the existing liveness-only candidate from PR #572 onto current main rather than merging the stale branch.
- Adds a dependency-free liveness route; updates the Docker healthcheck; extends the existing runtime-readiness regression test with subprocess HTTP cases for healthy liveness, process-not-alive, HTTP failure, malformed JSON, and dependency outage; updates the Dockerfile comment.
- The normal CI already runs `npx tsx scripts/verify-runtime-readiness.ts`; no new hosted secret or provider is required.
- This is an implementation candidate only until its own branch CI passes. It is not merged, built into a production image, deployed, or LIVE-certified by this note.

### Operator recovery sequence — no blind action
1. In the authenticated, owner-authorized Coolify session, identify the TAKATAK V1 application resource and the actual VPS it is attached to. Do not infer ownership from DNS alone.
2. Read the queued/failed deployment history and current resource metadata: source repository, branch, requested commit, active image, container state, health status, exposed internal port, domain binding, proxy/router state, and timestamps. Record names and status only; do not copy secret values.
3. Inspect redacted application, container, Docker healthcheck, Traefik/proxy, Coolify controller and PostgreSQL logs for the incident window. Determine whether the container is stopped/unhealthy, the upstream target is missing, the proxy cannot reach it, or the database is unavailable. Preserve log timestamps and error classes.
4. Confirm a recent restorable PostgreSQL backup and the existing immutable release/rollback target before any restart, replacement, migration or deployment. Do not run migrations as part of this recovery.
5. Reconcile the apex and Coolify-host DNS observations against the actual Coolify resource and host inventory. Do not change DNS until the authoritative host and intended routing are confirmed by the owner.
6. After owner authorization, use one approved deployment request for the exact CI-verified current-main SHA. Do not retry an ambiguous webhook timeout: inspect Coolify task history first to determine whether it was accepted.
7. Require the exact full SHA in both `X-TAKATAK-Release` and `X-TAKATAK-Revision`; require `/api/health/ready` HTTP 200 with process/database/Supabase all `ok`; then verify apex and www public routes, FR/EN/ES homepage, login/register, search, lead intake, dashboard, and tenant isolation with authorized test accounts.
8. Keep scheduler, Auth, social-provider publication, Lab, billing and migration acceptance as separate gates. A recovered homepage is not 100% completion.

### Explicit holds
No production restart, redeploy, DNS edit, environment change, secret read, database query/write, migration, backup mutation, email, purchase, external send, merge, or workflow rerun is authorized by this implementation candidate. Production promotion remains a separate owner decision.
