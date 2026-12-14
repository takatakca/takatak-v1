# TAKATAK — mobile experience audit and continuation
Date: 2026-12-13 (EST) / 2026-12-14 UTC
Scope: public mobile web/PWA, native Expo app, mobile usability, distribution and live proof.

## Executive status
NO-GO for a 100% LIVE claim. The production web origin is currently returning HTTP 503 in the latest repository browser/readiness checks. This prevents a trustworthy live mobile-web/PWA end-to-end test. Native source improvements are prepared in draft PR #606; the exact-head CI re-run is pending after a test-runner compatibility fix. No merge, deployment, store upload, email or customer-facing publication was performed.

## Sources checked
- Repository: takatakca/takatak-v1, main at d807861abd15748d081d37f6f33cae568382ae65.
- Root instructions and project state: AGENTS.md, WORKLOG.md, docs/TASK_QUEUE.md, docs/DECISIONS.md, docs/DEPLOYMENT.md, docs/AGENT_HANDOFF.md, docs/PROJECT_STATUS.md.
- Native app: mobile/README.md, mobile/package.json, mobile/app.json, mobile/src/app/*, mobile/src/lib/*, mobile/src/components/*, .github/workflows/mobile.yml, mobile/store-kit/LISEZ-MOI.txt.
- Store research baseline: docs/MOBILE_STORE_PRESENCE_2026-12-08.md.
- Live outage evidence: issue #522, browser run 49207938982 and Guardian run 49205910050. Latest independent browser check recorded 34/34 HTTP 503 failures across the public French/English route set; readiness also returned 503. See https://github.com/takatakca/takatak-v1/issues/522 and https://github.com/takatakca/takatak-v1/actions/runs/49207938982.
- Production recovery is already being handled in the separate continuity work (PR #603); this mobile task deliberately does not duplicate or modify that recovery work.

## Verified native app baseline
- Expo / React Native native app v2.0.0 is in mobile/, with Android package and iOS bundle id ca.takatak.app.
- Native app source was French-first: no getLocales()/language preference implementation was found in mobile source; date/number formatting defaulted to fr-CA. The dependency expo-localization is present.
- The app already provides a home metrics screen, alerts, a category-based tools directory, role/permission gates, invoices, leads, websites/domains, team and biometric lock. Specialist tools open in the secure web dashboard by design.
- Mobile workflow's last prior native run (run 44927678023) was cancelled; therefore it was not a current green native build proof.
- Store workflow builds artifacts but has no automatic store upload. Owner-PC signing kit is required; the signing key must remain on the owner's machine.

## Changes prepared in PR #606
- Device locale selects English for English devices and French otherwise.
- User can explicitly choose Français or English under Account > Language; preference is persisted in SecureStore.
- Core native screens, tab labels, stack titles, dashboard metrics, alerts, tools, invoices, leads, domains/hosting, team, workspace selection, sign-in, code verification and biometric lock have bilingual copy.
- Dates, relative timestamps, monetary values and status/role labels use fr-CA or en-CA.
- Compact controls and segmented controls now meet a 44-point minimum touch height; selected language is exposed as selected to assistive technology.
- Added locale and formatting unit tests.
- Draft PR: https://github.com/takatakca/takatak-v1/pull/606
- First native CI run found an ESM test-runner resolution issue caused by a runtime import from format.ts; typecheck passed. The formatter was changed to keep localeFor local and the type import erased at runtime. On exact head 329dbac1675695d3249563be4504a50cf5c281d1, native check is now SUCCESS (npm ci, TypeScript check, unit tests and JS bundle for Android/iOS). iOS simulator build and Android APK/AAB + owner-PC store-kit jobs remain IN_PROGRESS; root repository CI also remains IN_PROGRESS. Do not call the native platform builds or overall PR green until all required jobs complete successfully.

## Responsive/PWA evidence and limitation
- The repo contains PWA manifest, service-worker/install support and responsive checks. Earlier responsive checks covered 320, 360, 390, 768, 1024 and 1440 px layouts and FR/EN variants; these are code/CI checks, not proof of today's public origin.
- The live public site currently returns 503. Therefore do not claim live mobile-web rendering, authenticated mobile journeys, PWA installation, offline behavior, push delivery or Lighthouse/PageSpeed performance.
- PageSpeed/Lighthouse performance was not certified by the recent notes; PageSpeed requests were rate-limited (429) and no exploitable live Lighthouse result was recorded.

## Store status — last detailed public audit 2026-12-08
- Amazon Appstore: public TAKATAK listing existed as v1.0.0.0 (PWABuilder/PWA wrapper), ASIN B0HSHJ5SD4. The native Expo v2 was not shown as submitted.
- Google Play: no public listing for ca.takatak.app was found (details endpoint 404; closed/internal tracks could not be ruled out).
- Huawei AppGallery: search returned no result.
- Apple App Store: Canada lookup for ca.takatak.app returned resultCount 0; Apple was deliberately last per owner decision.
- This turn's direct store endpoints were not accessible through the web fetcher (robots/internal error), so 2026-12-08 remains the last detailed store evidence; no newer store state is claimed.
- Owner actions still required: sign the v2 artifacts locally with the existing keystore, configure reviewer access in Coolify, upload/submit through each store console and complete review. Do not upload keys to GitHub or Drive.

## Competitor check
Official HighLevel mobile documentation (modified 2026-11-03) describes a role-aware mobile homepage, Universal Search, four-category App Drawer, pinned apps, one-tap quick actions, Ask AI, dark mode and SaaS-tier enforcement:
https://help.gohighlevel.com/support/solutions/articles/155000008398-highlevel-mobile-app-experience
Vendasta's Business App positions a white-labelled client dashboard with metrics/reports, product access, communication and mobile app access:
https://support.vendasta.com/fr/business-app/
https://docs.vendasta.com/business-app/home/

TAKATAK already has the core dashboard, category-based tools directory, permission gates and secure account controls. The most relevant gaps are universal search, user-pinned shortcuts and a user-selectable light/dark mode. The current PR addresses the more fundamental FR/EN parity and touch usability. Universal search should wait for a permission-filtered API contract; no unscoped cross-tenant search or AI write actions should be copied. Pinned shortcuts are a good next low-risk increment once this PR passes CI and the owner approves the UX.

## Release gates / next actions
1. Wait for PR #606 exact-head CI and native iOS/Android bundle jobs; repair failures on the branch only.
2. Owner reviews and merges PR #606; no agent merges main.
3. Complete the separate production 503 recovery, then re-run public mobile web checks in FR/EN at 320/360/390/768/1024/1440 px, including sign-in, dashboard, alerts, forms, touch targets and keyboard focus.
4. Verify PWA manifest, service worker, install prompt, offline fallback and update lifecycle on the public origin.
5. Verify native signed Android/iOS builds on physical devices, then TestFlight/Play internal track; store review and publication remain owner-controlled.
6. Re-run live performance and accessibility measurements only after production readiness is healthy; record actual Lighthouse/PageSpeed output and device/browser versions.
