# TAKATAK — Technical SEO & indexation audit
Date: 2026-12-14
Scope: independent, read-only technical SEO/indexation audit of takatak.ca and the current TAKATAK V1 source.
Status: evidence complete; notes-only branch; no source fix, PR, CI run, merge, deployment, DNS change, or Search Console mutation.

## 1. Target identity and boundaries

- Production site: https://takatak.ca/
- Correct source repository: https://github.com/takatakca/takatak-v1
- Audited source branch: main
- Audited main SHA: 5caadd1befa9e590c96dc219c5f72dbeebdb10a5
- Explicit exclusions: inntime.ca and every BesoinAvocat repository/file. The historical takatakca/takatak Vercel document was read only as historical context; it is not the current source target.

## 2. Work performed and evidence volume

- Read 49 repository configuration/build/deployment files, including root config, all 23 GitHub workflow definitions, mobile and monitoring configuration, Docker, lockfiles, and migration configuration.
- Read more than 40 additional website, routing, metadata, sitemap, robots, marketplace, and SEO source/test files.
- Read 15 TAKATAK Google Drive project documents, including the current Phase 5 audit, broken-link/redirect/sitemap audit, Schema.org/social metadata audit, live journal, core-completeness audit, current mobile audit, SEO handoffs, and the historical repository audit.
- Live-audited all 90 URLs parsed from the production sitemap plus three additional URLs outside the sitemap (homepage slash variant, /blog, /checkout): 93 unique live page URLs.
- All 90 sitemap URLs were fetched by the live on-page auditor in four batches; no batch was truncated and no URL was skipped. The 20 GSC-unknown URLs were separately re-audited: all returned HTTP 200, self-canonical, indexable, and had 51–64 internal links. They are not orphan pages.
- Inspected 93 unique URLs in Google Search Console URL Inspection (94 rows were returned because the homepage no-slash row appeared twice).
- Fetched and parsed https://takatak.ca/sitemap.xml through the connected Search Console sitemap-performance workflow: 90 unique URLs. 31 of those URLs received impressions in the selected 28-day period; this is an impression count, not an indexation count.
- Search Console properties available: sc-domain:takatak.ca and https://takatak.ca/. Both are verified/owner-accessible.

## 3. Executive findings

| Priority | Finding | Evidence | State |
|---|---|---|---|
| P1 | Sitemap is live but not submitted in Search Console | list_sitemaps returned zero submitted sitemaps for both the domain and URL-prefix properties; direct sitemap fetch parsed 90 URLs | Owner/coordinator action required; not submitted |
| P1 | Sitemap homepage URL disagrees with the page canonical | Sitemap includes https://takatak.ca (no slash); live homepage canonical is https://takatak.ca/; GSC reports user canonical with slash and Google canonical without slash for the no-slash URL | Not fixed |
| P1 | Search and transactional/placeholder pages are indexable | /search, /marketplace/search, /blog and /checkout return HTTP 200 and are live-indexable; /checkout also has no canonical | Covered by open PR #610; not live |
| P1 | www host is canonicalized but not redirected | https://www.takatak.ca/ returns 200 with canonical https://takatak.ca/; http://www.takatak.ca/ returns 302 to https://www.takatak.ca/ and then remains on www | Human decision pending in docs/DECISIONS.md |
| P1 | HTTP-to-HTTPS redirects are temporary at the live edge | http://takatak.ca/ returns 302 to https://takatak.ca/; http://www.takatak.ca/ returns 302 to HTTPS www. Source proxy helper intends a 308 but live edge behavior is 302 | Infrastructure/source discrepancy; not changed |
| P2 | 20 of 90 sitemap URLs are unknown to Google | GSC URL Inspection: 20 sitemap URLs unknown; each of the 20 live URLs returned 200, self-canonical and 51–64 internal links | Discovery/indexing lag, not orphaning |
| P2 | Marketplace titles are frequently too long | Live titles on categories commonly 68–97 chars; gig titles commonly 83–120 chars | Patch plan only |
| P2 | Image alt text is missing repeatedly | Live crawler typically found two images without alt text on a page | Patch plan only |
| P2 | Inner pages lack detectable structured data | Homepage Organization/WebSite/WebPage JSON-LD exists but Organization lacks recommended logo; most inner pages have no JSON-LD detected | Patch plan only |
| P2 | Category pages have thin/repetitive copy | Marketplace category pages commonly about 280–305 words | Editorial improvement required |
| P2 | Hreflang exists only on homepage locale variants | Homepage variants expose four hreflang links; other public pages expose zero | Depends on intended locale URL architecture |

