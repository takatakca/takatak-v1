# Runtime health and recovery checks

Use this checklist when the container appears healthy but the public site is unavailable. Record the time, the requested revision, the observed revision and the result of each check in the incident log. Keep credentials and customer data out of that log.

## Distinguish the three signals

| Check | Passing result | What it establishes |
| --- | --- | --- |
| `GET /api/health/live` | HTTP 200 with `alive: true` | The application process responds. The container uses this check without contacting dependencies. |
| `GET /api/health/ready` | HTTP 200 with process, database and Supabase all reporting `ok` | The application can serve requests that depend on those services. Use this check for external monitoring. |
| Release verification | Both revision headers agree with the reviewed commit | The public endpoint reports the expected release. |

A timeout leaves the HTTP status unknown. Record whether the failure occurred during name resolution, connection, TLS negotiation or the response. An HTTP 503 alone cannot distinguish a routing failure from a failed dependency.

## Investigate before changing production

1. Confirm the application, host, domain binding and active image in the authorized operator view. Compare the request time with the deployment history. If a request timed out, check whether it was accepted before considering a retry.
2. Check the process and container health, upstream port, proxy route and dependency status. Correlate redacted logs by timestamp. If liveness passes and readiness fails, inspect dependencies before restarting a healthy process.
3. Verify that a restorable backup and a known good release are available. Obtain the applicable release approval before any operational change. Handle migrations and DNS changes separately.
4. After an authorized release, run `node scripts/ops/live-readiness.mjs --origin https://takatak.ca --expect-sha FULL_40_CHARACTER_COMMIT_SHA` with the reviewed commit substituted. Confirm both `X-TAKATAK-Release` and `X-TAKATAK-Revision`. Record missing or mismatched values as unverified.
5. Check the apex and www site, language selection, search, account entry and dashboard access. Use authorized fixtures for tenant isolation. Track scheduled work, Lab, external integrations and billing separately.

The process and dependency tests are in `scripts/verify-runtime-readiness.ts`. Run the mocked HTTP checks with `node --test scripts/ops/live-readiness.test.mjs`. These checks can run offline.
