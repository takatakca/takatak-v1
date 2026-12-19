# TAKATAK Ads — live verification recheck

**Date:** 2026-12-14  
**Decision:** **PARTIAL RECOVERY — NOT 100% LIVE-CERTIFIED**

## Executive result

The public TAKATAK origin is healthy again. A fresh Guardian run reported `ok: true` with no blocking checks. Readiness returned HTTP 200 and explicitly reported PostgreSQL/database and Supabase `ok`. The apex and `www` certificates were trusted, the login page returned HTTP 200, and the anonymous dashboard redirected back to login. A second, independent browser smoke completed all 34 French/English page views with HTTP 200.

However, production is still serving release SHA `9ab5e0cc57ab2a4e4f2d3844de229c2b3a9da1c0`, which is older than the application revision `56572deb9a49ba5e8f80492d37b7fb07d383f3af` that passed immutable artifact validation. The attempted Coolify deployment of that revision failed because the configured deploy webhook returned HTTP 502 on three consecutive attempts. The exact Coolify server-side reason cannot be inspected without the authenticated Coolify/Contabo operator console.

TAKATAK ADS source files (SDK, serving/events/click routes, management pages) are present in the currently served release source. That does not establish that production has an active publisher, placement, paid advertiser subscription, campaign, creative, signing configuration, or real impression/click/conversion receipts. No production Ads database read or test serve/event was performed. Thus the site is online, but TAKATAK Ads is not yet certified as a working live advertising network.

## Evidence

| Check | Evidence | Result |
|---|---|---|
| Guardian | Run 49205910050, attempt 2; checked 2026-12-14 17:47:08.886 UTC | PASS — `ok: true`, `blocking: []` |
| Apex liveness | `/api/health` minimal health JSON | HTTP 200 |
| Apex readiness | `/api/health/ready` | HTTP 200; database and Supabase ok |
| Live release | Response release header | `9ab5e0cc57ab2a4e4f2d3844de229c2b3a9da1c0` |
| TLS | Apex + www | Trusted for both hostnames |
| Public routing | www + login | HTTP 200 |
| Auth gate | Anonymous dashboard | Redirects back to login |
| Lead intake safety | Empty probe | HTTP 403; nothing stored |
| Browser smoke | Run 49207938982, attempt 2 | PASS — all 34 FR/EN page views loaded, HTTP 200 |
| Main application source | Commit 56572deb9a49ba5e8f80492d37b7fb07d383f3af | CI succeeded |
| Production artifact | Run 49315835689 | PASS — immutable exact-main artifact validation |
| Coolify deployment request | Run 49315837063 | FAIL — configured webhook returned HTTP 502 after three curl attempts; post-deploy live confirmation skipped |

The browser workflow's post-browser release-confirmation step was skipped. The release SHA above comes from the Guardian check's `apex_release` result.

## Deployed TAKATAK ADS source inspection

At served SHA `9ab5e0cc57ab2a4e4f2d3844de229c2b3a9da1c0`, these files exist:

- `public/takatak-ads.js` — SDK source, blob `2c699d4c88024d225aab72b8cb817ad6388e3bfb`.
- `src/app/api/ads/serve/route.ts`
- `src/app/api/ads/events/route.ts`
- `src/app/api/ads/click/route.ts`
- `src/app/dashboard/ads/page.tsx` and `src/app/dashboard/growth/ads-manager/page.tsx`.

The source-level `serveAds` contract filters for an active publisher and placement, active campaigns, an eligible paid ADS subscription, and active creatives. An empty/unconfigured inventory does not qualify as a live ad. The AHMV seed script exists but is a production database write and was not executed.

**Not evidenced in this pass:** production seed receipt; active publisher/placement records; advertiser paid subscription; active campaign/creative; non-empty ad response from the public serving endpoint; signed impression/click receipt; conversion/lead attribution receipt; FLEXS caller; QMAPS/local targeting enrichment; Local Lab creative integration; complete billing/reporting/fraud/frequency controls.

## Hard blocker and safe next action

The deployment workflow confirmed that its Coolify deploy URL/token inputs were supplied to the runner (values masked by GitHub). The request to the configured endpoint returned HTTP 502 three times. This is a proven deploy-control-plane HTTP failure; the root internal cause is not proven.

**Next step:** an authorized operator must inspect the existing Coolify resource and its proxy/API/service logs, repair the existing deployment webhook/API path, then deploy only the exact current-main revision after fresh successful CI/artifact validation. After deployment, rerun Guardian and require its release header to equal the exact promoted SHA.

Then, using authorized read-only production DB access, verify Ads publisher/placement/subscription/campaign/creative and secret-presence flags without reading or displaying secret values. If inventory is absent, obtain the normal secure production approval before running the seed script. Validate serving and signed events with a synthetic/test campaign or staging data only; do not charge a real card or create a real paid campaign in this check.

## Notes and constraints

- Google Drive connector: `DISABLED_BY_ADMIN`; installation policy `NOT_AVAILABLE`. No Drive note access or writes were possible.
- No authenticated Coolify/Contabo/SSH console was available in this session.
- No secrets were read, copied, rotated, or exposed.
- No production deploy/restart, DNS change, DB write/seed, migration, email, purchase, payment, or customer communication was performed.
- Existing draft PR #622 records the earlier 503 incident. This new recheck is branched from the then-current `main` to avoid adding newer evidence to the stale-base draft.