No critical or high-severity on-page issues were detected. The highest current on-page issue is medium severity: /checkout has no canonical tag. Severity and business priority are not identical: the indexability policy, sitemap submission, and canonical-host issues are still P1 because they affect crawl/index control.

## 4. Live page audit totals

The live auditor returned:
- 93 unique URLs audited (90 sitemap URLs + three extras).
- 278 on-page findings: 0 critical, 0 high, 1 medium, 277 low.
- All 90 sitemap URLs were fetched and classified as indexable by the live auditor.
- The three extra pages were also live-indexable; /checkout is the one medium canonical finding.
- One H1 was present on the sampled public pages. No systematic H1-missing defect was observed.

The most repeated low-severity findings were overlong titles, missing image alt attributes, missing structured data on inner pages, and thin category copy. The Marketplace catalogue is the densest concentration: bilingual titles append both French and English labels plus the brand, producing many 80–120 character titles.

## 5. Google Search Console indexation results

### 5.1 URL Inspection coverage

Across the 93 unique inspected URLs:
- 67: Submitted and indexed
- 21: URL is unknown to Google
- 2: Duplicate, Google chose different canonical than user
- 2: Excluded by noindex
- 1: Alternate page with proper canonical tag

For the 90 URLs in the sitemap specifically:
- 66 submitted and indexed
- 20 unknown to Google
- 2 duplicate classifications
- 1 noindex classification
- 1 alternate canonical classification

The coverage label is the URL Inspection API's URL-level state; it does not prove that the sitemap itself is currently submitted. The sitemap listing endpoint separately returned no submitted sitemap for either property.

The two duplicate classifications are /services/automation (last Google crawl 2026-10-21) and /marketplace/gigs/website-restaurant (last crawl 2026-10-26). The returned canonical fields match the requested URL in both records, so these are historical/stale classifications to re-inspect after a fresh crawl, not confirmed current canonical mismatches.

The noindex classifications are /terms (last Google crawl 2026-08-22) and /checkout (last crawl 2026-09-22). Both pages are indexable in the current live on-page audit; these GSC states are historical and stale. The open PR #610 sets checkout to noindex.

The Spanish homepage URL /?lang=es is stored by GSC as an alternate to /?lang=en from a 2026-12-11 crawl. The live audit on 2026-12-14 now reports a self-canonical Spanish URL, HTML lang=es, and four hreflang entries. Treat the stored GSC result as stale and re-inspect after the next crawl.

### 5.2 URLs unknown to Google

The 20 unknown sitemap URLs are:
- /marketplace/gigs/lead-campaign
- /marketplace/gigs/automation-setup
- /marketplace/gigs/reels-shorts-plan
- /marketplace/gigs/retargeting-campaign
- /marketplace/gigs/tiktok-ads
- /marketplace/gigs/google-ads-campaign
- /marketplace/gigs/meta-ads
- /marketplace/gigs/landing-page
- /marketplace/gigs/website-starter
- /marketplace/category/flyer_design
- /marketplace/category/branding
- /services/marketplace
- /services/reviews
- /services/mobile-apps
- /foodhub
- /transfert
- /infolettre
- /privacy-manager
- /monitoring
- /contact

All 20 were fetched live as HTTP 200, with self-canonical, indexable=true, noindex=false, and 51–64 internal links. This is not evidence of orphan pages. Likely next steps are sitemap submission, recrawl, and unique content improvement rather than inventing more links.

### 5.3 Search performance

Selected 28-day Search Console summary (2026-11-14 to 2026-12-11):
- 30 clicks
- 533 impressions
- 5.63% CTR
- Average position 10.51
- Compared with the prior 28 days: +20 clicks, +369 impressions, average position worsened by 3.83 positions.
- 31 of the 90 sitemap URLs received impressions during the period. This is not an indexation count.

