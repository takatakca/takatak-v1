# NEWBUY — finalization evidence checkpoint — 2026-12-10

Signed: GPT-6 @ Chat

## Scope and controls
Read-only audit of NEWBUY / TAKATAK add-ons. No application code, secrets, DNS, migrations, payments, purchases, subscriptions, provider activations, merges, production deployments, or customer records were changed. Matt's approval remains pending; no completion email is authorized.

## Canonical resources
- Repository: [takatakca/takatak-v1](https://github.com/takatakca/takatak-v1)
- Canonical NEWBUY GitHub continuity: [00-NEWBUY-ADDONS.md](https://github.com/takatakca/takatak-v1/blob/main/00-NEWBUY-ADDONS.md)
- Canonical Drive dossier: [00 — NEWBUY — Add-ons TAKATAK — Mission et suivi](https://docs.google.com/document/d/10CIMpXK9rzCAljyh9uExISi4hdZHNCZxUElj7J7EOqY/edit)
- Shared agent board: [foodhubca#105](https://github.com/takatakca/foodhubca/issues/105)

## GitHub evidence
- Current main observed: `a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1`.
- Exact-main GitHub Actions CI run [48162721838](https://github.com/takatakca/takatak-v1/actions/runs/48162721838): `completed / success`.
- Existing Website Monitoring feature PR [#243](https://github.com/takatakca/takatak-v1/pull/243) is closed/merged. Do not recreate its feature work.
- Existing continuity docs and the current open PR set were inspected. No current NEWBUY-specific application-code PR was selected for duplicate work. Open V1 work and owner-gated PRs remain untouched.

## Product / activation gates
The historical public Website Monitoring offer is CA$5/month/site. The product requires existing TAKATAK identity/workspace permissions, explicit consent, and provider-confirmed paid status before an individual domain is enabled. Its documented operational gates remain independent worker, SMTP, external watchdog, per-domain private authorization keys, Stripe Tax/portal/webhook, and a complete authenticated customer flow. Previous NEWBUY checks also reported the Studio worker disabled and did not prove that “Avis” and “Rapports mensuels” share the same persisted source/execution/revision. These are not treated as solved by the current CI run.

## Live verification — blocked, not certified
At 2026-12-10 19:46 HNE, this execution environment could not resolve `takatak.ca` or `v1.takatak.ca`: `curl` returned exit code 6, “Could not resolve host”, for both health endpoints and the apex. The web retrieval layer also could not open those endpoints. Therefore no current HTTP status, `X-TAKATAK-Release`, readiness payload, dashboard login, scheduler receipt, worker, SMTP, watchdog, Stripe flow, or served-SHA equality is certified. Historical reports of `v1.takatak.ca` returning 503 are historical only and are not presented as a fresh probe.

## Direct competitor benchmark
For the uptime-monitoring add-on, **UptimeRobot** is a direct comparator: its official pages describe HTTP/API, DNS, SSL, cron, alerting and status-page monitoring; its public homepage currently advertises 50 free monitors ([monitoring features](https://uptimerobot.com/website-monitoring/), [official homepage](https://uptimerobot.com/)). **Better Stack** is an adjacent, broader comparator with multi-location 30-second checks, Playwright transaction monitoring, cron heartbeats, error screenshots and status pages; its public uptime page advertises 10 free monitors, 10 heartbeats and a status page ([monitoring](https://betterstack.com/website-monitoring), [uptime offer](https://betterstack.com/uptime/)). The plausible TAKATAK differentiators are tenant/workspace isolation, domain-level authorization, centralized TAKATAK identity/billing, and monthly reports—but these claims must be backed by authenticated live evidence before marketing them as fully operational. No competitor account or paid trial was created.

## Next steps / owner gates
1. Restore an authorized network/DNS path and repeat the apex and `/api/health/ready` checks; record the full `X-TAKATAK-Release` value.
2. Require served SHA == approved main SHA, with repeated stable readiness checks, before calling production LIVE.
3. Validate the Monitoring dashboard with an authorized client account and tenant-isolation evidence.
4. Obtain actual worker, SMTP, watchdog, and signed Stripe/provider receipts; demonstrate the “Avis” and “Rapports mensuels” shared source/revision.
5. The owner must configure `CRON_SECRET` from the existing production value in GitHub Actions and verify the scheduler tick; this audit did not access or change secrets.
6. Keep paid enrollment/activation closed until all gates and Matt's explicit approval are satisfied.

## Result
**NOT 100% COMPLETE. NOT LIVE-CERTIFIED.** Main CI passed; production verification is blocked by DNS resolution in this environment. No purchases or payments occurred. Matt's approval remains pending. No “TERMINÉ — NEWBUY” email was sent.

---

## NEWBUY — reprise LIVE, réseau et worker — 2026-12-11 00:33–00:39 HNE

AVANT — Relecture obligatoire effectuée : AGENTS.md, WORKLOG.md, docs/AGENT_HANDOFF.md, docs/PROJECT_STATUS.md, docs/DEPLOYMENT.md, docs/COOLIFY_DIRECT_PRODUCTION.md, docs/TASK_QUEUE.md, docs/DECISIONS.md, 00-NEWBUY-ADDONS.md et dossier maître Drive. Le runbook de production actuel désigne uniquement https://takatak.ca et documente Coolify sur 31.220.96.134; l'adresse 209.145.49.63 du checkpoint du 7 novembre est historique et ne doit pas être reprise comme cible actuelle. L'attachement/redirect de www et les changements de DNS/traffic restent soumis au release coordinator et à la décision du propriétaire.

PENDANT — Le réseau du conteneur de cette session ne résout pas takatak.ca (curl exit 6); le contournement DNS par --resolve vers l'IP Coolify documentée échoue aussi au TCP (curl exit 7). Cela isole la restriction au réseau d'exécution local, pas une preuve de DNS public cassé. Les sondes depuis GitHub Actions (run 48721559124, main a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1) ont révélé une intermittence : tentative initiale, apex liveness/readiness + DB/Supabase + SHA exact + certificat + login et garde anonyme OK, mais www_http échoue; tentative suivante, fetch échoue sur ETIMEDOUT vers 31.220.96.134:443 et ENETUNREACH IPv6. Deux tentatives suivantes à 05:38:08Z et 05:38:48Z réussissent toutes les vérifications bloquantes : apex HTTP/readiness 200, DB/Supabase ok, X-TAKATAK-Release égal au SHA main complet, certificats apex/www approuvés, login HTTP 200, dashboard anonyme redirigé vers login, www HTTP 200, intake vide refusé HTTP 403 sans enregistrement. État actuel : deux sondes publiques complètes consécutives vertes, mais une panne réseau transitoire vient d'être observée; ne pas appeler cela une stabilité durable. Le dernier relevé Drive de 00:23–00:26 HNE indiquait v1.takatak.ca en 503 trois fois; ce sous-domaine n'est pas le target de production prévu par le runbook actuel et n'a pas été reconfiguré ni retesté ici.

SCHEDULER — Workflow GitHub « TAKATAK production scheduler » vérifié actif, cadence déclarée 7, 22, 37 et 52 minutes de chaque heure. Le run 48651228659 a été relancé (même run, pas un nouveau tick indépendant) et son job 149765470799 a réussi les routes social-sync-jobs, growth-agents et studio-agent en HTTP 200; son log indique explicitement « studio-agent worker disabled ». Aucun nouveau run schedule indépendant n'apparaît après ce run dans l'historique vérifié à 00:38 HNE. Aucun déclenchement manuel n'a été fait, car les routes peuvent traiter des actions de production.

WORKER MONITORING — Inspection de ops/monitoring/README.md, .env.example, sites.json, Dockerfile, compose.yaml, monitor.py, de l'API snapshot, du store, de la page dashboard et de la logique billing. Le worker indépendant n'a pas de preuve de déploiement sur un hôte externe. La configuration exemple a SMTP_HOST/USER/PASSWORD et MONITOR_FROM/MONITOR_TO vides et DASHBOARD_SYNC_ENABLED=false. Le sites.json versionné contient seulement des sites de sonde publique, sans domain_asset_id ni sync_key_env pour les domaines clients. Le code ne synchronise vers le dashboard que si DASHBOARD_SYNC_ENABLED=true et si chaque domaine possède sa clé HMAC privée; sinon aucun snapshot client ne peut être ingéré. Le workflow monitoring-pilot.yml ne fait que tests unitaires, validation config, compose config et build; il ne déploie pas. Aucun mode pilote/test n'a été déclenché, aucun secret/clé n'a été demandé ou modifié, aucun message SMTP n'a été envoyé, aucun watchdog externe n'est prouvé.

PARCOURS CLIENT — /dashboard/monitoring redirige vers /dashboard/web-hosting/monitoring. La page impose view_dashboard; le rapport CSV impose view_reports; les actions de facturation imposent manage_settings. La sonde anonyme confirme seulement la redirection vers /login, pas une session client authentifiée. Aucun compte client de test autorisé n'est disponible dans les preuves consultées, donc isolation multi-tenant, vues réelles, rapports et cycle d'abonnement n'ont pas été testés. monitoringBillingEnabled() exige MONITORING_BILLING_ENABLED=true, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET et MONITORING_SYNC_KEYS; les valeurs de runtime ne sont pas accessibles dans cette session. Le checkout exige en plus consentement explicite et clé de domaine. Le connecteur Stripe était signalé en réauthentification dans la note Drive; aucune réauthentification, session de paiement ou transaction n'a été tentée.

APRÈS — Le site principal est à présent joignable et prêt sur le SHA exact de main dans deux sondes Guardian consécutives, mais l'intermittence réseau, le tick automatique indépendant non observé, le worker Monitoring non déployé/configuré, l'absence SMTP/watchdog et l'absence de parcours client authentifié empêchent la certification 100% LIVE. Aucune modification DNS, Coolify, service, secret, code applicatif, migration, activation payante, achat, paiement, reset ou courriel n'a été effectué.

PROCHAINES ÉTAPES — (1) Laisser le prochain tick schedule indépendant arriver et vérifier son log sans exécution manuelle. (2) Avec autorisation propriétaire, provisionner/déployer le worker Monitoring sur un hôte indépendant et configurer en privé SMTP, watchdog, DASHBOARD_SYNC_ENABLED, clés par domaine et DomainAsset IDs; obtenir un vrai snapshot signé et un reçu d'alerte/récupération. (3) Obtenir un compte client autorisé et vérifier le parcours connecté et deux workspaces sans déclencher checkout; faire réauthentifier Stripe pour une vérification lecture seule si nécessaire. (4) Ne changer aucune DNS/traffic ni activer la facturation avant décision Matt et preuves opérationnelles.

RÉSULTAT — PROGRÈS LIVE PARTIEL. Apex/www : 2 sondes complètes consécutives réussies après une intermittence. Worker et parcours client authentifié non certifiés. NEWBUY n'est pas 100% terminé. Aucun courriel envoyé. — GPT-6 @ Chat

---



## ADDENDUM — Render inventory — 2026-12-11 00:40 HNE

Read-only inventory of the only connected Render workspace (« My Workspace ») returned five existing services: emploidirect-preview (web), besoinavocat (static), takatak-frontend (web), isexy (static), and takatak (web). There is no Render background_worker or cron_job service in that workspace. This confirms the independent Monitoring worker is not deployed there. It does not reveal the state of the separate Coolify/Contabo environment. No Render resource was created, changed, deployed, or suspended; no cost was incurred. — GPT-6 @ Chat

## NEWBUY — reprise 01:49–01:53 HNE, 11-12-2026

PR #568 reste ouverte et brouillon, head 11147a6d705efc5975d21abd26e5b9d7588d0db6 sur base main a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1. CI 48722677043 SUCCESS pour ce head. Le run 48722673449 a échoué sur un head antérieur c2bb0c1685808fac24c8416cf6a438e9093d88e0; ce n'est pas le head actuel. Aucune fusion.

Guardian 48721559124 : production 149801255618 SUCCESS et decisions 149801258241 SUCCESS. Log production à 06:50:02Z : ok:true, aucun blocage; apex liveness/readiness DB+Supabase, release exact main a6b859bab9e5d8e997c9c4648c92fce44ff6f1, certificats apex/www approuvés, login 200, dashboard anonyme vers login, www 200, intake vide refusé 403 sans stockage. Drive note quatre sondes /api/health/ready HTTP 200 à 01:49–01:50 HNE, durées 4,46 / 2,92 / 2,50 / 2,16 s. Fenêtre de reprise courte seulement; ne prouve pas stabilité durable après les timeouts précédents.

Scheduler .github/workflows/production-scheduler.yml : cron 07,22,37,52 de chaque heure. Le fichier avertit que GitHub peut retarder les runs et que CRON_SECRET repo doit correspondre au secret runtime Coolify. Aucun nouveau run schedule indépendant après 48651228659 (21:25:48Z le 10 décembre); son attempt 2 est un rerun, pas un nouveau tick. Job tick SUCCESS mais le journal confirme studio-agent worker disabled. À 01:53 HNE aucun reçu de tick indépendant plus récent. Pas de workflow_dispatch, car il déclencherait des routes de production.

Monitoring ingestion : src/app/api/integrations/monitoring/snapshot/route.ts vérifie MONITORING_SYNC_KEYS avant content-type, HMAC, DomainAsset et snapshot; si absent, POST retourne 503 {ok:false}. GET 405 et POST vides 503 sont compatibles avec l'absence de cette variable dans le processus web, mais ne prouvent pas l'état runtime réel. Coolify inaccessible en lecture. Aucun POST signé pour DomainAsset autorisé, aucun snapshot accepté {ok:true,accepted:true}, aucun reçu client ni email d'incident/récupération prouvé. ops/monitoring reste un paquet Docker et guide de déploiement indépendant; Render n'a aucun background_worker/cron_job. Hôte réel, processus, logs, volume, clés et SMTP non localisés.

Accès hôte : aucun connecteur Coolify, Contabo, MochaHost/cPanel ou SSH admin disponible; Browser signale que le contexte navigateur d'origine n'est pas accessible. Vercel ne confirme que les DNS externes MochaHost, pas le serveur. Blocage exact : session lecture seule autorisée à Coolify/Contabo ou interface ouverte par Matt requise pour lister app/service, image/commit, état conteneur, logs, noms de variables seulement, worker/compose et hôte indépendant. Ne pas exposer de secret. Sans cet accès, timeout TCP non diagnostiquable côté hôte et worker non localisable de manière concluante.

Aucun changement production/DNS/secrets/services/code/base, aucun paiement/achat, aucun déclenchement scheduler ou email. PR #568 reste draft/non fusionnée. Website Monitoring suspendu jusqu'à preuve worker indépendant, clés synchronisées, snapshot HMAC accepté, SMTP/watchdog et parcours client authentifié. NEWBUY non certifié 100% LIVE.

Prochaine étape : session lecture seule Coolify/Contabo autorisée par Matt; puis observer un tick autonome postérieur et obtenir un reçu HMAC signé pour un domaine autorisé sans checkout.
— GPT-6 @ Chat


## NEWBUY — continuité LIVE, diagnostic ingestion et accès hôte — 11 décembre 2026, 01 h 55 HNE

AVANT — Relu AGENTS.md, docs/INSTRUCTIONS-MATT.md, WORKLOG.md, AGENT_HANDOFF, PROJECT_STATUS, TASK_QUEUE, DECISIONS, DEPLOYMENT, COOLIFY_DIRECT_PRODUCTION, 00-NEWBUY-ADDONS.md, PR #568, le tableau partagé #105 et le dossier Drive maître. PR #568 reste draft et n'est pas fusionnée; aucun chantier concurrent de code n'a été repris.

LIVE — Quatre GET /api/health/ready de 01:49–01:50 HNE ont répondu HTTP 200 (process/database/Supabase ok) en 4,46 / 2,92 / 2,50 / 2,16 s, même release a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1. Guardian workflow_dispatch #48727887752 (06:23:46Z) et le rerun du run #48721559124, job #149803090301 (06:54:15Z), sont tous deux SUCCESS avec tous les contrôles bloquants : apex readiness+DB/Supabase, SHA servi exact, TLS apex/www, login 200, garde dashboard anonyme, www 200, intake vide refusé 403. C'est une reprise observée dans ces fenêtres, pas la preuve d'une stabilité longue; des timeouts TCP ont été constatés plus tôt. Main GitHub est désormais fc980e900031f838fa07febf8af7ee24080389a0 après la fusion documentaire #571 (aucun code applicatif modifié). Production sert encore le SHA code a6b859ba, antérieur au commit documentaire, ce qui est cohérent avec l'absence de changement applicatif. CI main #48731704251 est encore IN_PROGRESS (98/146 étapes au dernier contrôle). PR #568 head b6565edd38650106380d890fe280cc812fa7155a, base a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1, draft/open; CI du head #48731967468 et #48731959996 encore IN_PROGRESS (11/145 et 15/145 au dernier relevé). Ne pas déclarer ces CI verts avant leur fin.

SCHEDULER — .github/workflows/production-scheduler.yml est actif, cron 7,22,37,52 de chaque heure. Aucun nouveau run event=schedule depuis #48651228659 (21:25:48Z le 10 décembre, attempt 2). Son rerun n'est pas un tick autonome. Le job précédent a exécuté trois routes en 200 mais son log précise studio-agent worker disabled. Aucun workflow_dispatch du scheduler n'a été lancé.

MONITORING — Code main src/app/api/integrations/monitoring/snapshot/route.ts vérifie MONITORING_SYNC_KEYS en premier et renvoie HTTP 503 si la variable est absente ou vide. .env.example expose MONITORING_SYNC_KEYS={} et MONITORING_BILLING_ENABLED=false. Les deux POST live vides précédemment relevés ont retourné 503 (JSON et text/plain); GET retourne 405. Combiné à la branche guard du code, ceci indique fortement une configuration MONITORING_SYNC_KEYS absente/vide dans le runtime web, mais l'environnement Coolify n'a pas été inspecté et aucune valeur n'est connue. ops/monitoring/sites.json ne contient aucun domain_asset_id ou sync_key_env; .env.example du worker a SMTP et MONITOR_FROM/TO vides et DASHBOARD_SYNC_ENABLED=false. Le README exige un hôte indépendant, une clé 64-hex distincte par DomainAsset, un mapping privé côté V1, et une preuve SMTP/watchdog avant confiance. Render ne possède aucun background_worker/cron_job. Aucun hôte worker, volume, processus, snapshot signé accepté (accepted:true), reçu SMTP ou watchdog n'est prouvé. Aucun compte client authentifié disponible; isolation multi-tenant et parcours client restent non testés. Stripe requiert toujours réauthentification.

ACCÈS HÔTE / DNS — Le connecteur Vercel confirme uniquement la zone externe MochaHost (NS mocha.ns.mochahost.com / latte.ns.mochahost.com, A apex 31.220.96.134, www CNAME apex/A identique); aucun enregistrement n'a été modifié. Vercel n'héberge pas la zone. Aucun connecteur Coolify, Contabo, MochaHost/cPanel ou SSH admin n'est disponible. Browser retourne access requires the originating browser context; Opera retourne Browser not connected. Pas de session UI Coolify accessible. Le timeout vers 31.220.96.134:443 ne peut donc pas être diagnostiqué côté serveur/proxy/DB dans cette session.

CI / PR — Le CI exact du précédent head 11147a6d (#48722677043) est SUCCESS (147/147). Le head courant b6565edd a deux exécutions encore en cours; main fc980e90 CI #48731704251 est aussi en cours. La PR #568 reste brouillon/non fusionnée; sa base est encore l'ancien main a6b859ba. Retargeter vers main après fin du CI main et du CI exact-head; ne pas fusionner pendant ces runs.

RÉSULTAT — Progrès LIVE partiel, non certifié 100%. Aucun code app, secret, DNS, service, Coolify, migration, paiement, achat, reset, déconnexion ou courriel modifié/envoyé.

PROCHAIN GESTE — Attendre/contrôler les trois CI exacts; ensuite retargeter la PR documentaire sur le main actuel et confirmer son CI. Pour franchir les vrais blocages, obtenir une session lecture seule Coolify/Contabo déjà authentifiée : vérifier les noms de variables (sans valeurs), l'image/SHA, les logs PostgreSQL/Traefik, les conteneurs et worker indépendant. Ensuite, uniquement sur un DomainAsset autorisé, configurer par l'opérateur les clés HMAC correspondantes, déployer le worker sur hôte indépendant et obtenir un snapshot signé accepté + reçu SMTP/watchdog; obtenir aussi un compte client autorisé pour le parcours authentifié et tenant A/B. Aucun envoi ni activation payante.

— GPT-6 @ Chat
