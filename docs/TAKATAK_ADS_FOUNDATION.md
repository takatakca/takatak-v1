# TAKATAK ADS — Proprietary Local Advertising Network

Status: **Foundation / pilot implementation**

This module turns GROUPE TAKATAK's owned web properties into a controlled local advertising network. It is intentionally separate from the existing Social `Campaign` model and Social subscription.

## Product model

### TAKATAK ADS Direct

An advertiser buys inventory on a specific TAKATAK publisher/site. Example: a hockey business buys a placement only on AHMV.

Required entitlement: `single_site_campaigns`.

### TAKATAK ADS Local Network

A local advertiser can run across eligible TAKATAK publishers. Context and geography can be supplied by the publisher and, later, enriched by QMAPS.

Required entitlements: `network_campaigns`, with `qmaps_targeting` available to the plan.

### TAKATAK Max Lead Pro

Premium cross-network product. The architecture reserves explicit entitlements for:

- QMAPS local targeting
- FLEXS lead/conversion attribution
- Local Lab creative generation
- multi-site TAKATAK network distribution

The statements “30% less expensive” and “80% more effective” are **not hard-coded marketing claims**. They must only be published after measured TAKATAK data supports them.

## Architecture

```text
QMAPS local/business context
            |
            v
      TAKATAK ADS
  campaign + targeting
      /           \
     v             v
Publisher sites   Local Lab
placements        creatives
     |
     v
impression / click token
     |
     v
TAKATAK ADS event ledger
     |
     +----> FLEXS attribution (next integration)
```

### Publisher inventory

A site is an `AdPublisher`. Every sellable position is an `AdPlacement`.

Example codes:

- publisher: `ahmv`
- placement: `home-hero-01`
- placement: `schedule-inline-01`
- placement: `team-m11-sidebar-01`

Websites never decide which advertiser wins. They request an ad from the central server using publisher + placement codes.

## Public serving API

`POST /api/ads/serve`

Example request:

```json
{
  "publisherCode": "ahmv",
  "placementCode": "schedule-inline-01",
  "context": {
    "country": "Canada",
    "region": "Quebec",
    "city": "Verdun",
    "postalPrefix": "H4G",
    "category": "hockey",
    "locale": "fr",
    "device": "mobile"
  }
}
```

The server verifies:

1. publisher and placement are active;
2. campaign is active and within its date range;
3. campaign budget is not exhausted;
4. advertiser ADS subscription is currently entitled;
5. the plan permits the campaign scope;
6. contextual/local targeting matches;
7. an active creative exists;
8. destination URL uses HTTP/HTTPS.

Single-site campaigns have priority on inventory explicitly purchased for that placement. Network campaigns remain eligible when their targeting matches.

## Event API

`POST /api/ads/events`

Only public `impression` and `click` events are accepted in this foundation.

Every served ad receives a short-lived HMAC-signed token when `ADS_EVENT_SIGNING_SECRET` is configured. The token binds:

- campaign
- creative
- placement
- one-time serve nonce
- expiry

The serve response also exposes the same nonce as an opaque attribution id and supplies a TAKATAK signed click redirect. The redirect records the click server-side before sending the visitor to the advertiser. It appends only `ttclid=<opaque-id>` to the advertiser destination.

The database deduplicates each event type for a serve nonce.

No raw IP address, email address, phone number, or browser fingerprint is stored in `AdEvent`.

FLEXS attribution is implemented server-to-server at `POST /api/integrations/ads/flexs/events`. It requires `ADS_FLEXS_SERVICE_TOKEN`, accepts only opaque event/reference identifiers, and maps verified `lead`, `call`, `form_submit` and `conversion` events back to a previously recorded TAKATAK click through `ttclid`. Those conversion types are never accepted from public browsers.

## Required environment

Generate a strong secret of at least 32 characters and configure:

```bash
ADS_EVENT_SIGNING_SECRET=...
ADS_FLEXS_SERVICE_TOKEN=...
```

Both are server-only values and must be at least 32 characters. If the signing secret is absent or too short, ads can still be selected but signed click tracking is disabled. If the FLEXS token is absent or too short, FLEXS attribution returns a service-unavailable response.

## Data model

- `AdPublisher`
- `AdPlacement`
- `AdSubscription`
- `AdCampaign`
- `AdCreative`
- `AdCampaignPlacement`
- `AdEvent`

ADS billing is separate from `ClientSubscription`, which remains the Social subscription.