## 6. Robots, sitemap, canonical, redirects, hreflang, duplicates, pagination

### Robots
Source file src/app/robots.ts allows public crawling and disallows private/system paths including /api/, /dashboard/, /oauth and verification paths; it advertises the sitemap URL. GSC reports robotsTxtState=ALLOWED for inspected pages with crawl records. The raw robots.txt body was not retrieved by the public page reader in this session, so this conclusion is based on source generation plus GSC robots state, not a raw-body snapshot. There is no robots disallow for /search, /marketplace/search, /blog or /checkout; those routes need meta robots noindex, not a robots.txt block.

### Sitemap
- Live sitemap URL: https://takatak.ca/sitemap.xml
- Live parser result: 90 unique URLs; no duplicate URL strings in the sitemap response.
- Neither Search Console property currently lists a submitted sitemap.
- Current main source includes /search and /marketplace/search in the sitemap; PR #610 removes both.
- Current main source emits lastModified: new Date() for static, service, category and gig URLs despite having no content-specific update timestamp. This fabricates freshness. PR #610 removes synthetic lastModified values.
- Root sitemap URL is https://takatak.ca (no slash), while the live homepage canonical is https://takatak.ca/. GSC selected the no-slash version as Google canonical for the no-slash sitemap entry, despite the user canonical being the slash version. Normalize the root sitemap entry to the exact canonical slash URL.

### Canonicals and duplicate hosts
- https://takatak.ca/ returns 200 and is self-canonical.
- https://www.takatak.ca/ returns 200 and declares canonical https://takatak.ca/, but it does not redirect to apex.
- http://www.takatak.ca/ returns 302 to https://www.takatak.ca/ and remains on www; the HTTPS www page then canonicalizes to apex.
- http://takatak.ca/ returns 302 to https://takatak.ca/.
- The source proxy helper preserves the host and intends a 308 for HTTP, but live edge responses are 302. This indicates edge/proxy behavior differs from the intended source helper.
- docs/DECISIONS.md explicitly leaves the www-to-apex redirect as a human decision pending since 2026-11-07. No redirect policy was changed.
- /services/domains -> /domain is a live 308.
- /services/hosting -> /hosting is a live 308.
These two legacy aliases are correct and should not be duplicated in sitemap.

### Hreflang and languages
- Homepage FR/EN/ES variants expose four alternate language links; live /?lang=en and /?lang=es are self-canonical.
- Inner service, category and gig pages expose zero hreflang links and currently use one URL per page with language selection via site preference/cookie. That is not automatically an error if each page is intended to have one canonical URL and language is not a separate indexable URL.
- If TAKATAK wants separate French, English and Spanish organic landing pages beyond the homepage, create stable locale-specific URLs and reciprocal hreflang for each route. Do not emit hreflang to the same URL unless that is a deliberate architecture decision. Keep HTML lang aligned with visible content.
- PR #610 adds an actual Spanish homepage body; it is not yet live.

### Search pages and pagination
- /search and /marketplace/search both return HTTP 200, are self-canonical and live-indexable.
- Marketplace search accepts q, category, sort and group parameters; the resolver has no page, offset or cursor parameter. No paginated URL pattern was found in the current route/source audit.
- Query/filter variants therefore create crawlable search states on an indexable route. They should be noindex,follow and excluded from the sitemap; PR #610 adds those directives and removes the two search routes from the sitemap.
- If true pagination is introduced later, define page-1 and subsequent-page canonical/indexation rules explicitly; do not silently canonicalize materially different pages to page 1.

### Orphan analysis
The 20 GSC-unknown pages were all checked live and each had 51–64 internal links. None of those 20 is an orphan by the available evidence. Unknown-to-Google means Google has no indexed/crawl record for the URL, not that the site has no internal links.

## 7. Existing PR #610 — avoid duplicate fixes

