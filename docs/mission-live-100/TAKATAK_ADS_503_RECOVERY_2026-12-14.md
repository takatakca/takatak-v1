# TAKATAK Ads — production 503 recovery record

**Date:** 2026-12-14 (EST)  
**Repository:** takatakca/takatak-v1  
**Observed main:** d807861abd15748d081d37f6f33cae568382ae65  
**Status:** NOT LIVE-CERTIFIED — public origin is serving the generic Coolify HTTP 503 page.


## Operational incident update — 2026-12-14 (TAKATAK production 503)

**Status: NOT LIVE-CERTIFIED.** The Ads foundation and automated safeguards are present in source, but the public TAKATAK origin currently returns the generic Coolify 503 page before any Ads route can be verified. Do not mark this product 100% live or change apex DNS based on this incident.

### Current evidence

- Main observed: d807861abd15748d081d37f6f33cae568382ae65 (2026-12-13 04:55:19Z).
- Independent read-only runner 49281648486 (2026-12-14 12:02:37–12:02:43Z): DNS A 31.220.96.134; AAAA 2605:a144:2362:1936::1; HTTPS certificate CN/SAN takatak.ca, Let's Encrypt YR1, valid 2026-10-16 through 2027-01-14. GET https://takatak.ca/api/health and /api/health/ready both returned HTTP 503 from IPv4 31.220.96.134, HTML title Site not available, generic Coolify copy, and no X-TAKATAK-Release.
- Independent repeat 49281840119 (2026-12-14 12:03:44–12:03:51Z) returned the same A/AAAA, certificate and two IPv4 503 responses. The default HTML lists possible causes: domain not attached to a Coolify resource / DNS targeting another server; application stopped, deploying or crashed; or application health check failing. These are generic alternatives, not a diagnosis.
- Chromium public smoke 49207938982 attempt 1 (03:49 UTC): all 34 French/English page views failed HTTP 503 with the generic Coolify page. Guardian 49205910050 attempt 1 (03:31 UTC): apex liveness/readiness, release header, login, anonymous dashboard gate, www and intake were blocking failures; certificate checks passed.
- Fresh reruns completed at 12:51 UTC: Guardian 49205910050 attempt 2 failed again (readiness 503; missing/non-full X-TAKATAK-Release); Chromium smoke 49207938982 attempt 2 failed again with 34/34 French/English page views returning HTTP 503 and the generic Coolify page.
- Coolify runbook docs/COOLIFY_DIRECT_PRODUCTION.md identifies the current production server as Contabo/Coolify 31.220.96.134, application source takatakca/takatak-v1, branch main, Docker build, internal port 3000, public domain https://takatak.ca. The DNS A therefore matches the documented current server; the old 209.145.49.63 address in older deployment records is historical, not the current target.
- Latest observed main workflow completions for the same SHA include 49289343489 (Coolify production deploy) and 49289343487 (artifact validation), both skipped at 12:45 UTC. This is not a successful deploy receipt. The exact skip cause is not inferred here.
- Exact-main CI 49069017437 for d807861 passed. Relevant steps passed: TAKATAK ADS safeguards, public ADS endpoint limits/privacy checks, CPC atomic-budget safeguards, production build and clean artifact startup. This validates code/tests, not a serving production container.

### Most probable origin/hosting diagnosis (inference, not yet proven)

The apex A record reaches the documented Coolify host and the TLS certificate is valid. The response is the host/proxy's generic unavailable page, not the V1 JSON health response, and carries no app release header. The failure is therefore most likely at Coolify's existing application routing/upstream layer: the current app resource is not attached/available to Traefik, the container is stopped/crashed/deploying, or it is excluded as unhealthy. A pure application-level Ads bug is not consistent with the generic fallback page.

A specific code-level health-gate candidate exists: src/app/api/health/ready/route.ts returns HTTP 503 unless PostgreSQL and Supabase admin readiness are both ok. PostgreSQL SELECT 1 has a 2.5-second timeout; absent database configuration yields not_configured, and connection failure yields unavailable. The Supabase branch also fails readiness when the public URL is configured but admin credentials are not configured. scripts/container-healthcheck.cjs requires the same ready response and explicit process/database/supabase === ok. This makes DB/Supabase health a credible cause of a Coolify-unhealthy container, but the public 503 HTML prevents observing those JSON check results. No database or Supabase failure has yet been established.

DNS changes are not a safe fix: the current A record already matches the documented server. The runner had no global IPv6 route, so its curl -6 failure does not establish that the public AAAA record is broken. The successful IPv4 connection already proves a separate upstream problem.

### Safest reversible recovery path (prepared; not executed)