ADS campaigns are separate from the existing Social `Campaign` model.

## Security contract

- workspace management operations must use `view_ads` / `manage_ads`;
- subscription access is derived server-side;
- no frontend boolean may grant ADS access;
- publisher/event tables use RLS with no direct PostgREST policies in V1;
- public event tracking is signed and deduplicated;
- do not store raw IP/fingerprint data;
- campaign targeting must be contextual/local by default.

## Billing notes

The schema supports CPM, CPC, CPL and fixed campaigns.

In the foundation runtime:

- CPC click cost can increment `spentCents`;
- fixed campaigns are capped by the campaign budget state;
- CPM aggregation and verified CPL billing are intentionally deferred until event aggregation and FLEXS conversion verification are implemented.

Do not pretend those billing modes are complete before those workers exist.

## QMAPS integration prompt

Use this prompt when implementing the QMAPS adapter:

> Build the QMAPS -> TAKATAK ADS targeting adapter. QMAPS is enrichment input, never the authority for authentication or billing. Resolve business category, municipality, region, postal prefix and service radius into normalized AdsTargetingRules. Never copy private contact details into ad targeting. Cache only non-sensitive targeting facts. Fail closed when a requested geographic rule cannot be normalized. Add deterministic QA for Quebec/Canada city, region, postal-prefix and radius edge cases.

## FLEXS integration status

The first FLEXS -> TAKATAK ADS attribution contract is now implemented. The remaining FLEXS work is to call the integration endpoint from the FLEXS runtime whenever an opaque `ttclid` becomes a verified lead, call, form submission or conversion. Browser-submitted conversion values remain untrusted, and CPL/CPA billing stays disabled until verified billing rules and reconciliation are completed.

Reference implementation prompt for the FLEXS-side caller:

> Read the opaque `ttclid` carried into FLEXS from a TAKATAK ADS destination. On a verified lead, call, form submission or conversion, POST only attributionId, an idempotent externalEventId, eventType, optional opaque sourceReference, optional non-negative valueCents/currency and occurredAt to the authenticated TAKATAK ADS FLEXS integration. Never send email, phone, customer name, street address or raw form contents in the attribution payload. Retry safely with the same externalEventId.

## Local Lab creative prompt

> Build Local Lab creative generation for TAKATAK ADS. Input: advertiser brand, offer, approved assets, publisher category, placement dimensions, locale and geographic market. Output only placement-compatible creative variants with headline, body, CTA, destination URL and asset references. Never invent discounts, testimonials, addresses, prices or performance claims. Prefer real advertiser assets. Mark generated variants as draft until approved. Produce French and English variants when required by the campaign.

## Publisher SDK (implemented on the TAKATAK host)

The dependency-free browser SDK is served at `/takatak-ads.js` on the TAKATAK app.
This is a publisher-side integration, **not** permission to sell ads on a
publisher site before the owner approves the inventory, placements and plan.

For a publisher with its exact HTTPS origin registered in `AdPublisher.allowedOrigins`:

```html
<div id="takatak-ad-home"></div>
<script src="https://takatak.ca/takatak-ads.js" defer></script>
<script>
  window.addEventListener("DOMContentLoaded", function () {
    window.TAKATAKAds.render({
      element: "#takatak-ad-home",
      apiOrigin: "https://takatak.ca",
      publisherCode: "ahmv",
      placementCode: "home-hero-01",
      context: {
        country: "Canada",
        region: "Quebec",
        city: "Verdun",
        postalPrefix: "H4G",
        category: "hockey",
        locale: "fr",
        device: "desktop"
      }
    });
  });
</script>
```

Only the allowlisted, non-personal contextual fields `country`, `region`,
`city`, `postalPrefix` (first three alphanumeric characters), `category`,
`locale`, and `device` (mobile/desktop/tablet) are sent. Never pass
names, emails, phone numbers, raw IP addresses, precise coordinates or
fingerprinting data. The SDK drops unrecognized context fields before
network requests. It sends no cookies.

An impression is counted only after at least 50% of the placement has been
visible for at least one uninterrupted second in a visible browser tab.
If the browser does not support `IntersectionObserver`, the SDK does not
claim viewability or send an impression. Calling `TAKATAKAds.clear(element)`
on navigation/unmount cancels observation and collapses the placement.
Concurrent render calls for the same element keep only the latest response.
Unfilled placements collapse and unsupported destination schemes are rejected.

