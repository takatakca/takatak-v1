# TAKATAK mobile apps: store presence (checked 2026-12-08)

Read-only research. Method: repo review at `origin/main` 83a4409c, then public web checks on 2026-12-08 (curl and Firecrawl scrape/search/Alexandria). Nothing below claims a listing exists unless it was seen in a public page. Signed: Claude Code @ cloud (takatak-v1).

## 1. What exists in the repo

| Item | Where | Facts |
|---|---|---|
| Native app v2 (Expo / React Native, SDK 57) | `mobile/` | Android package and iOS bundle id `ca.takatak.app`, version `2.0.0`, Android `versionCode` 100, iOS `buildNumber` 1. See `mobile/app.json`, `mobile/README.md`. |
| Store build pipeline | `.github/workflows/mobile.yml` | Type check, tests, JS bundle; Android `TAKATAK-native-test.apk` (debug-signed) and `TAKATAK-native-unsigned-for-play.aab`; iOS simulator build; `takatak-store-kit` artifact (AAB + APK + `apksigner.jar` + `SIGNER.bat`). No store upload step, no secrets. |
| Owner-PC signing kit | `mobile/store-kit/` | Owner copies the existing PWABuilder `.keystore` next to the kit, runs `SIGNER.bat`, gets `TAKATAK-v2-google-play.aab` and `TAKATAK-v2-amazon.apk`. The key never goes to GitHub or Drive. |
| Earlier "PWA in the stores" package (v1) | `docs/APPS-MAGASINS.md`, `src/lib/pwa/manifest.ts`, `public/icons`, `public/screenshots`, `docs/store-assets/` | takatak.ca installable PWA, wrapped by PWABuilder as a Trusted Web Activity with id `ca.takatak.app`. Store images exist for Google Play, Apple, Microsoft, Amazon, Samsung and Huawei (`huawei-icon-216.png` only). |
| Digital Asset Links | `src/app/.well-known/assetlinks.json/route.ts` + `androidAssetLinks()` | Env-driven (`TAKATAK_ANDROID_CERT_SHA256`, optional `TAKATAK_ANDROID_PACKAGE`), 404 until a valid fingerprint is set. |
| Reviewer sign-in | `src/lib/mobile/review-access.ts` | Off unless `TAKATAK_MOBILE_REVIEW_EMAIL` and `TAKATAK_MOBILE_REVIEW_CODE` are set in Coolify; fictitious data only. Values must never go in the repo. |
| Mobile API | `src/app/api/mobile/v1/` | me, home, notifications, invoices, leads, web, team; `npm run qa:mobile-api`. |
| Policy pages for store forms | `/privacy-policy`, `/terms-of-service`, `/data-deletion`, `/contact` | All present in `src/app/`. |
| Store badges / download links in site code | none | No `play.google.com`, `apps.apple.com`, `appgallery` or Amazon link anywhere in `src/` or `public/`. No `/app`, `/apps`, `/download`, `/mobile` page (all 404). No `apple-itunes-app` smart banner. |
| WORKLOG evidence | 2026-11-18 (PR #351 PWA packaging), 2026-11-21 (PRs #371, #378, #381 native app, signing kit, reviewer access) | Records code merged, not store submission or review outcomes. |

Not in the repo: any Huawei-specific build (HMS/AppGallery Connect config, `agconnect-services.json`), any iOS project (Apple deliberately last, needs Apple Developer account), any `docs/` record of Play Console state.

## 2. Public checks (2026-12-08)

| Check | Result |
|---|---|
| `https://takatak.ca/.well-known/assetlinks.json` | HTTP 200, `application/json`, one `android_app` entry for `ca.takatak.app` with one SHA-256 fingerprint. So `TAKATAK_ANDROID_CERT_SHA256` is already set in production. |
| `https://takatak.ca/manifest.webmanifest` | HTTP 200, `application/manifest+json`. |
| `https://takatak.ca/` HTML | `<link rel="manifest">` only. No store links, no smart banner. |
| `https://takatak.ca/privacy-policy`, `/data-deletion` | HTTP 200 each. |
| `https://play.google.com/store/apps/details?id=ca.takatak.app&hl=en` (Firecrawl, `maxAge: 0`) | Play "Not Found" page, status 404. **No public Google Play listing for `ca.takatak.app`.** |
| Play search "takatak" (Alexandria `play-google-com/media/app_search`, 29 results) | Only unrelated apps (Moj Lite `com.next.innovation.takatak`, TakaTak Video Downloader, etc.). No Groupe TAKATAK result. |
| `https://www.amazon.com/gp/mas/dl/android?p=ca.takatak.app` (Firecrawl) | **Live Amazon Appstore listing**: "TAKATAK" by "Groupe TAKATAK", ASIN `B0HSHJ5SD4`, canonical `https://www.amazon.com/dp/B0HSHJ5SD4`, free, English and French, first listed 2026-11-23, **version 1.0.0.0** (size 885.9 KB to 1 MB), min Android 7.0, permission POST_NOTIFICATIONS, 4 screenshots, privacy policy `https://takatak.ca/privacy-policy`, data-deletion link `https://takatak.ca/data-deletion`, developer contact `support@takatak.ca`, no reviews yet. Matches the FR/EN listing text in `docs/APPS-MAGASINS.md`. |
| `https://appgallery.huawei.com/search/takatak` (Firecrawl) | Page renders, "Results for takatak: No results". **Not found on Huawei AppGallery** (search only; a hidden or regional listing cannot be excluded). |
| `https://itunes.apple.com/lookup?bundleId=ca.takatak.app&country=ca` | `resultCount: 0`. **No iOS App Store listing** (Canada storefront; other storefronts not checked). |

Interpretation, not observed: Amazon version 1.0.0.0 is the small PWABuilder wrapper (about 1 MB, notification permission only), not the native Expo v2 (version 2.0.0, much larger). The v2 APK has not reached Amazon. The live `assetlinks.json` fingerprint suggests an Android signing identity exists (Play Console or PWABuilder key); that does not prove a Play app is submitted or in testing, and a closed or internal Play track is invisible to public pages.

## 3. Status per store

| Store | Status | Evidence |
|---|---|---|
| Amazon Appstore | **Live, v1.0.0.0 (PWA wrapper)**. v2 native not submitted as far as public pages show. | Listing seen, ASIN B0HSHJ5SD4. |
| Google Play | **Not publicly live.** Submission or testing state unknown (closed/internal tracks are not public). | 404 on details page, absent in search; assetlinks live. |
| Huawei AppGallery | **Not found.** Assets exist (216 px icon), no Huawei account or build evidence in repo. | Search "No results". |
| Apple App Store | **Not found; not started** (owner decision: last, needs Apple Developer account). | iTunes lookup empty; no Xcode project, only simulator CI build. |
| takatak.ca itself | PWA installable, assetlinks live, **no link to any store, no smart banner, no download page.** | HTML and 404 checks above. |

## 4. What is missing for visibility

1. **Google Play:** a public (production) release. Needs, in Play Console: finished store listing (texts and images exist in `docs/APPS-MAGASINS.md` and `docs/store-assets/`), content rating, target audience, Data safety form, app access (reviewer credentials), privacy policy URL (exists), organization account verification (D-U-N-S) and production access (organization accounts skip the 12-tester, 14-day test), then review.
2. **Amazon:** upload v2 (`TAKATAK-v2-amazon.apk`, signed on the owner PC) as a new version of the existing listing; the Amazon listing must be re-reviewed. Add reviewer sign-in details.
3. **Huawei:** AppGallery Connect developer account and identity verification, app record, listing images (only the 216 px icon exists; screenshots and feature graphic can reuse Android ones), and a build the store accepts. The Expo app has no HMS dependency; push and other Google services are not used, so the plain APK may be accepted, but this was not tested.
4. **iOS:** Apple Developer Program (organization, D-U-N-S), App Store Connect record, signing certificates and provisioning, macOS build (GitHub macOS runner), TestFlight. Review rule 4.2 is lower risk for the native v2 than for the PWA wrapper.
5. **Site:** no way for a visitor to find the apps. Needs store links or badges and optionally a smart banner, once a listing is live.
6. **Reviewer access** (Google, Amazon, Apple, Huawei all ask): the two Coolify variables must be set and typed into each console.

## 5. Checklist

### Agent can do (code, docs, site links, metadata)

- [ ] After the owner confirms each URL: add a small store-links component (Amazon now; Google Play, AppGallery, App Store when live) to the footer and a `/app` page, FR/EN, with official badge assets, and `lang`-aware copy. Not done now: only the Amazon URL is confirmed live, the badges are brand artwork choices, and a one-store row would look unfinished. Run typecheck and lint when added.
- [ ] Add an `apple-itunes-app` smart banner only after an App Store id exists.
- [ ] Prepare Huawei listing images (screenshots, 1280x720 feature graphic) in `docs/store-assets/` from existing assets, and Huawei FR/EN listing text.
- [ ] Prepare the Play Data safety and Apple privacy answers as a reviewed draft from the app's real behaviour (account email, name, user id, device id; encrypted in transit; deletion at `/data-deletion`; no ads, no camera, mic or location, per `mobile/app.json`).
- [ ] Add an owner-facing runbook for setting `TAKATAK_ANDROID_CERT_SHA256` (including adding the Play App Signing fingerprint next to the existing one; up to 4 allowed) and verifying assetlinks with Google's Statement List tester.
- [ ] Re-run this public check after each owner step and update this document.
- [ ] If asked: add a Huawei-compatible build variant to `mobile.yml` (no store upload, no secrets) once AppGallery Connect requirements are known.

### Owner gesture required

- [ ] **Google Play Console:** pay the USD 25 fee, register the company (Groupe TAKATAK), D-U-N-S, complete identity verification; create the app `ca.takatak.app` if not yet created (state unknown from public pages); enrol in Play App Signing; fill listing, content rating, target audience, Data safety, app access; upload `TAKATAK-v2-google-play.aab`; submit for production review. Send the SHA-256 from App integrity to be set in Coolify (`TAKATAK_ANDROID_CERT_SHA256`).
- [ ] **Signing key:** keep using the existing PWABuilder `.keystore` and `signing-key-info.txt` on the owner PC (same key is required for the update); run `mobile/store-kit/SIGNER.bat`. Back the key up; never share it in chat, GitHub or Drive.
- [ ] **Amazon Developer Console:** upload `TAKATAK-v2-amazon.apk` as a new version of ASIN B0HSHJ5SD4, enter reviewer sign-in details, submit.
- [ ] **Coolify:** set `TAKATAK_MOBILE_REVIEW_EMAIL` and `TAKATAK_MOBILE_REVIEW_CODE` (owner-chosen values, typed only in Coolify and the store consoles).
- [ ] **Huawei:** register an AppGallery Connect developer account (free, identity verification), create the app, upload build and listing, submit.
- [ ] **Apple:** enrol in the Apple Developer Program (USD 99 per year, organization, D-U-N-S), approve App Store Connect record and signing; submit via TestFlight then App Store review.
- [ ] Approve merging any site-link change and confirm which store URLs may be public.

## 6. Caveats

- Web checks run from a cloud proxy: `curl` could not reach store hosts directly (proxy 403), so store results come from Firecrawl fetches. A 404 on Google Play can also mean a region restriction, a draft or a closed track; it only proves there is no public listing visible from that fetch location.
- Only the Canadian iTunes storefront and the Huawei search page were checked.
- No store console was accessible; review status, rejections and testing tracks are unknown.
