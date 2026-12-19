# Core dashboard UX and data-integrity checkpoint — 2026-12-14

## Scope
Independent TAKATAK core dashboard pass: KPI truthfulness, date-range input validation, French client-facing copy, and regression tests. This does not modify the separate production recovery (#603), Analytics (#604), Growth inbox (#605), or native mobile (#606) branches.

## Source findings on main
- Base: `d807861abd15748d081d37f6f33cae568382ae65`.
- `src/lib/dashboard/home-data.ts` calculated the home-screen **Conversions** KPI from ad clicks when clicks were nonzero, otherwise from leads with the internal-only status `won_internal`. Neither is a server-confirmed conversion receipt. This mislabeled intent/activity as a business outcome.
- `parseDay()` accepted any string matching YYYY-MM-DD if JavaScript produced a Date; impossible calendar dates such as 2026-02-31 could normalize into another date instead of falling back.

## Changes on this branch
- The home dashboard now leaves Conversions unavailable (null value and comparison, no sparkline) until a server-confirmed conversion receipt is connected. It no longer queries ad-click counts or internal-only won-lead counts to populate that KPI. Ad impressions remain available for the Advertising performance slice.
- Added explicit English/French copy explaining the missing server-confirmed receipt and kept the card routed to the Leads inbox.
- Strict date parsing now round-trips the parsed UTC date to the original YYYY-MM-DD input, rejecting impossible dates while preserving valid leap days.
- Added regressions to the existing `qa:dashboard-labels` CI step for impossible dates, valid leap day, reversed ranges, unavailable conversion value/provenance, and French copy.
- Updated `WORKLOG.md`; no database schema, migration, secret, provider, or external-send changes.

## Verification
- Confirmed from `package.json` and `.github/workflows/ci.yml` that `qa:dashboard-labels` is part of pull-request CI.
- Source read-back confirms the old ad-click / `won_internal` conversion calculations are absent and the strict calendar-date guard and new tests are present.
- Exact-head GitHub CI is pending; no local test runner was available through this GitHub-only session. Do not treat the assertions as executed until the PR's CI reports success.

## Release / LIVE status
- PR is draft and unmerged. No merge or deployment performed.
- Public `takatak.ca`, `www.takatak.ca`, `/api/health/ready` and `/api/health/live` could not be opened by the available public reader in this pass. Existing issue #522 evidence remains the prior 34/34 HTTP 503 report; no new public status or served SHA was obtained.
- Production remains NO-GO / not certified 100% LIVE. The separate #603 recovery lane and operator release gate remain unchanged.
- No email, external message, purchase, reset, disconnect, DNS/config/secret/database mutation, manual CI dispatch, merge, or deployment.

## Next
Wait for automatic exact-head CI; fix only any attributable regression on this branch. After reviewed merge and separately authorized release, verify the actual served SHA, readiness, and authenticated workspace journey before calling the change LIVE.
