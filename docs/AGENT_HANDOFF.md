# Latest handoff — Social Manager P0 / Coolify production (2026-12-05)

**Canonical code:** `takatakca/takatak-v1`. Current main is `50ef07d1356c4b9e6fbd34e07f112a5775692809`.

- PR #500 merged earlier; PR #504 is merged to main. PR #506's queued-reschedule/in-flight replay correction was merged into the #504 branch before the #504 main merge and is present in main. PR #502 is closed as superseded; PR #503 and #505 are closed as superseded.
- Exact-main CI `47493232190` passed all 142 steps, including typecheck, lint, social publishing checks, ephemeral PostgreSQL lease/worker tests, Threads authorization database tests, production build and clean artifact startup. Artifact `15921852939` is tied to SHA `50ef07d1`; do not reuse it if main advances.
- **Production has not been redeployed.** The current V1 deployment path is Coolify, not the alternate cPanel release workflow. `.github/workflows/coolify-production-deploy.yml` skipped because `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED` is not `true`. Coolify image-build run `47493662609` explicitly built without push/secrets and is not deployment proof.
- Owner must configure repository variable `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED=true` and production environment secrets `COOLIFY_TAKATAK_DEPLOY_WEBHOOK` and `COOLIFY_TAKATAK_API_TOKEN`. The variable enables recurring production deployments after every successful main CI push. Set it before the next main push/merge if this is the intended ongoing release policy. The webhook must target the approved `https://coolify.takatak.ca/api/v1/deploy...` endpoint.
- Scheduler: `.github/workflows/production-scheduler.yml` calls real production cron routes every 15 minutes; it requires repository secret `CRON_SECRET` matching the Coolify runtime. No scheduled-run evidence was found in this audit. After rollout, manually run that workflow once and verify all route HTTP statuses and hourly scheduler records.
- Threads: the incremental `threads_content_publish` grant code is merged, but the owner must authorize the Meta permission and connect/approve the actual account. No public post receipt is claimed.
- Optional container-host scheduler PR #482 is 113 commits behind main. Leave it open for a separate rebase; the documented GitHub scheduler remains the current cadence.

**Next exact actions:** owner configures the Coolify variable/secrets and `CRON_SECRET` before the next main push; merge the documentation handoff PR; observe the successful main CI and Coolify deploy workflow; verify the deployed SHA via `/api/health/ready` and `X-TAKATAK-Release`; manually run the production scheduler and inspect its real route receipts; then complete Meta permission and a real provider-confirmed post.