1. Use the existing Coolify dashboard/resource only: https://coolify.takatak.ca → existing takatak-v1 application. Read its resource/domain mapping, last deployments, source SHA/image digest, container status/health, and deployment/application logs. Do not create a second app, alter DNS, or print secrets.
2. On the existing VPS 31.220.96.134, inspect only the app container and proxy state: docker ps -a; docker inspect [existing-app-container] for State and Health; docker logs --since 2026-12-14T00:00:00Z [existing-app-container]; df -h; df -i; docker system df; and relevant Docker/Traefik journal entries. Do not run docker system prune, delete logs/volumes, reboot, or clean disk blindly.
3. From inside the existing app container, read the readiness JSON without printing environment variables: run Node fetch against http://127.0.0.1:3000/api/health/ready and print only status + response body. If JSON identifies database/Supabase, inspect dependency state and reachability without reading credential values or applying migrations.
4. Only after the failure is identified, choose the smallest reversible correction on the existing resource: recover its stopped process/container using its existing configuration; repair the verified failed dependency; or, if a specific bad deployment is proven, use the retained last-known-good image/configuration. Preserve DBs and volumes. No schema migration, secret rotation, DNS edit, service recreation, or image cleanup.
5. Reverify from an independent runner: /api/health HTTP 200 JSON; /api/health/ready HTTP 200 with process/database/Supabase all ok and X-TAKATAK-Release equal to the intended 40-character main SHA; /takatak-ads.js HTTP 200; Ads manager route with an authorized account; and the actual seeded publisher/placement + serving/event flow. Do not count source CI or a generic website response as production Ads proof.

### Ads-specific production gaps (separate from the site outage)

This foundation document still labels TAKATAK ADS Foundation / pilot implementation. The first AHMV publisher/placement seed script is present but no production seed receipt is available. Presence of ADS_EVENT_SIGNING_SECRET and ADS_FLEXS_SERVICE_TOKEN has not been verified (values must never be exposed). The FLEXS-side caller, QMAPS targeting enrichment, Local Lab creative workflow, Stripe/Product Catalog ADS checkout, CPM aggregation, verified CPL billing, fraud/frequency controls and end-to-end reporting remain in the documented implementation sequence. No real advertiser subscription, active live campaign, publisher serve, signed impression/click receipt, or verified conversion is evidenced by this pass.

### Access and certification

No Coolify, Contabo or SSH operator connector is available in this session; no readable authenticated Coolify tab/resource or deployment/container logs are available. The Google Drive connector is DISABLED_BY_ADMIN / NOT_AVAILABLE; the visible Library listing contains no TAKATAK Ads dossier. Thus the incident can be reproduced and narrowed from an external runner, but the internal origin/container cause cannot be distinguished or repaired from this session. The public coordination issue foodhubca#105 also refuses new comments because it has more than 2,500 comments (HTTP 403); no coordination comment was posted.

### Fresh rerun results — 2026-12-14 12:51 UTC

- Guardian 49205910050 attempt 2 completed FAILURE at 12:51:34Z; readiness remains HTTP 503 and X-TAKATAK-Release is missing or not a full SHA.
- Chromium 49207938982 attempt 2 completed FAILURE at 12:51:56Z; 34/34 public page views in French and English again returned HTTP 503 from the generic Coolify fallback page.
- These two fresh independent runner checks confirm the outage is still active. They do not expose the origin container's internal cause.

**Completion:** 0/2 public health endpoints passing at the 12:51 UTC recheck; 0 exact live Ads serving receipts. Code/CI safeguards pass, but no truthful overall completion percentage is assigned while production runtime and required product dependencies remain unverified. No email, purchase, payment, reset, disconnect, DNS change, deployment, restart or production data mutation was performed.


**Next owner/operator handoff:** provide an authorized read-only session to the existing Coolify takatak-v1 resource on 31.220.96.134, including deployment history, domain mapping, container health and logs (no secret values). Once the precise failure is identified, perform only the smallest reversible correction on the existing resource, then rerun the exact-SHA health and Ads acceptance checks.


## Guardian detail — 2026-12-14 12:51:31 UTC (fresh rerun)

The production job from Guardian run 49205910050 attempt 2 reports these blocking checks:
- apex_liveness: health endpoint did not return JSON 200
- apex_ready: readiness HTTP 503
- apex_release: X-TAKATAK-Release missing or not a full SHA
- login_page: HTTP 503
- dashboard_gate: anonymous dashboard stayed on /dashboard because the origin returned the fallback response; this is not evidence of a successful application response or an auth bypass
- www_http: HTTP 503
- lead_intake: HTTP 503
Both TLS certificate checks passed: trusted for takatak.ca and www.takatak.ca. The French-language heuristic passed only because the fallback page did not contradict its marker; it is not evidence of a rendered French login page.