Existing PR: https://github.com/takatakca/takatak-v1/pull/610
- OPEN / DRAFT / UNMERGED; 6 commits, 20 files changed; head 2501cff1de8b94da44b914d1770827ff4b53fdd9; base main 5caadd1befa9e590c96dc219c5f72dbeebdb10a5.
- Exact-head CI run 49376721326 completed SUCCESS; the PR note records 19 website SEO checks passed.
- It implements: a real Spanish homepage body; noindex for /search, /marketplace/search and /checkout; noindex for empty /blog and connected blog placeholders; invalid blog hosts become true 404; removes search routes from sitemap; removes synthetic sitemap lastModified; adds a 39-route indexability registry and legal canonical checks.
- It is not merged or deployed. Current live pages still show search/search-marketplace/blog/checkout indexable.
- The PR also contains non-SEO changes (social publishing labels/receipts, MediaLoop focus management, website layout parallel reads, Prisma comment). It is broader than a pure SEO patch and should receive an explicit scope review before merge.
- This audit did not alter or rebase PR #610, did not create a competing code PR, and did not claim its changes are live.

## 8. Prioritized patch plan — not applied

| Priority | Proposed change | Files/surface | Reason / acceptance |
|---|---|---|---|
| P1 | Normalize sitemap homepage URL to https://takatak.ca/ | src/app/sitemap.ts | Sitemap URL exactly equals live canonical; GSC user/Google canonical mismatch disappears after recrawl |
| P1 | Owner decision on www host; if approved, 308 www -> apex and permanent HTTP -> HTTPS at edge | Coolify/Apache/edge + src/proxy.ts policy | https www no longer serves a second 200 URL; HTTP redirect no longer 302; query/path preserved |
| P1 | Review and authorize existing PR #610; deploy only through owner gate | PR #610 | Existing code fixes indexability and Spanish homepage; confirm exact live release SHA after authorized deployment |
| P1 | Submit https://takatak.ca/sitemap.xml in the domain Search Console property after owner approval | Search Console | GSC sitemap list currently empty; then monitor discovered/indexed coverage |
| P2 | Shorten category/gig titles to one language per URL and about 50–60 chars | marketplace metadata/catalog | Current category titles 68–97 and gig titles 83–120 chars |
| P2 | Write concise page-specific meta descriptions | service/category/gig metadata | Remove >160-char and very short descriptions; avoid duplicate bilingual concatenation |
| P2 | Fix missing alt text on informative images; use empty alt for decorative images | shared public shell + marketplace images | Repeated two missing alt attributes per page |
| P2 | Add global Organization/WebSite JSON-LD with verified logo; BreadcrumbList on service/category/gig pages; Service/Product/Offer only where facts are accurate | structured-data.ts + website layout/routes | Homepage Organization schema lacks logo; inner pages mostly have no structured data |
| P2 | Expand category copy with unique service scope, examples, deliverables, FAQs and local intent | marketplace catalog/category views | Many category pages are only about 280–305 words and share template copy |
| P2 | Reinspect GSC duplicate flags and Spanish canonical after fresh crawl | Search Console | Current duplicate flags are old (Oct 21/26); Spanish GSC crawl predates current live self-canonical |
| P3 | Decide whether separate FR/EN/ES routes are required for all public pages | URL/i18n architecture | Only homepage has distinct locale URLs and hreflang today |

No patch was applied because the current project note/PR gate holds source, CI and production changes; only notes are authorized in this request. The existing PR #610 already covers the overlapping indexability fixes.

## 9. Exact verification gates after authorization

1. Owner decides whether www must redirect to apex; preserve path/query and use a permanent redirect.
2. Coordinator reviews PR #610 scope, separates unrelated changes if appropriate, and obtains explicit merge/deploy authorization.
3. After deployment, verify the exact X-TAKATAK-Release SHA before and after the crawl; do not infer LIVE from a green PR.
4. GET-only verify /, /?lang=en, /?lang=es, /search, /marketplace/search, /checkout, /blog, one invalid /blog/<host>, /robots.txt, /sitemap.xml, www, HTTP, and legacy aliases.
5. Confirm live robots meta, canonical, hreflang, sitemap root slash, lastmod behavior and redirect status/chain.
6. Submit the sitemap to the domain property only after owner approval; then re-inspect all 90 sitemap URLs and compare indexed/unknown/duplicate/noindex counts.
7. Re-audit Marketplace title/description/alt/schema changes and ensure the 20 formerly unknown pages remain linked and become crawlable.