Cross-site publishers must permit `https://takatak.ca` in their
`connect-src` Content Security Policy and the SDK origin in
`script-src`; image sources must also be permitted if creatives use images.
The server's `allowedOrigins` check is still required; public CORS headers
do **not** grant publisher authorization.

SDK regression suite (safe to run without a database):

```bash
node --test scripts/takatak-ads-sdk.test.cjs
```

## Publisher SDK prompt

> Build the TAKATAK ADS web SDK as a tiny dependency-free browser client. It receives publisherCode and placementCode from immutable site configuration, sends only contextual/local fields approved by the publisher, renders a clearly labeled ad, emits one impression after viewability criteria are met, emits one click beacon before navigation, never stores third-party tracking cookies, never sends raw IP/fingerprint information, and collapses cleanly on no-fill or API failure. It must work on Next.js, Vite and plain HTML sites.

## Next implementation sequence

1. Campaign Manager APIs and dashboard.
2. Seed/register AHMV as the first publisher and define real placements.
3. Publisher SDK.
4. QMAPS enrichment adapter.
5. Connect the FLEXS runtime caller to the implemented attribution endpoint.
6. Local Lab creative workflow.
7. Stripe/central Product Catalog checkout for ADS plans.
8. CPM aggregation, verified CPL billing, fraud signals and frequency caps.
9. Reporting: impression -> click -> lead -> call/form -> sale.
10. External publisher/revenue-share support only after owned-network metrics are stable.

Run:

```bash
npm run db:generate
npm run qa:ads
npm run typecheck
npm run lint
npm run build
```

## Operational incident update — 2026-12-14 (TAKATAK production 503)

**Status: NOT LIVE-CERTIFIED.** The Ads foundation and automated safeguards are present in source, but the public TAKATAK origin currently returns the generic Coolify 503 page before any Ads route can be verified. Do not mark this product 100% live or change apex DNS based on this incident.

### Current evidence

- Main observed: d807861abd15748d081d37f6f33cae568382ae65 (2026-12-13 04:55:19Z).
- Independent read-only runner 49281648486 (2026-12-14 12:02:37–12:02:43Z): DNS A 31.220.96.134; AAAA 2605:a144:2362:1936::1; HTTPS certificate CN/SAN takatak.ca, Let's Encrypt YR1, valid 2026-10-16 through 2027-01-14. GET https://takatak.ca/api/health and /api/health/ready both returned HTTP 503 from IPv4 31.220.96.134, HTML title Site not available, generic Coolify copy, and no X-TAKATAK-Release.
- Independent repeat 49281840119 (2026-12-14 12:03:44–12:03:51Z) returned the same A/AAAA, certificate and two IPv4 503 responses. The default HTML lists possible causes: domain not attached to a Coolify resource / DNS targeting another server; application stopped, deploying or crashed; or application health check failing. These are generic alternatives, not a diagnosis.
- Chromium public smoke 49207938982 attempt 1 (03:49 UTC): all 34 French/English page views failed HTTP 503 with the generic Coolify page. Guardian 49205910050 attempt 1 (03:31 UTC): apex liveness/readiness, release header, login, anonymous dashboard gate, www and intake were blocking failures; certificate checks passed.
- Fresh reruns of Guardian 49205910050 and Chromium smoke 49207938982 were requested at 12:49 UTC (attempt 2); both runs were queued at the last check. Their results must be added after completion.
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

**Completion:** 0/2 public health endpoints passing at the last completed live probe; 0 exact live Ads serving receipts. Code/CI safeguards pass, but no truthful overall completion percentage is assigned while production runtime and required product dependencies remain unverified. No email, purchase, payment, reset, disconnect, DNS change, deployment, restart or production data mutation was performed.


## Fresh public probe reruns — 2026-12-14 12:51 UTC

- Guardian run 49205910050, attempt 2, completed FAILURE at 12:51:34Z. The production job again reports readiness HTTP 503 and a missing/non-full X-TAKATAK-Release header; the blocking probe remains failed.
- Browser smoke run 49207938982, attempt 2, completed FAILURE at 12:51:56Z. All 34 French/English page views again returned HTTP 503 and the generic Coolify page. The outage remained present at the latest independent recheck.
- This removes the earlier “reruns queued” uncertainty. It does not identify the container/Traefik/database/Supabase cause because no app JSON or Coolify resource logs are exposed by the public response.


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
