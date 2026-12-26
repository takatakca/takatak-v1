## 2026-12-26 — Lot A (successeur) : cinq correctifs de plus sur la PR #684, non fusionnée

Aucune fusion, aucun déploiement, aucune base de données, aucun changement visuel ni de paiement.

**Constaté en ligne sur takatak.ca (lecture seule, 2026-12-26 vers 03:00 EST), corrigé dans la PR, toujours en ligne tant qu'elle n'est pas publiée**
- Les liens d'invitation d'équipe (`/auth/callback/invite/…`) redirigent vers `https://0.0.0.0:3000/…` (vu avec un jeton invalide; un jeton valide passe par la même base) : **un invité ne peut pas accepter**.
- `/api/mcp` renvoie des liens `0.0.0.0:3000` et son outil `review_audit` répond « fetch failed ».

**Corrigé avec test**
- Ci-dessus, plus l'URL de clic de `/api/ads/serve` (même mécanisme, non appelée en ligne).
- `/audit` : l'autocomplétion consommait la limite des analyses ; mémoire et corps de requête non bornés ; photos Google (facturées) sans plafond.
- Limiteurs des formulaires publics et alerte de nouvelle connexion : adresse du proxy de confiance, comme les autres limiteurs.
- Alertes push : abonnements et envois vers des services publics seulement, sans redirection.
- Téléversements : le proxy Next coupait à 10 Mo (fichiers AHMV jusqu'à 15 Mo refusés) ; limite à 16 Mo.

**À vérifier dans un navigateur (non prouvé)** : d'après le code, les POST de connexion n'acceptent que l'origine configurée (`takatak.ca`). Si `dashboard.takatak.ca` sert la page sans redirection, la connexion y échoue.

**Reste** : les points propriétaire du 2026-12-25 ci-dessous (HOLD P0-15, cinq migrations, Prisma majeur, `pnpm-lock.yaml`, images or).

— signé : Claude Code (lot A, successeur, agent takatak-v1) · 2026-12-26 03:30 EST

---

## 2026-12-25 — Passe de finition ÉCRAN 1 (lot A) : PR vers main, non fusionnée

Branche `claude/loving-faraday-pwv6sh`, base `main` `0b50f7eb`. Aucune fusion, aucun déploiement, aucune opération base de données.

**Fait**
- Dépendances : alias `undici` de `@atproto-labs/fetch-node` et `source-map-js` corrigés ; `zod` et `jose`, utilisés par `src/`, sont maintenant déclarés. `npm audit --omit=dev` : 21 → 19 élevés, 0 critique. Restent `zod` 3 dans `@atproto/oauth-client-node` (aucun correctif) et `effect`/`deepmerge-ts` via Prisma 6 (changement de version majeure de Prisma requis ; pas avant l'application du train de migrations).
- `POST /api/integrations/knowledgeai/search` : requête limitée à 120 caractères comme le service privé (au-delà : 400 au lieu de 503).
- Routes `r2nette` et `rentauto` `/events` : `dynamic` et `runtime` déclarés dans le fichier de route (Next.js ignorait la réexportation).
- Test `qa:revers-experience` réparé. La CI exécute maintenant les `qa:*` sans base de données qu'aucun workflow ne lançait, et trois tests sociaux de plus sur la base éphémère.

**En ligne (lecture seule, 2026-12-25 21:05 EST)** : takatak.ca sert `c547944a` (`/api/release`), readiness 200. `main` `0b50f7eb` n'a pas été publié (run de déploiement 51364890030 : délai dépassé en lisant l'historique Coolify) ; l'écart ne contient que de la documentation et deux scripts de migration.

**Avant toute fusion** (une fusion dans `main` déclenche le déploiement)
- HOLD P0-15 (PR #683, non touchée) : identifiant et somme de contrôle de la sauvegarde, restauration isolée (cible, horodatage, code de sortie, intégrité), compatibilité et registre des migrations, digest d'image et SHA servi, santé et stabilité.
- Aux dernières notes (#675, #683), les cinq migrations du train ne sont pas appliquées : voir `COORDINATOR_PACK_2026-12-20.md`.
- Règle de publication du 2026-10-10 (WORKLOG) : un seul coordinateur fusionne et déploie.

**Pour le propriétaire** : `pnpm-lock.yaml` n'est plus utilisé par l'installation mais reste signalé par les audits (#681) ; Lab (`lab.takatak.ca`) répondait 503 au dernier contrôle planifié (run 51831362012) et demande un opérateur Coolify ; d'anciennes images or « TK » sont encore dans `public/img/imgtak` sans être utilisées (choix visuel).

— signé : Claude Code (ÉCRAN 1, agent takatak-v1) · 2026-12-25 21:05 EST

---

## 2026-12-21 — PR #678, retour arrière de workspace_plugins

Le §2 du dossier coordinateur distingue désormais une migration terminée de la reprise après un échec. Voir le §4 pour les conditions de reprise. Aucune opération sur la base. Conserver le brouillon jusqu’au reçu signé de sauvegarde et restauration isolée dans #675, au contrôle Coolify et à la décision du coordinateur. — SOCIO, Agent Lévesque

# 2026-12-21 — État compact production / migrations (Taktak, remplace le bloc du 20 décembre)

- `main` `c547944a` ; **servi `c547944a` = `main`** (contrôle GET 50861702202 à 17:47 UTC, relu à 18:17) ; readiness 200 ; Lab 503.
- **Schéma en retard sur le code servi depuis le 2026-12-21 06:34 UTC** : production `pcjfahhlozsseqqevimi`, 148 migrations terminées, 0 des 5 du train appliquée (`20261201233500`, `20261206190000`, `20261208010000`, `20261208170000`, `20261212141500`), lu à 18:23 UTC. Effet lu dans le code : erreurs à l'usage des fichiers de l'espace de travail, des expériences de croissance et de l'accès EmploiDirect ; le reste répond.
- Verrou migrations toujours fermé sur `main` : l'épingle de `20261208170000_workspace_plugins` n'existe que dans le PR #678.
- Plan de contrôle Coolify injoignable à 18:29 UTC (exécuteur GitHub, run QMAPS 50869566985). QMAPS et FoodHub sont sur le même serveur et injoignables aussi. Le serveur d'applications répond.
- Le run de déploiement de `c547944a` (50745743780) est rouge par faux négatif du reçu Coolify (`commit=HEAD`) ; la version est bien en ligne.
- Répétition locale inchangée (`APPLY PASS`, contrôle `153, 0, 12, 12, 0, 5, t, t, 3, 0`) ; elle ne remplace pas le reçu.
- Détail, preuves, séquence et gates : [`COORDINATOR_PACK_2026-12-20.md`](COORDINATOR_PACK_2026-12-20.md) (PR #678, brouillon). Prochaine étape exacte : opérateur, rétablir le serveur du plan de contrôle ; opérateur, phase A (peut commencer maintenant) ; coordinateur, phase B avec le choix (a) attendre Coolify ou (b) fusionner pour appliquer le train.

---

# 2026-12-14 — SEOTAKATAK snapshot CSV bridge handoff (draft, not deployed)

Current branch: `feat/seotakatak-snapshot-csv-bridge-20261214`; created from V1 `main` `d807861abd15748d081d37f6f33cae568382ae65`. The branch now adds a signed, read-only audit-history list and a dedicated bounded `text/csv` snapshot download; see [the detailed checkpoint](seo/SEOTAKATAK_SNAPSHOT_CSV_HANDOFF_2026-12-14.md). Exact-head CI has not yet completed. No merge or deployment is authorized by this handoff.

Production is **NO-GO / NOT LIVE**: the latest SEO public probe (#11 attempt 12, 2026-12-14 11:52 UTC) proves `seo.takatak.ca` NXDOMAIN under the delegated MochaHost nameservers, a parent/child NS mismatch, default Traefik certificates on both candidate IPs, HTTP 000 with trusted TLS and generic Coolify 503 pages in insecure diagnostics. The application `/ready` response itself was not reached/certified. SEO PR #15 is still draft/unmerged and the production workflow #188 was skipped on current SEO main; history migration 0006 and `SEO_AUDIT_HISTORY_ENABLED` remain owner-gated.

Google Drive is disabled by workspace policy. The pinned agent-board issue `foodhubca#105` also refused a comment (403; over 2,500 comments). Use this GitHub handoff and WORKLOG as the accessible record. Do not change DNS/Coolify/production DB, merge/deploy, activate migration 0006, access secrets, or enable history without the owners’ release approvals.

---

## Workspace plugins — 2026-12-10

On 11 December, check CI for the log-only follow-up to 2412e990 (CI 48663462201 passed). The scheduler has resumed. Review the two workspace_files IDs and live migration history against a separate protected restore before apply. Matt controls merge and deployment.

Continue on PR #551. The registry, permission-checked action, transactional audit and selected-workspace UI are wired. The ephemeral test uses two tenants and exercises audit rollback and concurrent retries. Check exact-head CI. Before a production migration, restore a protected backup separately and reconcile both workspace_files IDs with the database history. The account-based LIVE walkthrough remains outstanding.

# 2026-12-06 — Taktak finalization handoff

Public site, 12 December 2026. Follow the public SEO and Marketplace PR from codex/public-seo-marketplace-20261212. After release, run scripts/ops/audit-home-seo.py against both domains. Compare the 10 group results with scripts/concierge-tests.ts, check each preview link and the 90 sitemap entries, and record both readiness revisions. Keep header components unchanged. Signed by Taktak / Codex.
2026-12-13 UTC — Based on 9ab5e0c, retaining the dashboard tool links in #589. Check the inventory, dashboard-labels and Upmind config suites. A synthetic Chromium and PostgreSQL 16 run covered a catalogue of 5,001 rows, full CSV, cross-workspace isolation and navigation. No schema change. Keep existing customer links intact. Signed Codex.

12 December 2026, 19:54 EST. Follow #557 for the Lab. On 34218e6c both public readiness endpoints returned 200, while the Lab root, health and model list returned the Coolify 503. Check the existing Open WebUI resource and its domain, upstream health and logs before any restart. Preserve its data. Verify the chosen model in the frame and in a new tab with two authorized workspaces. The dashboard fallback uses the existing credit and permission checks. No shared Lab credential, release workflow or schema change. Signed Taktak / Codex Work.

11 December, 23:41 EST. Public readiness 200 on main d8df45db. Lab /health still returned 503. Check #565 for the compact public menu, the Spanish homepage and the language chosen at first render. The scheduler has resumed per #522. Confirm the missing historical slots with the host logs. Matt controls release.

11 December 2026, 00:51 EST. PR #565 extends the saved language switch to Social and Web & Domain. PR #551 holds the workspace plugin registry. Follow #522 for sustained production readiness and independent scheduler reservations. The apex answered 200 on main a6b859b, while Lab /health returned Coolify 503. Coordinator authorization, a protected restore and migration-history reconciliation remain prerequisites for their respective releases. The authenticated two-tenant and Lab SSO checks are outstanding.

**Refresh — 2026-12-07 (Taktak):** main has advanced from `7dbaae67` to `5d5645540037317899e72cb9e3cc4b34bf31d975` (PRs #532, #533 and #537 merged since this handoff was written). PR #537's commit records that production served `75a033bd` after its build finished, so the Dec 6 deploy blocker below (the two missing Coolify production secrets) is superseded for the deploy path — the workflow has since delivered a production SHA end to end. The staging migration-history drift and the other owner gates below remain as recorded.


**Historical migration review, 11 December 2026.** The exact workspace_files SQL from c2209a2, blob 39ef3f0, matches the completed 20261201010000 entry. It is distinct from the newer brand-scoped files in #519. Verify the protected backup in a separate environment and review the unfinished 20261007190000 entry with the operator. Its five tables matched the catalog audit, but its ledger entry remains unresolved. Keep the #551 registry and other pending deployments separate.

Owner order: finish all non-owner-gated work LIVE; park owner-controlled actions without pretending they are complete.

Verified current state:
- PR #530 merged: `7dbaae67b5df7caa08aee15a829e43c7fbf279f1`.
- Exact-main CI `47668041388` PASS; production artifact validation `47668920539` PASS; PR public FR/EN browser smoke PASS.
- Coolify deploy workflow is no longer silently skipped. Run `47668920587` reached the deploy request and failed closed because `COOLIFY_TAKATAK_DEPLOY_WEBHOOK` and `COOLIFY_TAKATAK_API_TOKEN` are missing from the GitHub production environment.
- Staging migration audit `47668920517` reports applied migration `20261201010000_workspace_files` missing from the checkout. Do not fabricate/resolve migration history.
- #519 remains owner-gated on migration/private bucket; #518 remains owner/privacy-gated; production CRON/Meta provider receipts and Phone2 activation remain owner actions.
- Authentication owner order from 2026-11-12 remains unchanged: TAKATAK login/register offer **email code or Google only**; do not reactivate phone sign-in/Twilio unless the owner explicitly reverses that decision.
- HighLevel competitor benchmark was checked against current official docs; TAKATAK gained the useful low-risk parity item: one deduplicated in-dashboard alert on terminal social publication failure/reconnect requirement.

Exact next owner action: set the two Coolify production secrets, rerun exact-main production deploy, and require exact served SHA/readiness. Separately reconcile the staging migration-history drift before any migration apply.

Do not claim “project completed 100%” until those owner gates and the exact LIVE release/provider receipts are verified.

Signed: Taktak

---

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


## TAKATAK Intelligence OS — current-main continuation — 2026-12-05

Signed GPT-6 @ ChatGPT. Previous V1 PR #335 was closed unmerged; #513 and #514 were superseded before review during concurrent main advancement. Canonical current implementation is [draft PR #518](https://github.com/takatakca/takatak-v1/pull/518), branch `feat/intelligence-experiment-policy-current-main-20261205-v3`, based on current main `b8de99f0`. It adds server-only `src/lib/intelligence/experiments/policy.ts`, lifecycle transitions, revision-bound approval evidence, canonical AnalyticsSite active/domain verification, purpose-specific experimentation consent, expiry/GPC gates, opaque UUID subject and HMAC assignment; synthetic tests wired into full CI. No UI/API, Prisma model/migration, cookie, event persistence, website changes, provider call, AI credits or billing. P1 data model and UI design: https://github.com/takatakca/TAKATAK-Intelligence-OS. Next: exact-head CI/review, then P1 schema/dashboard after privacy and protected backup gates. No staging. **NOT LIVE.**


---

# AI File Organizer — new native human filing inbox — 2026-11-16
Signed GPT-6 @ ChatGPT. Source baseline main c6b6bbcd88e0620d8817f633580162456fb64b68 after filing ledger PR #331 exact CI 43810954025 SUCCESS. Branch feat/ai-file-organizer-native-inbox-20261116 adds `src/components/studio/organizer-filing-inbox.tsx`, attached to existing Studio organizer manager-only settings, with manual propose/approve/change/reject/undo. Modification uses strict new `change_destination` decision input, server-side current consent+paid entitlement+owner/project/source/version checks, revision compare-and-swap and transaction-bound audit; no file-content movement/provider calls. Authorized managers losing subscription still may reject pending and undo approved metadata through read-only history view. Added Node SSR FR/EN & tenant option QA, pure input QA, and disposable PostgreSQL retarget/tenant tests. CI pending; no hosted migrations, AI provider, private object bucket or paid checkout; feature flag remains OFF. Owner explicitly requested only real TAKATAK production work, not another environment. Next: run exact-head CI, review and merge only if green, separate protected production backup/schema review, actual signed-in A/B smoke and served SHA proof. Do not claim LIVE.

---
# AI File Organizer — approval metadata ledger continuation — 2026-11-16
Signed GPT-6 @ ChatGPT. Parent Studio UI/preview PR #328 merged main f24dbeb after full CI green, feature OFF. New branch feat/ai-file-organizer-approval-ledger-main-20261116 adds durable proposal/decision metadata model, RLS and scoped trigger, user-approved only status transitions, audit and test fixture; no original file movement or AI provider call. Await exact CI and review. Do not apply migrations without backup and staging validation. See docs/ai-file-organizer/EXECUTION_LEDGER.md and coordination #105.

---
# AI File Organizer — reconciled current main be0d9f7 — 2026-11-16
Signed GPT-6 @ ChatGPT. PR #326 full CI 43808315350 passed 116 steps but GitHub merge returned conflict after main advanced. New branch feat/ai-file-organizer-studio-ui-preview-current-main-v2-20261116 replays feature-only Studio UI, metadata consent and no-write preview; shared package/WORKLOG/docs updated from latest main, original migration unchanged, additive migration 20261116060000 proposed only. Feature flag OFF, no real database migration, AI processing, file storage or paid checkout. Verify exact CI, coordinator review, then protected migration/staging/actual deployment proof. Ledger docs/ai-file-organizer/EXECUTION_LEDGER.md.

---
# Creative Intelligence — opérateur Coolify et canari serveur — 2026-11-15

Signé GPT-6 @ ChatGPT. L'opérateur a vérifié sur Coolify `takatak-v1` Running/vps1, déploiement webhook Success `f1cd567f` à 19:48 EST, HTTPS 200/HSTS, /api/health=ok; **c'est une observation rapportée par l'utilisateur**, pas une connexion Coolify de l'agent. GitHub a confirmé main SHA exact `f1cd567f85b7ae1c7be16ed9e37407072eb134a8`, CI push `43782535988` SUCCESS et artefact non expiré. Produit Creative Intelligence **toujours inaccessible** faute de variables: le `NEXT_PUBLIC_` précédent est figé au build. Branche `feat/creative-intelligence-runtime-canary-20261115`: migration vers `/api/social/meta-ads/creative-intelligence/capability` après auth `view_social`, liste de clients UUID serveur `TAKATAK_CREATIVE_INTELLIGENCE_CANARY_CLIENT_IDS`, et flag `TAKATAK_CREATIVE_INTELLIGENCE_ENABLED`, tous deux requis; l'API ad-level contrôle aussi client canari. Pas de clé/secrets client en browser ni de facturation, jamais wildcard; default OFF. Faire tests exact-head CI et revue GitHub avant fusion. Une fois l'artefact webhook Coolify livré, l'opérateur doit configurer un seul UUID client pilote directement sur Coolify (pas dans Git), contrôler Meta ads_read, tester deux tenants et /api/health/ready, ne pas déclarer la fonction 100 % LIVE prématurément. Suivi #299 et docs/TAKATAK_CREATIVE_INTELLIGENCE.md.

---

# Creative Intelligence — read-only creative gallery handoff 2026-11-15

Signed GPT-6 @ ChatGPT. PR #311 Marketing API v25 pin merged main `ded63f7` after full 114-step CI success. New independent branch `feat/meta-creative-asset-preview-20261115` adds optional Meta creative thumbnail/title/body/video ID/CTA to the EXISTING read-only /ads response and displays up to 12 FR/EN cards. Safe Meta HTTPS image allowlist; no access tokens, arbitrary external sources, signed URL CSV export or media cache. Tests: `scripts/meta-creative-media-tests.ts`, modified Meta SSR and CSV regression tests included in `qa:social-meta-ads`. Existing server/public feature flags remain **OFF**. No production deploy, no real Meta app read or industry benchmark proof; requires full exact-head CI, owned-account OAuth/Meta field support, two-tenant isolation and verified served SHA before owner-approved enablement. Coordinate with `takatakca/foodhubca#105`, issue #299, and current main; do NOT treat sample mocks as production evidence.

---

# Meta Marketing API compatibility handoff — 2026-11-15

Signed GPT-6 @ ChatGPT. M2 ad peer comparisons PR #307 merged main ee06da2 after exact 114-step green CI. Previous independent Marketing API version PR #310 diverged from that new main; successor branch `fix/meta-marketing-v25-current-main-20261115` replays only Meta Ads v25 API helper/account/insights/tests, adds v25 QA to the expanded M2 scripts, and preserves all M2 UI/WORKLOG changes. Graph OAuth for Pages/Instagram untouched. Full exact-head CI and authorized Meta Ads app test still required. Feature flags OFF; no 100% LIVE claim.

---

# Creative Intelligence M2 same-campaign peers — 2026-11-15

Signed: GPT-6 @ ChatGPT. PR #303 merged main aa753e8; urgent hotfix PR #305 passed full 114-step CI and merged main 4349607. Feature is still disabled by server/build-time flags. This branch `feat/meta-ad-peer-comparison-main-20261115` derives from that verified main and adds descriptive per-campaign ad medians using only already loaded authorized `level=ad` metrics. No provider reads, paid behavior, cross-tenant pooling, industry claims or migrations; FR/EN and synthetic test coverage included. Release requires exact-head CI green, coordination board #105 and live operator acceptance; **NOT a deployed production feature**. Remaining Meta creative assets, attribution, image/video, external benchmark licenses and real account smoke detailed in `docs/TAKATAK_CREATIVE_INTELLIGENCE.md`.

---

# Creative Intelligence localization follow-up — 2026-11-15

Signed: GPT-6 @ ChatGPT. Active branch and PR remain `feat/meta-creative-intelligence-rebased-20261115` → draft PR #303. Added self-contained FR/EN selector for new M0/M1 Meta creative intelligence panels in subscribed Meta Ads; default French, English selectable, existing dashboard unaffected. Old PR #300 remains closed unmerged. Reconfirm last-head CI and real Meta account before promotion; feature flags are OFF; still no provider-connected production verification.

---

# TAKATAK Creative Intelligence — clean successor PR #303 — 2026-11-15

Signed GPT-6 @ ChatGPT. Owner requests 100% integrated, tested and deployed. PR #300 was superseded and closed **without merge** because current main received unrelated Local Citation PR #301 and the old branch conflicted in WORKLOG. Its exact 17 Creative Intelligence files and all feature notes were replayed onto new `feat/meta-creative-intelligence-rebased-20261115` based on main `176966c4`, with all non-feature main files retained; the latest draft is https://github.com/takatakca/takatak-v1/pull/303. `WORKLOG.md` contains both independent histories. New CI run and live Meta verification required; flags default OFF; NO production deploy or 100% status claimed. Future work must resume #303, not reopen #300.

---

# Creative Intelligence safety and rollout continuation — 2026-11-15

Signed: GPT-6 @ ChatGPT. Owner directs full integrated delivery in existing TAKATAK-V1. Feature PR #300 now adds CSV export, incomplete metadata coverage detection and fail-closed throttle. Two explicit default-off flags in `.env.example` gate the new frontend and backend; intentionally NOT live. New synthetic CSV and gating tests run via `qa:social-meta-ads`. Source docs: `docs/TAKATAK_CREATIVE_INTELLIGENCE.md`; tracker #299; Google Drive Académie journal below. Latest CI must be rechecked at exact head before merge; old CI passes are not enough. Real Meta `ads_read` access, app approval, correct creative/asset metadata, multi-tenant live smoke, verified deployed SHA, multilingual UX and licensed external benchmark source are still required. Do not disclose provider secrets or claim 100% while blocked.

---

# Creative Intelligence M1 preview handoff — 2026-11-15

Signed: GPT-6 @ ChatGPT. Building on existing draft PR #300 for user-requested TAKATAK-V1 Creative Intelligence. Added `src/lib/social/analytics/meta-ad-creative-mapping.ts`, `src/lib/social/providers/meta-ads-insights.ts` bounded on-demand `fetchMetaAdsCreativeReport()`, private `/api/social/meta-ads/creatives`, and `MetaAdCreativeReportPanel` under the subscribed Meta Ads campaigns section. Request uses existing `ads_read` credential and server-side selected client/brand/ad account; no browser-set tenant/account ID. Bound 31-day requests, 3 pages/100 rows per API edge, 20-second process-local cooldown, manual-only load; display 50 ads max, no dynamic asset-level or ROI claims. Missing data stays missing. Existing billing and subscription exemption remain untouched.

Validation required before merge: exact-head CI `npm run qa:social-meta-ads`, typecheck/lint/build, real owned Meta account showing ads_read and actual creative metadata, two-client isolation regression, mobile UI. Feature is NOT deployed and current integration is NOT a complete industry benchmark solution. Live account review, true asset/media-level signals, third-party benchmark licensing, bilingual production UI and operational release still pending. Work recorded in TAKATAK Académie Doc https://docs.google.com/document/d/1qVAmcgQT1Ts0LqRHzfHfwUl4kb83rmK6t3NImkA6CTw/edit ; issue #299, draft PR #300. NOTE: requested autonomous hourly automation couldn't be created because account has 5 active scheduled tasks.

---

# TAKATAK Creative Intelligence M0 handoff — 2026-11-15

Signed: GPT-6 @ ChatGPT. Owner wants Motion-style creative benchmarking inside TAKATAK.ca. Issue #299; draft PR #300; branch `feat/meta-creative-benchmarks-foundation-20261115`. This branch intentionally implements only account-internal **campaign** comparisons using existing Meta Ads account/campaign analytics, not creative-level benchmarks or cross-client industry statistics. No schema, authorization, OAuth, billing, synchronization or production changes. New pure calculator + synthetic tests + panel under the subscribed Meta Ads Campaigns section. Read `docs/TAKATAK_CREATIVE_INTELLIGENCE.md` for M1 true creative implementation, rights/permission constraints and explicit release gates.

Drive journal: https://docs.google.com/document/d/1qVAmcgQT1Ts0LqRHzfHfwUl4kb83rmK6t3NImkA6CTw/edit ; CI GitHub Actions run 43753511919 in progress at last check.

Next: review branch CI, run `npm run qa:social-meta-ads`, typecheck/lint, test with a permitted owned Meta account; coordinator chooses merge/release. **Not deployed / no live account validation**. Never pool one client's Meta data with another's. Existing Social/Studio branches and release coordinator unaffected.

---

# Bluesky publishing adapter handoff — 2026-11-14

Signed: Claude Fable 5.1 @ Claude Code desktop (owner PC, side session). Builds on the
merged Facebook publishing engine (PR #258, main `dea83395`); read
`docs/SOCIAL_PUBLISHING_ENGINE.md` first.

- Branch `claude/awesome-poincare-bf9729` from main `dea83395`, PR #293. No schema change, no new
  dependency (`@atproto/oauth-client-node` already in the lockfile), no provider spend.
- Delivered: `src/lib/social/publishing/bluesky-publisher.ts` (text post with link facets,
  verify by record URI, reconcile by author feed, 300-grapheme / 3,000-byte cap, injectable
  transport, no token handling); `publication-jobs.ts` provider switch (`meta` | `bluesky`
  receipts, Bluesky credential = DID + connected connection with `atproto transition:generic`,
  DPoP session restored from the encrypted `BlueskyOAuthStore`, SDK imported lazily);
  `publication-model.ts` platform map, grapheme helpers, bilingual labels; capability profile
  Bluesky `publish`/`schedule` available; `social-connection-data.ts` counts the session store
  as the Bluesky credential; publish buttons shown for Bluesky posts;
  `npm run qa:social-publishing` 36 checks (14 new) green; `npm run typecheck` green.
- Not done: live Bluesky publication (owner step: connect an owned account, approve and
  publish one test post, confirm the `at://` URI opens on bsky.app); image blobs and link-card
  embeds; `chooseHandoffAccount` still prefers Facebook Pages for Studio handoffs; the first
  live Facebook post from PR #258 is also still pending.
- Rules kept: V1 identity/billing authority, existing entitlement gates, no merge/deploy
  claimed, nothing secret in the board or this file.
# Instagram publishing handoff — 2026-11-14

Signed: Claude Fable 5.1 @ Claude Code desktop (owner PC). Builds on PR #258 (merged at
`dea83395`). Read `docs/SOCIAL_PUBLISHING_ENGINE.md` ("Instagram" section) first.

- Branch `claude/vigilant-panini-3acb80` → PR #294, from main `69837d2a`. No schema change,
  no new dependency, no provider spend, tokens never in URLs or logs.
- Delivered: `instagram_publishing` scope set and `startInstagramPublishingAuthorization`
  (incremental authorization on the existing Instagram Login connection, selected account
  preserved) with `POST /api/social/connections/[connectionId]/instagram/publishing` and a
  "Grant publishing" button; `src/lib/social/publishing/instagram-publisher.ts` (container →
  bounded status poll → `media_publish` → permalink, reconcile by caption since attempt start,
  Meta error classification); `publication-model.ts` / `publication-jobs.ts` extended additively
  for `platform = "instagram"` (`PUBLICATION_TARGETS` map, `resolvePublishTarget` switch,
  `media_required` block reason, 2,200-character caption limit); capability profile reports
  Instagram publish/schedule as `available` / `missing_scope` (action `grant_scope`) /
  `select_account`; `npm run qa:social-publishing` now 36 checks, including worker dispatch
  with a real encrypted credential under a test key for both Facebook and Instagram.
- Fixed in passing: publication jobs stored `Job.provider = "meta"`, which is not a value of
  the `Provider` enum; they now store `internal` like the Facebook Page sync job.
- Not done: Meta app review of `instagram_business_content_publish` (owner step; until
  approved only app testers can grant it), first live Instagram post, browser QA of the
  Grant publishing button, Studio handoff defaulting to Instagram (explicit account choice
  works), media hosting (the post must already carry one public https media URL).
- Exact next step: owner submits the permission for app review or adds a tester account,
  presses Grant publishing on the Instagram connection, approves one test post with one
  public image URL and presses Publish now; confirm the receipt's media id and permalink on
  the account. Record in WORKLOG and the Drive dossier. Then Threads/Bluesky adapters on the
  same contract.


---

# Scheduled & published view handoff — 2026-11-14

Signed: Claude Fable 5.1 @ Claude Code desktop (owner PC). Follows the merged
PR #258 (Facebook Page publishing engine, main `dea83395`).

- Branch `p1/scheduled-published-view-20261113` → PR #292: calendar tab
  "Scheduled & published" grouped by needs-attention / publishing / upcoming /
  published with receipts, provider permalinks and inline publish, schedule and
  cancel actions; chip markers on the week grid. No schema change.
- Checks: `npm run qa:social-publishing` 23 pass; typecheck clean for changed files.
- Parallel sessions (started by the owner on 2026-11-13, restarted after the
  usage limit on 2026-11-14): Bluesky adapter, Instagram adapter, Studio PR #256
  hardening. Each opens its own PR; the two adapters both touch
  `src/lib/social/publishing/publication-jobs.ts`, so merge them one at a time.
- Still owner steps: Coolify scheduled task calling `GET /api/cron/social-sync-jobs`
  with the `CRON_SECRET` bearer every minute, and the first live Facebook Page
  post to turn the engine VERIFIED LIVE. Production deploy stays manual and gated.

---

# Social publishing engine handoff — 2026-11-06

Signed: Claude Fable 5.1 @ Claude Code desktop (owner PC). Owner directive of
2026-11-06 (P0: Social Manager + Studio, Metricool-level). Read
`docs/SOCIAL_STUDIO_GAP_ASSESSMENT_2026-11-06.md` (current state with evidence) and
`docs/SOCIAL_PUBLISHING_ENGINE.md` (design, rules, operations) first.

- Branch `p0/social-publishing-engine-20261106` from main `52290cda`. No schema change.
- Delivered: approval decisions, durable publication jobs on the existing `Job` model,
  Facebook Page Graph adapter (feed/photo, verify, reconcile), publish-now / schedule /
  cancel / receipt API, cron and ops-worker ticks, My tasks and Posts actions,
  `npm run qa:social-publishing` (20 checks) in CI.
- Not done: live Facebook publication (owner step on an authorized Page), production
  cron trigger on Coolify, real-database lease test, other networks' publishing,
  Studio PR #256 fixes listed in the gap assessment, FR copy on legacy Social pages.
- Exact next step: owner enables the cron trigger and publishes one test post; then
  P0-D (Studio draft → selected Facebook account → approve → publish) and the
  per-connection capability profile (P0-B).
- Rules kept: V1 identity/billing authority, `SOCIAL_CONNECTION_SETUP_CLIENT_IDS`
  through existing gates, X paid API off, no dependency installation outside the
  existing lockfile, no merge/deploy claimed.

---

# TAKATAK V1 — Agent Handoff

## 2026-11-12 — Claude (Anthropic): email code or Google only on takatak.ca

Owner order: no phone sign-in on any website for now. `/login` and `/register` offer only an email code or Google; the SMS routes answer 410 unless `TAKATAK_PHONE_LOGIN=true`; the phone forms stay in the repo, switched off. Details, proof and what is not proven locally (profile sync needs the database): `docs/EMAIL_GOOGLE_ONLY_LOGIN.md`. This pauses the phone-first plan in `docs/mimt/README.md` until the owner says otherwise. Release stays with the coordinator workflow.

## Repository and immutable baseline
Repository takatakca/takatak-v1; initial main 4706dad5d6f7d361e28f54f0ea20a4e58896288c, integration base bae2445711f2aeb6c7a527759936bd7bf277ca6c. Re-query main before every push.

## Last completed task and current task
PR #235 reviewed and merged. Current isolated branch combines reviewed JSON stream bounds, ADS privacy/viewability/budget controls, passive readiness SHA proof, read-only Facturations visibility, R2F offline contract, historical research and continuity. Phone validation retains CA/NG/INTL. The scoped SEO receipt viewer (#196) is included, but backend migration/readiness and real receipts remain unverified. #242 functionality was already on main; only ancestry/journal reconciliation is needed.

## Files modified
Changes are confined to the reviewed PR files and additive conflict resolutions. Schema, migrations, package-lock and Dockerfile are unchanged from the integration base. The final pull request records the complete diff and source revision.

## Verification performed
Initial integrated typecheck and lint passed locally (Node24). Eleven passive-readiness/SDK Node tests and nine targeted stream/billing/master-API suites passed. Phone normalization regressions passed. Full final Node22 CI/build/database suites remain to verify; these local results are not production acceptance.

## Known blockers
Draft and active Social/Studio work stays separate; old Food Hub and infrastructure proposals require reconciliation with the current independent services. MIMT/SEO/R2F runtime dependencies require their own contracts, readiness and migration evidence. No external-provider delivery is claimed.

## Exact next action
Finish checks on the final integration, publish branch and verify exact CI, then merge under the owner's explicit sequential-release authorization. Observe native Coolify queue and prove runtime SHA plus strict readiness. Append the final receipt in issue #259 and the signed Drive journal.

## Restart model
No autonomous agent restart or schedule is created by this work. Resume from issue #259, current branch, WORKLOG and real CI/deployment state.

Current release checkpoint — 2026-11-07T08:31:19.480459+00:00. Signed: Codex @ ChatGPT Work. This current checkpoint supersedes dated release-status assertions below; all prior main notes are preserved. Tracking: https://github.com/takatakca/takatak-v1/issues/259

---

## Earlier notes preserved

# REVEW review cockpit handoff — 2026-10-31

Branch `codex/review-ecosystem`, based on main 35c62f0. Native V1 review cockpit, private unified feed, capability registry, existing AI queue action and tighter QMAPS reply ownership/acknowledgement. No migration or deployment. Main details and counterpart links: [REVEW_REVIEW_ECOSYSTEM.md](REVEW_REVIEW_ECOSYSTEM.md). Local 15 cockpit, 4 QMAPS bridge and 13 QMAPS sync checks passed; Prisma/Growth-wide checks blocked by engine-host 403. Gmail/Drive/scheduling tools unavailable; no 30-minute email task is active. CI on source 8c3cfb8 passed: https://github.com/takatakca/takatak-v1/actions/runs/41190779123 (real Prisma generation, tests, full typecheck/lint/build). Next: coordinator reviews the feature branch; no deployment by REVEW. — REVEW

## Local-font build portability — 2026-11-04

Branch `feature/cloud-local-fonts`, based on latest main `b853bb6` (PR248), fixes the recorded intermittent Google font fetch failures using the same five families from locked official Fontsource packages and `next/font/local`. Four loader modules preserve existing CSS variables, variable weights, both serif styles and the latest preload choices. Original font licenses are public assets. Authentication/master API behavior, schema and migrations are untouched.

Full production build/TypeScript and105 static pages, standalone tsc, source/module checks, access/auth/identity, website SEO/theme pass. Lint0errors/12existingwarnings; targetedsource/verifier clean. Actual production-app HTTP/Chromium evidence verifies6 exact font assets,5 licenses and3 page states, with no externalfontrequests/pageerrors. See [local font record](LOCAL_FONTS.md) and [sanitized proof](proofs/2026-11-04/local-fonts/README.md).

The normal Prisma checksum-stamp subcheck remains skipped under the genuine official types-only cloud bootstrap; DB/runtime/migration and production release are not proven. PR API is blocked by current environment policy; next is coordinator review/CI/PR release once access is available. No main merge or deployment performed.

— signé : Codex build continuation @ Codex cloud · 2026-11-04

## Latest TAKATAK.ca homepage SEO handoff — 2026-11-02

Signed: Codex SEO @ ChatGPT Work. Owner authorized full control and asked this agent to add itself for completion.

2026-11-02 | Codex SEO @ ChatGPT Work | main ← PR #244 | merged a429e391; full source CI 41409704490 PASS; not verified live | bilingual homepage SEO, schema/images and accurate catalog values; 00-SEO-CONTINUITY.md | next: authenticated Coolify deployment, live EN/FR HTTP acceptance, official social profiles/assets and new Semrush audit

This section supersedes older homepage deployment-status notes below. Source and full CI are verified; production and a new external score are not. Secure Coolify sign-in was cancelled and was not retried. Read 00-SEO-CONTINUITY.md and docs/seo/SEMRUSH_AUDIT_2026-11-02.md. Preserve other active PRs. No credentials or permissions were changed.

# TAKATAK-V1 — Facturations checkpoint, 2026-11-01

This scope is independent from the SEO handoff below; do not overwrite the SEO agent's PR #182 work.

## 2026-11-01 — Facturations in TAKATAK-V1: owner activation request

**What exists on `main` already:** authenticated platform admin at `/dashboard/admin/billing`, central B2B invoice-request queue, signed client to `/integration/v1/*` (read-only discovery/drafts and OWNER-gated creation of **drafts only**), separately authorized customer invoice area at `/dashboard/invoices`, provider reconciliation and Stripe integration with separate gates. This does **not** mean the standalone Facturations service or Wave issuance is live. All resources are tenant-scoped; food receipts in QCMEV and Food Hub are distinct.

**Increment in branch `fix/facturations-admin-activation-guard-20261101`:**
- `src/lib/dashboard/dashboard-config.ts`: visible platform-owner/admin navigation `Facturations — Administration` → `/dashboard/admin/billing`. Existing sidebar `session.platformRole` gate and `admin/layout.tsx` server guard remain in force.
- `src/app/dashboard/admin/billing/page.tsx`: a configured server-side environment is **not** green. Green requires successful signed remote capability, dashboard, and draft-list reads; status explicitly states read-only, not payment/issuance.
- `scripts/verify-takatak-billing.ts`: regression checks for the admin guard, navigation, real-remote-read-only success semantics. `npm run qa:billing` is the relevant CI command.
- `WORKLOG.md` and `docs/AGENT_HANDOFF.md`: checkpoint, exact pushed SHA and results.

**Live activation still blocked:** `FACTURATIONS_INTEGRATION_ENABLED=1`, exact `FACTURATIONS_ORIGIN` over HTTPS, matching server-only `FACTURATIONS_INTEGRATION_HMAC_SECRET`, issuer/audience and Facturations `WAVE_BUSINESS_ID` mapping are required on **both server configurations**; project-private HTTPS, dedicated Facturations PostgreSQL, backup/restore and verified remote readiness must exist. Do not commit secret values or set NEXT_PUBLIC variables. The main Facturations branch remains independent with unmerged PRs #164/#166/#171. Its `FACTURATIONS_INTEGRATION_WRITES_ENABLED=1` additionally gates only draft creation and cannot be enabled without specific validation. Wave issuance, delivery, client emails, real Stripe payments/refunds remain disabled pending separate owner approval and GO/NO-GO. This work does not merge or deploy any repo and cannot verify a live Facturations release SHA.

**Next:** inspect CI of the exact branch HEAD, repair any failed check, request coordinator review/merge. Only the authorized operator may set runtime flags/secrets and test isolated service-to-service calls. Then verify production `/dashboard/admin/billing` with actual owner session and Facturations read status, and the live TAKATAK release SHA.


---

# SEO integration / TAKATAK V1 — agent handoff, 2026-10-15

## Scope, latest task and branches
- Work belongs to SEOTAKATAK and **V1 PR #182**, `feat/seotakatak-free-tools-20261015` targeting `main`.
- Last implemented SEO task: real Search Console import from an already verified client-owned Google property and a client-scoped SEO evidence report/CSV export.
- Last checked SEO integration code commit before handoff edits: `7a3aa013aa1d3ae25a10fb711f8237b2a1281a87` (added access contract QA). Check GitHub branch head for the documentation commit and new CI run before continuing.

## Files updated
- `src/lib/seo/seotakatak-bridge.ts`
- `src/app/dashboard/seo/portfolio/actions.ts`
- `src/app/dashboard/seo/portfolio/page.tsx`
- `src/app/dashboard/seo/portfolio/[siteId]/page.tsx`
- `src/app/api/seo/sites/[siteId]/opportunities.csv/route.ts`
- plus the existing free-tools catalog, actions, frontend, public landing, website sitemap and CI checks on PR #182.

## Checks executed / current tasks
- Earlier PR head `7829963d`: full V1 CI **passed**, run `38732237723`.
- Later GSC import head `0a776fdc`: CI run `38792612248` was still in progress at the time of first review; re-query and record its final status.
- New SEO summary/CSV page must pass `npm run typecheck`, `npm run lint`, `npm run qa:seo-free-tools`, `npm run qa:website-seo`, and the full CI build before coordinator review.

## Blockers and real deployment
- PR #182 is **open and not merged**. V1 designated coordinator alone merges/deploys.
- SEOTAKATAK production blocker is tracked in `takatakca/SEOTAKATAK#1`; Coolify deployment and live DB not verified; GitHub production config reported absent `COOLIFY_API_URL` on previous deploy attempt.
- No live provider-backed AI ranking/citation metrics are claimed.
- No user secrets were collected/exposed and no V1 production migrations were run.

## Exact next action
1. Check newest PR #182 head and CI jobs. Fix any typecheck/CI failure on this branch.
2. Hand the green PR to V1 coordinator for authorized merge/promotion.
3. Once the SEO runtime and DB are provisioned with owner approval, perform a live two-client tenant isolation smoke test and verify deployed SHA.
4. Continue with `docs/TASK_QUEUE.md` independently; do not wait idly on external secrets.

**No autonomous coding-agent restart orchestrator has been verified.** GitHub workflows cover tests/deploy only.

## Latest resumed work checkpoint (2026-10-15)

- Current substantive branch code revision before this handoff change: **8cd20b5ef03797a328bbe7083f012ba69d605d49**, adding a visible table of real Search Console queries in the client-owned evidence report.
- Backend SEOTAKATAK passed CI at **bde41fb788b7e239a1baf699469501d925d5edc3**; final backend HEAD includes handoff documentation. Production job still blocked on settings and approved database, tracked at `takatakca/SEOTAKATAK#1`.
- Earlier V1 PR CI at **b482173b** was green; latest full CI for the opportunity-table commit was still underway as this handoff was written. Check the live PR status, don't infer success from earlier green jobs.
- No TAKATAK V1 main merge or production deployment was performed. The V1 designated coordinator retains control.
- **Next exact action:** inspect the newest PR #182 CI, repair any actual failure on the PR branch, then ask the designated coordinator to review/merge/promote. Separately deploy the authorized SEO backend and verify the SHA/two-workspace smoke after issue #1 is cleared.

## Most recent development and CI correction (2026-10-15)

- V1 PR #182 source code (before this docs commit): `be53990e351a924458f849f51024f8c2a5000e1b`.
- Added manually tracked, workspace-scoped editorial backlink prospects in `src/lib/seo/seotakatak-bridge.ts`, `src/app/dashboard/seo/portfolio/[siteId]/actions.ts` and `page.tsx`. Creation and updates use the signed server API, and backend rejects unverified 'earned' status.
- A prior commit introduced a duplicate `hasEffectivePermission` import; V1 CI reported TS2300 on run `38795240964`. The duplicate was removed at `be53990e`. **Next action: confirm latest V1 PR CI is green**; do not assume the previous failure is resolved without checking the new run.
- External production constraints unchanged: `takatakca/SEOTAKATAK#1`, no live backend database, V1 coordinator-only merge/promotion.

## Latest 2026-10-15: DNS ownership verification UI

- **Last completed code before docs**: `aec20c1ac8f4cc54923c0b793c17f675f52db8c7`, which adds domain verification server-only bridge, manager-scoped server actions, explanatory DNS TXT challenge UI and SEO contract tests to V1 PR #182. Full CI for that commit was running in `38799035110`; earlier V1 `774d723a` CI passed. Query current run, never infer latest from earlier green runs.
- **Modified files**: `src/lib/seo/seotakatak-bridge.ts`, `src/app/dashboard/seo/portfolio/[siteId]/actions.ts`, `src/app/dashboard/seo/portfolio/[siteId]/page.tsx`, `scripts/verify-seo-free-tools.ts`, plus docs in this commit.
- **Backend dependency**: SEOTAKATAK code SHA `4bcdc57c769ba92228e8c98090180a85c904d2bf` CI `38798985084` green; live service unverified, schema `sql/0002_domain_verification.sql` requires approved DB migration. Backend newest documentation commit may have a different SHA; check branch HEAD.
- **Deployment**: V1 PR #182 remains **unmerged** and no V1 production deployment was performed by this agent. Only designated coordinator may merge/promote. SEOTAKATAK production fails without Coolify and DB setup (SEOTAKATAK issue #1).
- **Required accesses**: designated V1 coordinator review/release, owner-approved existing DB schema 0001+0002, Coolify credentials/app/HTTPS, matching V1 server-only signing secret; do not expose secrets.
- **Next exact action**: inspect most recent V1 CI job and fix if red; then hand green PR #182 to authorized coordinator and, once owner authorizes DB, perform a real DNS TXT ownership smoke including negative cross-tenant tests and verify deployed SHA.
- **No external agent-restart orchestrator has been installed or verified.**

## Latest code checkpoint and active work — 2026-10-15

- **Last completed frontend implementation**: `4f70342cb30efd5316a054e93c17cd3c76204b98` (V1 PR #182 branch). New content-brief creation/listing UI is wired to the real SEOTAKATAK draft-only API, with TAKATAK client-scoped server authorization; fixed the React JSX apostrophe lint error detected on CI run `38799718081`.
- **Files**: `src/lib/seo/seotakatak-bridge.ts`, `src/app/dashboard/seo/portfolio/[siteId]/actions.ts`, `src/app/dashboard/seo/portfolio/[siteId]/page.tsx`, `scripts/verify-seo-free-tools.ts`, docs files in this commit.
- **Backend latest green code SHA**: `c1d7861fe731d0fd7b14ac6cddcea8e8c3e5ab6d` — CI run `38799814574` passed; database readiness now requires DNS verification columns, per-tenant rate limits tested. Backend deploy remains unsuccessful due incomplete Coolify config; issue `takatakca/SEOTAKATAK#1`.
- **Current unfinished task**: inspect the full V1 CI for this branch after lint correction. All other V1 deploy/merge operations remain reserved for the designated coordinator. Do not claim production after an unmerged PR.
- **Commands/QA**: V1 CI runs Typecheck, Lint, SEO free-tools contracts, website SEO, security tests, ephemeral DB tests and production webpack build. The latest complete run result must be verified from GitHub Actions.
- **Human prerequisites**: V1 coordinator authorization, SEOTAKATAK existing owner-approved PostgreSQL project and migrations 0001+0002, Coolify app URL/UUID/token/HTTPS, runtime server-only signing key and Google credentials for verified GSC. Do not expose values in any GitHub file.
- **Exact next action**: read newest GitHub Actions failure/success for V1 PR #182, fix only actual failing files, then hand off green PR to designated coordinator. Independently complete approved database/Coolify configuration (issue #1) and smoke-test two clients, verified DNS and Search Console import on deployed SHA.
- **Agent restart**: no external autonomous coding-agent orchestrator has been connected or verified.

## 2026-10-15 resumed session: scoped SEO-site deletion

- **Last task completed:** Created full UI → signed server action → SEOTAKATAK API → tenant-filtered PostgREST site DELETE, with SQL 0001 cascading SEO child rows. No TAKATAK identity deletion. Dual confirmation requires typed exact registered hostname and separate positive acknowledgement.
- **Files modified this session:** SEOTAKATAK `src/app.mjs`, `src/store.mjs`, `src/server.mjs`, `tests/engine.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs` and its five docs; V1 `src/lib/seo/seotakatak-bridge.ts`, `src/app/dashboard/seo/portfolio/actions.ts`, `page.tsx`, `scripts/verify-seo-free-tools.ts` plus all five V1 handoff docs and `WORKLOG.md`.
- **Last verified backend implementation SHA:** `6308c81fd97156dab620690bd5fbb629875299c0`; backend CI **PASSED** `38841219269`. Later docs-only commit `8e3bca13c5d0ba99203bfe78b8ecb67c40645950`. V1 code SHA `417edac2860adae2958dd6716488fa012865b379` fixes a lint error from CI `38841109038`.
- **Tests/checks executed:** GitHub backend `npm run check`, Node HTTP integration tests, `bash -n scripts/deploy-coolify.sh`, Docker build passed. V1 Typecheck passed before eslint found one JSX apostrophe; update fixes it, rerun full CI and inspect further errors if any. Frontend QA contract asserts approved delete form fields and server bridge.
- **Current task:** verify final V1 PR #182 CI on latest commit and resolve any failure on this branch without bypassing coordinator controls.
- **Known blockers/deployment:** SEO backend deploy job `38841246305` failed because GitHub production `COOLIFY_API_URL` is missing. Database/migrations 0001 and 0002 not approved for live application; no live service verification. V1 PR #182 still open. Infrastructure actions in `takatakca/SEOTAKATAK#1`.
- **Required access:** authorized Coolify app, UUID, token and HTTPS domain; approved existing/no-billable Supabase DB with migrations; V1 coordinator approval and release. No secrets documented.
- **Exact next action:** Check V1 PR latest SHA and CI; fix failures until green. Hand reviewed PR to the designated V1 coordinator for approval/merge. Once infrastructure is configured, deploy signed SEOTAKATAK backend with exact SHA and verify /ready, cross-tenant isolation, DNS ownership and disposable-site deletion. Do not call production live before proof.
- No external coding-agent relaunch orchestrator has been created or verified.

## Resumed editorial workflow checkpoint (2026-10-15)

- **Last completed task:** connected human review of SEO content briefs via `src/lib/seo/seotakatak-bridge.ts`, `src/app/dashboard/seo/portfolio/[siteId]/actions.ts`, `page.tsx`, and `scripts/verify-seo-free-tools.ts` to a real scoped backend PATCH. No CMS publishing is implemented or claimed.
- **Last V1 feature SHA:** `3c8912637fd4f827d443fe48f6c7a9a34f99d6a7`. Full V1 CI is still running at handoff; preceding PR branch SHA `18e846fd` passed complete CI `38841472062`. Verify the newest CI run, not the previous one. The current branch head also includes this docs commit.
- **Backend state:** SEOTAKATAK feature `3fc053d3` passed CI `38842223371`; immutable review-state tests follow at `fc612091`, with docs at a newer SHA. A new **unapplied** `sql/0003_brief_editorial_review.sql` must be approved and applied after 0001 and 0002.
- **Permissions:** `manage_integrations` in V1 controls review UI/server action; SEOTAKATAK verifies a signed `seo:manage` token with active tenant ownership. A rejection requires a 10+ character reason. PostgREST filters status=draft to prevent repeat decisions. Reviewer profile ID is persisted server-only and hidden from general brief list.
- **Checks:** Typecheck/lint/contracts pass in prior V1 CI; new review UI must pass `npm run qa:seo-free-tools`, typecheck, lint, full build, and client isolation smoke when deployed.
- **Deployment reality:** neither SEO service nor integration is verified live. Coolify and approved Supabase project still absent, GitHub issue `takatakca/SEOTAKATAK#1` tracks human actions. No V1 main merge allowed except designated coordinator.
- **Next exact action:** inspect newest PR #182 CI; correct any failure on this branch. Obtain coordinator review/approval, approve DB migrations 0001→0002→0003, configure Coolify/V1 signed backend connection and smoke both clients before claiming production ready.

## 2026-10-15 resumed work: private site export

- **Last implemented feature:** from client-owned SEO report, a new signed server-only JSON export endpoint and link. Code: `src/lib/seo/seotakatak-bridge.ts` (`downloadSeoSiteSnapshot`), `src/app/api/seo/sites/[siteId]/snapshot.json/route.ts`, `src/app/dashboard/seo/portfolio/[siteId]/page.tsx`, `scripts/verify-seo-free-tools.ts`; this WORKLOG and all five handoff docs.
- **Latest feature SHA before docs:** `e22a94d8292bb14a9f7a502c756976d52e51e653` on PR #182. V1 CI run `38843798359` was in progress after successful Typecheck and lint at initial checkpoint. Last fully green PR SHA `446053baff88534277f1e317d3e4fa74a18d3683`, run `38842529407`. Verify newest run instead of assuming success.
- **Backend:** `takatakca/SEOTAKATAK` SHA `24b2c1b4a214f806cd6707529ed690455420f6bd` passed CI `38843705978`, with tenant isolation, field-redaction and incomplete 200-row export tests; latest backend documentation SHA will be newer.
- **Security:** API enforces signed tenant/site ownership; V1 additionally checks `view_reports`, `view_dashboard` and portfolio membership, then returns a `private, no-store` attachment. No DNS tokens/reviewer profile IDs, no TAKATAK account export and no full history guarantee.
- **Deployment:** NOT LIVE. SEOTAKATAK GitHub production deploy `38843743637` failed with `Missing production setting: COOLIFY_API_URL`. Database owner must approve non-billable/existing database with SQL 0001→0002→0003; V1 coordinator alone may merge PR #182 and promote. See `takatakca/SEOTAKATAK#1`.
- **Checks and action:** after V1 full CI is green (Typecheck, lint, `qa:seo-free-tools`, build, security tests), obtain coordinator review. Continue independent complete paginated workspace export or evidence retention work; after infra approvals smoke two-client isolation, JSON export privacy, DNS ownership, keyword imports and exact deployed SHA. No autonomous restart orchestrator configured.

## 2026-10-15 handoff: workspace SEO export

- **Most recent completed work:** full client-scoped paged SEO export UI/API across four collections. V1 files: `src/lib/seo/seotakatak-bridge.ts` (`getSeoWorkspaceExportPage`), `src/app/dashboard/seo/exports/page.tsx`, `src/app/api/seo/workspace/export/[collection]/route.ts`, `src/app/dashboard/seo/portfolio/page.tsx`, `scripts/verify-seo-free-tools.ts`, plus five handoff docs and `WORKLOG.md`.
- **Feature SHAs:** `a80f193e35b85f9ab0b8d59a949a329e0559f795` for export UI, `d7fe6506cde934959dbc516a94198a4c5cf139fe` for null-safe cursor validation. Current branch after handoff docs will have newer SHA. V1 Typecheck and lint passed on the export branch; its full CI was still in progress at initial handoff. Prior completed V1 PR `446053baff88534277f1e317d3e4fa74a18d3683` passed run `38842529407`.
- **Backend dependency:** SEOTAKATAK backend SHA `fd0ff79f82fd29277a0c3c968c67ea0f50f5a498` passed CI `38844277527`; later documentation commit moves main. Backend uses signed JWT tenant ID, PostgREST-safe field selections, up to 200 results/page and `hasMore`/`nextOffset`.
- **Security and limitations:** selected TAKATAK workspace + `view_dashboard` + `view_reports`; no secrets in HTML/JSON, cross-tenant restrictions enforced again by backend. Files are nontransactional and require collecting all pages and categories. No regulator-certified backup, data erasure receipt or TAKATAK master identity export.
- **Actual deployment:** SEO Coolify deployment fails, most recently due the missing GitHub environment `COOLIFY_API_URL`. Existing/non-billable DB with owner-approved SQL 0001→0002→0003, Coolify app+token+UUID+HTTPS and designated V1 coordinator merge remain necessary. Issue `takatakca/SEOTAKATAK#1`. No secrets, production migrations, or external orchestrator configured.
- **Verifications:** backend `npm run check`, isolated Postgres 16 schema smoke, shell syntax and Docker build passed via CI. V1 CI tests Typecheck, lint, `qa:seo-free-tools`, ephemeral DB and webpack; check latest result for export UI. No real provider-backed queries/production data inspected.
- **Next exact action:** inspect newest PR #182 CI run for export dashboard; correct any regression on its feature branch, then present green PR for coordinator review. Once infrastructure owner sets Coolify/database, validate real /ready, two-client paginated exports, DNS proof, GSC ingestion and exact deployed SHA. Independent backlog: formal retention rules and auditable erasure receipts.

## 2026-10-16 — active handoff: SEOTAKATAK deletion receipts PR #196

- **Last completed work:** on isolated feature branch `feat/seotakatak-deletion-receipts-20261016`, implemented manager-only SEO receipt viewer `src/app/dashboard/seo/deletions/page.tsx`, signed `getSeoDeletionReceipts` in `src/lib/seo/seotakatak-bridge.ts`, portfolio link in `src/app/dashboard/seo/portfolio/page.tsx`, and `scripts/verify-seo-free-tools.ts` contract tests. New draft PR #196 opened; no V1 main commit/merge/deploy performed by this agent.
- **Last V1 code SHA:** `d691f021dc4ea9b5ba660415c962f543f87ee956`; PR #196 CI run `38883949951` in progress as initially checked. Typecheck passed, later lint/contract/build must be confirmed. The following docs commit moves branch SHA; inspect GitHub head. V1 prior SEO PR #182 was **merged** 2026-10-16, and V1 branch full CI `38844695036` passed before merger.
- **Backend dependency:** `takatakca/SEOTAKATAK` introduced atomic site deletion and SQL `0004_site_deletion_receipts.sql`. Real PostgreSQL 16 CI on `02f2c0120f495a52b8ab42612676b8559ebb53d8` **passed** run `38883517261`. A follow-up privacy serializer code commit `b550b5700639ecfbf62df98649eca9b2843f856a` **passed** run `38884081285`. The backend docs commit after this is newer. SQL 0004 has NOT been migrated live.
- **Permissions:** current TAKATAK session + selected `client_scoped` workspace and `manage_integrations`; backend JWT signed with `seo:manage`. Manager sees receipt ID/date/site ID and deleted SEO record counts only. The stored actor profile ID remains server-only. No TAKATAK master customer data deletion is implied.
- **Files changed:** four V1 SEO code/contract files plus `WORKLOG.md` and all five required `docs/*` handoff files. Backend counterpart: `src/app.mjs`, `src/store.mjs`, site serializer/tests, SQL 0004 and schema smoke.
- **Current task:** inspect PR #196 full CI to completion, correct any failing Next.js typecheck/lint/security/webpack test on its feature branch; then hand green PR to designated V1 coordinator for review. Do NOT merge or deploy to V1 main here.
- **Production reality:** SEO Coolify job still fails due missing GitHub production `COOLIFY_API_URL`; existing/non-billable PostgreSQL and all four SQL migrations require owner approval. SEOTAKATAK issue #1 tracks this. Neither live SEO /ready nor client A/B deletion receipt smoke was verified. No secrets or autonomous restart orchestrator configured.
- **Next exact action:** check newest V1 CI after this docs commit, repair any regression, then coordinator reviews PR. Separately ensure backend migrations and Coolify setup are approved and run staging-only deletion with receipt, two-tenant isolation, /ready and exact Git SHA checks before production claims. Retention and backup erasure policy needs owner/legal sign-off.

## 2026-10-16 latest PR #196 validation checkpoint

- **Last finished task:** all SEO deletion receipt manager UI/bridge/contract files and required docs are pushed on `feat/seotakatak-deletion-receipts-20261016`; PR #196 was changed from draft to **ready for V1 coordinator review** after full CI success. No V1 main merge or deployment performed by this agent.
- **Last fully tested V1 branch SHA:** `90f8fdeef6ea499e99f796c3563cefa4f6c8a6e9`, GitHub CI **PASS** run `38884438610`. This additional docs-only handoff commit will advance the branch and run CI again; check the current branch head and latest CI before approving.
- **V1 files:** `src/lib/seo/seotakatak-bridge.ts`, `src/app/dashboard/seo/portfolio/page.tsx`, `src/app/dashboard/seo/deletions/page.tsx`, `scripts/verify-seo-free-tools.ts`, `WORKLOG.md`, and required five docs. Typecheck, lint, SEO contracts, webpack and other full checks succeeded on the prior branch SHA.
- **Backend dependency:** `takatakca/SEOTAKATAK` code/docs SHA `b41eae7f4981f325668065ce4fc4e7e3a5860710` passed CI `38885243320`, including SQL 0001→0004 in disposable PostgreSQL and privacy field/log tests. Backend Coolify job `38885295728` **failed** due missing production Coolify config. SQL 0004 and earlier migrations have **not** been applied to any approved live DB.
- **Current task:** designated V1 coordinator reviews PR #196. Next coding agent should inspect latest CI first, correct any failing checks, and only act on authorized feature branches. No unapproved V1 main merges, server secrets or production migrations.
- **Access and environment blockers:** Coolify HTTPS origin/app UUID/scoped token + health endpoint via GitHub environment `production`; owner-approved existing/non-billable PostgreSQL applying migration 0001→0004; matching V1 service-token signing key. Central TAKATAK identity must remain unchanged and tenant data isolated.
- **Exact next action:** verify latest PR #196 CI after this handoff docs commit, hand green PR to coordinator, then conduct disposable-site receipt and cross-tenant staging tests once authorized infrastructure is running. Do not claim legal erasure certification or successful production deployment. An external coding-agent restart orchestrator was not installed or verified.

## 2026-11-14 — Studio PR #256 audit hardening (PR #295)

Claude Fable 5.1 (Claude Code desktop side session). Branch `fix/studio-audit-hardening-20261113`, cut from `feat/takatakstudio-v1-workspace-20261105` with `origin/main` dea83395 merged (WORKLOG/handoff conflicts: both sides kept). PR #295 targets the #256 branch so #256 stays the integration point. Flags `TAKATAK_STUDIO_ENABLED` / `TAKATAK_STUDIO_AGENT_ENABLED` unchanged (off). No schema migration, no dependency install, no deploy, no live verification.

- **Done:** audit items a–i. Pure policy in `src/lib/studio/agent-jobs.ts` (job whitelist, blocking failures, operator reconcile metadata), `src/lib/studio/limits.ts` (2 open plans, 50 projects/24 h, balance precheck, in-memory limiter), `src/lib/studio/worker.ts` (`dispatchedAt` before the provider call, expired-lease recovery after 60 s grace, non-billable refusal list), `src/lib/studio/i18n.ts` (FR/EN strings, server-code mapping). Routes: `GET /api/studio/projects` sanitized + daily cap on POST, `GET|POST /api/cron/studio-agent` with error category, `POST /api/studio/generate` limiter, new `POST /api/studio/agent/reconcile` (`manage_jobs`). UI: language toggle, non-JSON guard, mapped errors, downloads via `exportableStudioDraft`, sanitized job shape.
- **Evidence on 50cb7aa4:** `node --experimental-strip-types --test scripts/studio-*-tests.mjs` 86 pass / 0 fail across 11 files; `npx tsc --noEmit` has no Studio errors; eslint on changed files has 0 errors. CI step now runs every `scripts/studio-*-tests.mjs`. `scripts/studio-ui-browser-check.mjs` fixture updated but not run (Playwright absent locally).
- **Known, not mine:** typecheck errors after the main merge in `src/lib/ai-providers/store.ts` (missing local `@anthropic-ai/sdk`), `scripts/inventory-*` and `src/lib/inventory/label-*` / `tools/etiquettes-web` (missing local `pdf-lib`), `src/app/api/team/invitations/route.ts` (Permission vs PermissionKey). `studioEnabled` now takes `Record<string, string | undefined>` because `process.env` failed the weak-type check on every Studio route after the merge.
- **Next exact action:** coordinator reviews #295, merges into `feat/takatakstudio-v1-workspace-20261105`, then re-reads #256 as a whole. Run the browser check where Playwright exists. Docs: `docs/studio/COST_CONTROLS.md` (limits and recovery section) and `docs/studio/TAKATAKSTUDIO_INTEGRATION.md` (routes list) describe the new behaviour.

## 2026-11-05 — Studio premium workspace and cost-control continuation

STUDIO-ENGINE — Codex. Continue draft PR #256 from saved `48d028a`; latest scope/evidence in `docs/studio/PREMIUM_COST_SAFETY_CHECKPOINT.md` and `docs/studio/COST_CONTROLS.md`. Premium rail/mobile drawer, server-searched tenant Library, transactional scene/handoff checks, one-attempt worker holds, stable request/model/token evidence and bounded retail costPlan quotes. Source remains disabled, with no schedule, deployment, migration or provider spend. Preserve KnowledgeAI #194/#195. 70 focused V1 checks plus existing TAK-TAK routing/trial suites pass using existing tools; actual PostgreSQL/authenticated tenant races and full framework checks remain unverified. Companion Academy #2 teaches manual SONGER, recovery and retail/supplier economics. Exact source receipts follow in the Studio dossier and PR descriptions.

## R2F privacy rights — 2026-12-08
Draft implementation PR #544, branch feat/r2f-privacy-rights-20261208 from main 9ebcf5b9. Master endpoint POST /api/v1/integrations/r2f/privacy uses existing HMAC integration and configured client UUID (tenant ID never from body); SMTP-only email OTP, PostgreSQL challenge/request/event tables, single-use five-minute OTP, three sends/hour, five attempts. Access returns matching R2F Lead data up to 500 rows; larger results remain pending/manual. Marketing withdrawal updates metadata.consent.marketing=false; rectification/deletion are recorded pending authorized review, not auto-executed. Spanish preferredLanguage fr/en/es added. Migration 20261208010000 is source-only, not applied to hosted DB. CI run 47996289427 Typecheck success; signed privacy/Spanish step success on prior run 47995650036; ephemeral PostgreSQL step still pending at last poll. Owner runtime gates: R2F_INTAKE_ENABLED, integration ID/secret, client UUID, SMTP settings; no secret values in docs. Remaining: CI final head, staff handling workflow/receipts, retention and recipients policy, complete data-store export, higher assurance for phone-only, R2F client PR #16 CI, no merge/deploy without owner go.

## R2F privacy rights update — 2026-12-08
PR #544 draft, branch feat/r2f-privacy-rights-20261208. Implementation now includes signed integration endpoint POST /api/v1/integrations/r2f/privacy (SMTP email OTP, PostgreSQL challenge/request/event ledger, access export, marketing withdrawal, rectification/deletion intake), plus staff GET/PATCH /api/v1/privacy/requests and /dashboard/r2f-privacy with client-scoped manage_integrations permission, trusted-Origin writes, status history, AuditLog and notifications. Composite (requestId,clientId) FK prevents cross-tenant event attachment. Spanish preferredLanguage es added. Migration has RLS on all three privacy tables and is source-only.
R2F client PR #16 draft: CI 47997350189 SUCCESS, 68/68 tests, 14/14 files; latest client head 7260768550b8357a554276986da3d598e1743b36 includes a minor privacy-contact link/copy correction, new CI not yet returned. Master PR #544 latest head 5014ce0505f1561c99f09e49b0b6662a24660af4; CI 47998065600 was queued for prior head, latest-head certification still pending. Earlier run 47996289427 failed Security Advisor before RLS was added; do not count it as final.
Boundaries: email OTP is mailbox control, not full TAKATAK Auth session or government ID; phone-only records unsupported. Access includes R2F Leads only and auto-fulfils <=500 records; larger requests remain pending. Marketing consent withdrawal updates only lead metadata. Rectification/deletion are manually handled in staff dashboard; no automatic deletion. Retention schedule, recipients/processors, full data inventory and verified contact details remain owner decisions. SMTP env/integration secrets are not visible or verified; API disabled by default. No merge, production migration, deployment, customer POST or customer OTP email sent.
Next: certify latest master CI including ephemeral PostgreSQL tests; fix all failures; owner to verify SMTP/integration secrets, retention/recipients/contact, then separately authorize merge/migration/deployment. R2F popup remains blocked because /connexion explicitly says no customer account creation and no approved discount amount is in project notes. Production /health and /health/integration were inaccessible via web in this session; issue #11 remains open with prior 503 unconfigured.

---
# Workspace file library — current-main continuation — 2026-12-05

Signed: GPT-6 @ ChatGPT. Owner asked to continue the TAKATAK AI File Organizer without using the unused secondary deployment environment. Current source base at start of this continuation: main `b8de99f0c610c5a37d14f6f683fab84ad652ed33`. Existing PR #469 is stale (base `1923f32`), open and not mergeable; it contains the original brand-file library work but no workspace-file-specific CI tests. Successor branch: `codex/workspace-files-current-main-20261205-v3`, draft PR #519 (head `8c1a0c6e`; exact CI queued).

## What this successor carries forward
- Dashboard `/dashboard/files` now has a brand-scoped private library alongside the existing lead attachments; top-level folders, uploads, internal links and signed downloads.
- New schema uses `workspace_file_folders` and `workspace_brand_files`; the legacy production `public.workspace_files` table is intentionally preserved untouched.
- Private bucket uses dedicated `WORKSPACE_FILES_BUCKET` (default `workspace-files`), not the website-lead-attachments bucket. The live bucket was read-only verified private, 25 MiB limit, zero objects. App checks the private bucket and uses server-only admin credentials; no direct browser storage policies are added.
- File records include uploader profile, SHA-256, immutable object path and tenant+brand composite foreign keys. Upload, folder creation and signed-download issuance create audit-log entries. Folder and file lookups are scoped by client and brand; downloads expire after 60 seconds.
- Added policy tests and disposable PostgreSQL tests for tenant/brand isolation, folder uniqueness, size/hash/object-key constraints, RLS and revoked direct roles.

## Production evidence and blockers
- Read-only Supabase V1 check: `workspace_files` exists with 0 rows; `workspace_file_folders` and `workspace_brand_files` absent; new migration `20261201233500_workspace_files` not applied. `workspace-files` bucket private, 25 MiB, MIME allowlist null, 0 objects, no storage.objects policies for this bucket. Server-only access is intentional.
- Prisma history contains two rolled-back and one unresolved attempt for `20261007190000_customer_intelligence_foundation`; error 42P07 says `customer_profiles` already exists. Do not mark applied or run later migrations without an independently verified schema comparison and backup/restore evidence.
- The scanner reused by the library is a small signature check (EICAR and executable magic bytes), not a full antivirus engine. Do not market it as full malware protection; a real scanner/quarantine stage remains open.
- Current AI File Organizer does not yet classify arbitrary uploaded files. It continues to handle Studio metadata proposals; the next feature must connect the library only with explicit workspace/provider consent and bounded Ollama processing.
- Main moved from `07da0f1` to `b8de99f` during this continuation; re-query exact SHA and CI before opening/handing off the PR. The production Coolify auto-deploy flag remains owner-controlled and disabled. WORKLOG release lock reserves merge/deploy to TAKATAK-V1 coordinator session `01W1ntbf`. No production writes or deploys were made.

## Next
1. Finish exact-head CI and review the successor PR; hand it to the designated coordinator. Do not merge or deploy from this agent.
2. After verified backup and coordinator authorization, reconcile the failed Prisma history entry, apply only `20261201233500_workspace_files`, then run signed-in client A/B and brand-restriction tests.
3. Verify `WORKSPACE_FILES_BUCKET=workspace-files` in Coolify runtime, run the read-only bucket verifier, then test one harmless file upload/download and audit receipt with owner-approved test workspaces.
4. Implement a real local AV scanner/quarantine and retention/export/delete controls; only then unlock high-assurance uploads.
5. Integrate uploaded files into AI Organizer with explicit consent, Ollama worker provenance and human approval; never move or overwrite original objects.