## 10. No-action confirmation

No code/source/config change, branch-based code patch, PR, CI rerun, merge, deployment, restart, DNS change, GSC sitemap submission, email, external message, purchase, account creation, sign-out or reset was performed. The only GitHub write for this task is a documentation-only branch containing this audit and a WORKLOG entry; no PR was opened, so CI/deployment was not triggered. The Drive note is stored separately in 00 — Opérations TAKATAK.

## Appendix A — 49 configuration/build/workflow files read

1. .cpanel.yml
2. .dockerignore
3. .env.example
4. .npmrc
5. .nvmrc
6. .github/workflows/ci.yml
7. .github/workflows/coolify-image.yml
8. .github/workflows/coolify-production-deploy.yml
9. .github/workflows/guardian-public-smoke.yml
10. .github/workflows/public-browser-smoke.yml
11. .github/workflows/release-production.yml
12. .github/workflows/release-staging.yml
13. .github/workflows/production-scheduler.yml
14. next.config.ts
15. package.json
16. vercel.json
17. tsconfig.json
18. postcss.config.mjs
19. eslint.config.mjs
20. .claude/settings.json
21. .github/workflows/domain-renewal-notices.yml
22. .github/workflows/legacy-domain-renewal-preview.yml
23. .github/workflows/local-citation-audit.yml
24. .github/workflows/managed-transfer-intake.yml
25. .github/workflows/mobile.yml
26. .github/workflows/monitoring-pilot.yml
27. .github/workflows/preview-auth-branch.yml
28. .github/workflows/reconcile-phone-email-staging.yml
29. .github/workflows/reconcile-production-migrations.yml
30. .github/workflows/reconcile-staging-migrations.yml
31. .github/workflows/resolve-customer-intelligence-baseline.yml
32. .github/workflows/review-cockpit.yml
33. .github/workflows/upmind-price-check.yml
34. .github/workflows/validate-production-artifact.yml
35. .github/workflows/vip-transfer-policy.yml
36. .gitignore
37. Dockerfile
38. deploy/linux/Dockerfile
39. docs/media/runway-pack.json
40. docs/media/youtube-uploads.json
41. mobile/app.json
42. mobile/package.json
43. mobile/tsconfig.json
44. ops/monitoring/.dockerignore
45. ops/monitoring/.env.example
46. ops/monitoring/compose.yaml
47. ops/monitoring/sites.json
48. pnpm-lock.yaml
49. prisma/migrations/migration_lock.toml

## Appendix B — 15 Google Drive documents read

1. 2026-12-13 23:12 EST — TAKATAK.ca — Phase 5 finalisation audit and blockers
2. 2026-12-14 — TAKATAK — Broken links, redirects & sitemap integrity audit
3. 2026-12-14 — TAKATAK — Audit données structurées, Schema.org et métadonnées sociales
4. TAK Project — core completeness audit — 2026-12-14
5. 2026-12-10 — takatak.ca — Recette publique et relève LIVE
6. 2026-12-08 15-35 — TAKATAK — JOURNAL — takatak-v1 audit revérifié contre main
7. 2026-12-05 — takatakca/takatak — Vérification de production Vercel (historical only; not the target repository)
8. 00 — REGISTRE TAKATAK — tout le travail depuis le jour 1
9. 00 — JOURNAL — État en direct
10. TAKATAK mobile experience finalization — 2026-12-13
11. 2026-12-01 — TAKATAK — JOURNAL — Knowledge AI exploration / PR #464
12. 2026-12-04 — TAKATAK — Journal de livraison du tableau de bord
13. 2026-12-14 08-19 EST — SEOTAKATAK — Post-sync verification addendum
14. SEOTAKATAK — Relève GitHub et Merchant API v1 — 2026-10-28
15. takatak.ca — PR #240 : tout le travail du 3 novembre, preuves et réglages

End of audit.