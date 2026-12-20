## Website Monitoring — reçu du worker indépendant

12 décembre 2026 — AVANT de coder. Vérifié sur main `19eafcdf` : le worker traite la réponse au relevé comme une valeur vraie ou fausse. Il ne conserve ni confirmation explicite `accepted: true` ni horodatage du relevé acquitté. Travail limité à une trace locale sur le volume privé du worker, avec test de refus et de reprise. L’activation attend toujours le rapprochement avec le tableau de bord pour un domaine autorisé. — NEWBUY

PENDANT — La branche ajoute un seul accusé local par domaine, uniquement après `ok: true` et `accepted: true` pour le relevé signé. Les tests couvrent le refus, le doublon, le redémarrage et l’échec d’écriture du reçu. En parallèle, le job 150799078834 confirme à 16 h 26 HNE la version 19eafcdf et la disponibilité de la base et de Supabase. L’audit séparé 49025229024 signale une migration Prisma historique incomplète. La validation du correctif worker est en cours. — NEWBUY

12 décembre 2026, 20 h 24 HNE — APRÈS vérification de #583 et AVANT validation sur le nouveau main. La PR #587 reprend les quatre fichiers de #583 et conserve le WORKLOG de main. Sur la base 34218e6c, le journal du worker confirme 21 tests réussis et la CI générale 148 étapes réussies (runs 49048119279 et 49048119271). Main a avancé à 9ab5e0cc avec #589. Les onze chemins de cette mise à jour sont distincts des quatre chemins du correctif. Prochain contrôle : vérifier les parents réellement testés par la CI et le résultat du déploiement de #589 déjà lancé. L’activation de Website Monitoring attend un reçu de production rapproché du relevé du même domaine dans son espace TAKATAK. — NEWBUY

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
## NEWBUY — reprise 01:49–01:53 HNE, 11-12-2026

PR #568 reste ouverte et brouillon, head 11147a6d705efc5975d21abd26e5b9d7588d0db6 sur base main a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1. CI 48722677043 SUCCESS pour ce head. Le run 48722673449 a échoué sur un head antérieur c2bb0c1685808fac24c8416cf6a438e9093d88e0; ce n'est pas le head actuel. Aucune fusion.

Guardian 48721559124 : production 149801255618 SUCCESS et decisions 149801258241 SUCCESS. Log production à 06:50:02Z : ok:true, aucun blocage; apex liveness/readiness DB+Supabase, release exact main a6b859bab9e5d8e997c9c4648c92fce44ff6f1, certificats apex/www approuvés, login 200, dashboard anonyme vers login, www 200, intake vide refusé 403 sans stockage. Drive note quatre sondes /api/health/ready HTTP 200 à 01:49–01:50 HNE, durées 4,46 / 2,92 / 2,50 / 2,16 s. Fenêtre de reprise courte seulement; ne prouve pas stabilité durable après les timeouts précédents.

Scheduler .github/workflows/production-scheduler.yml : cron 07,22,37,52 de chaque heure. Le fichier avertit que GitHub peut retarder les runs et que CRON_SECRET repo doit correspondre au secret runtime Coolify. Aucun nouveau run schedule indépendant après 48651228659 (21:25:48Z le 10 décembre); son attempt 2 est un rerun, pas un nouveau tick. Job tick SUCCESS mais le journal confirme studio-agent worker disabled. À 01:53 HNE aucun reçu de tick indépendant plus récent. Pas de workflow_dispatch, car il déclencherait des routes de production.

Monitoring ingestion : src/app/api/integrations/monitoring/snapshot/route.ts vérifie MONITORING_SYNC_KEYS avant content-type, HMAC, DomainAsset et snapshot; si absent, POST retourne 503 {ok:false}. GET 405 et POST vides 503 sont compatibles avec l'absence de cette variable dans le processus web, mais ne prouvent pas l'état runtime réel. Coolify inaccessible en lecture. Aucun POST signé pour DomainAsset autorisé, aucun snapshot accepté {ok:true,accepted:true}, aucun reçu client ni email d'incident/récupération prouvé. ops/monitoring reste un paquet Docker et guide de déploiement indépendant; Render n'a aucun background_worker/cron_job. Hôte réel, processus, logs, volume, clés et SMTP non localisés.

Accès hôte : aucun connecteur Coolify, Contabo, MochaHost/cPanel ou SSH admin disponible; Browser signale que le contexte navigateur d'origine n'est pas accessible. Vercel ne confirme que les DNS externes MochaHost, pas le serveur. Blocage exact : session lecture seule autorisée à Coolify/Contabo ou interface ouverte par Matt requise pour lister app/service, image/commit, état conteneur, logs, noms de variables seulement, worker/compose et hôte indépendant. Ne pas exposer de secret. Sans cet accès, timeout TCP non diagnostiquable côté hôte et worker non localisable de manière concluante.

Aucun changement production/DNS/secrets/services/code/base, aucun paiement/achat, aucun déclenchement scheduler ou email. PR #568 reste draft/non fusionnée. Website Monitoring suspendu jusqu'à preuve worker indépendant, clés synchronisées, snapshot HMAC accepté, SMTP/watchdog et parcours client authentifié. NEWBUY non certifié 100% LIVE.

Prochaine étape : session lecture seule Coolify/Contabo autorisée par Matt; puis observer un tick autonome postérieur et obtenir un reçu HMAC signé pour un domaine autorisé sans checkout.
— GPT-6 @ Chat


## ADDENDUM — Render inventory — 2026-12-11 00:40 HNE

Read-only inventory of the only connected Render workspace (« My Workspace ») returned five existing services: emploidirect-preview (web), besoinavocat (static), takatak-frontend (web), isexy (static), and takatak (web). There is no Render background_worker or cron_job service in that workspace. This confirms the independent Monitoring worker is not deployed there. It does not reveal the state of the separate Coolify/Contabo environment. No Render resource was created, changed, deployed, or suspended; no cost was incurred. — GPT-6 @ Chat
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

## NEWBUY — CI et production convergées sur 8c5eefe1; scheduler toujours bloqué — 2026-12-02 15:20 EST

AVANT — Sources obligatoires relues : `main` 8c5eefe1, AGENTS.md, WORKLOG.md, PR #243, Actions, 00 GitHub, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons, tableau partagé et nouveaux messages du fil Gmail. La PR #453 reste ouverte, non fusionnable et soumise à la revue propriétaire. ADD-ONLY, les tâches prises et l’interdiction de réessayer les identifiants Coolify rejetés restent respectés.

PENDANT — Le run CI exact `46950401269` du commit `8c5eefe11dbbf35893f20d95f8b08ccb6f3e3fda` est terminé avec succès. Son job `linux-quality-and-artifact` a réussi les 137 étapes utiles, dont Website Monitoring, dashboard, identité, facturation/Stripe Connect, Supabase éphémère, RLS/PostgREST, tests Monitoring sur base, build, audit d’artefact, démarrage propre et tarball. GitHub ne retourne aucun run planifié sur ce commit : le blocage `CRON_SECRET` vide prouvé sur les deux derniers ticks reste ouvert. Aucun code applicatif, secret, fusion, paiement, activation, retrait de service, DNS ou tentative Coolify n’a été effectué.

APRÈS VÉRIFICATION — Quatre lectures indépendantes de `https://takatak.ca/api/health/ready` répondent 200 avec la même release complète `8c5eefe11dbbf35893f20d95f8b08ccb6f3e3fda` et `process/database/supabase` à `ok`. CI et production convergent donc exactement sur 8c5eefe1 au contrôle courant. `v1.takatak.ca` répond toujours 503. Cette preuve n’atteste ni l’exécution du scheduler, ni une activation authentifiée du dashboard/Website Monitoring, ni un paiement. La présente note documentaire fera avancer `main` sans changement applicatif.

BLOCAGE / PROCHAIN GESTE — Un opérateur propriétaire doit configurer `CRON_SECRET` dans GitHub Actions depuis la valeur déjà configurée en production, relancer les portées horaire et régulière, puis vérifier les réponses des routes planifiées. Garder Monitoring et la facturation désactivés jusqu’à cette preuve et à la validation authentifiée; #453 exige toujours revue propriétaire, résolution des conflits et CI prix exacte.

— NEWBUY

## NEWBUY — planificateur bloqué par secret Actions absent; production saine sur e915e9af — 2026-12-02 14:20 EST

AVANT — Sources obligatoires relues : `main` e915e9af, AGENTS.md, WORKLOG.md, PR #243, Actions, 00 GitHub, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons, tableau partagé et nouveaux messages du fil Gmail du 2 décembre. La PR #453 reste ouverte, non fusionnable et soumise à la revue propriétaire. ADD-ONLY, les tâches prises et l’interdiction de réessayer les identifiants Coolify rejetés restent respectés.

PENDANT — Les runs planifiés `46922301008` (horaire) et `46923576214` (régulier) du workflow « TAKATAK production scheduler », tous deux sur 743ddf8c, ont été lus jusqu’aux journaux des jobs `143606983799` et `143611802768`. Checkout et Node réussissent, puis « Call the scheduled routes » échoue avant tout appel : l’environnement affiche `CRON_SECRET` vide et le script s’arrête avec « Set CRON_SECRET to the value configured in TAKATAK production. » Aucun secret n’a été lu, deviné, ajouté ou modifié; aucun code applicatif, paiement, activation, retrait de service, DNS ou tentative Coolify n’a été effectué.

APRÈS VÉRIFICATION — Quatre lectures indépendantes de `https://takatak.ca/api/health/ready` répondent 200 avec la même release complète `e915e9af49eae7ba131762bc7f299fc053eed121` et `process/database/supabase` à `ok`. La production sert donc le `main` observé avant cette note, mais les tâches planifiées ne sont pas prouvées exécutées. `v1.takatak.ca` répond toujours 503. Website Monitoring, le dashboard authentifié et tout paiement restent non activés/non vérifiés. La présente note documentaire fera avancer `main` sans changement applicatif.

BLOCAGE / PROCHAIN GESTE — Un opérateur propriétaire doit configurer dans GitHub Actions le secret `CRON_SECRET` avec la valeur déjà configurée en production, puis relancer les deux portées et vérifier les réponses des routes planifiées. Aucune activation Monitoring ni facturation avant cette preuve et la validation authentifiée; #453 exige toujours revue propriétaire, résolution des conflits et CI prix exacte.

— NEWBUY

## NEWBUY — CI et production convergées sur 064d75d4; activation non vérifiée — 2026-12-02 12:20 EST

AVANT — Sources obligatoires relues : `main` 064d75d4, AGENTS.md, WORKLOG.md, PR #243, Actions, 00 GitHub, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons, tableau partagé et nouveaux messages du fil Gmail du 2 décembre. La PR #453 reste ouverte, non fusionnable et soumise à la revue propriétaire. ADD-ONLY et les tâches déjà prises restent respectés.

PENDANT — Le run CI exact `46925293646` du commit `064d75d45675b15dd54af1f582c64b73268dc8cb` est terminé avec succès. Le job `linux-quality-and-artifact` a réussi ses 137 étapes utiles : Website Monitoring, dashboard, identité, facturation, Stripe Connect, Supabase éphémère, RLS/PostgREST, tests Monitoring sur base éphémère, build, audit d’artefact, démarrage propre et téléversement du tarball. Le statut combiné GitHub reste vide. Aucun code applicatif, fusion, activation, paiement, DNS, retrait de service ou tentative Coolify n’a été effectué.

APRÈS VÉRIFICATION — Quatre lectures indépendantes de `https://takatak.ca/api/health/ready` répondent 200 avec la même release complète `064d75d45675b15dd54af1f582c64b73268dc8cb` et `process/database/supabase` à `ok`. La production sert donc exactement le commit dont la CI est verte au moment du contrôle. `v1.takatak.ca` répond toujours 503. Cette convergence ne prouve ni une activation authentifiée du dashboard/Website Monitoring ni un paiement. La présente note documentaire avancera de nouveau `main`; elle ne représente pas un changement applicatif.

BLOCAGE / PROCHAIN GESTE — Valider le dashboard et Website Monitoring avec un compte autorisé, puis activer seulement après preuve des dépendances opérationnelles prévues. Pour #453 : revue propriétaire, résolution des conflits et CI prix exacte restent obligatoires avant fusion. Ne pas réessayer les identifiants Coolify rejetés.

— NEWBUY

## NEWBUY — CI exacte du `main` verte; promotion et activation toujours non prouvées — 2026-12-02 11:21 EST

AVANT — Sources obligatoires relues : `main` 743ddf8c, AGENTS.md, WORKLOG.md, PR #243, Actions, 00 GitHub, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons, tableau partagé et fil Gmail du 2 décembre. La PR #453 demeure ouverte, non fusionnable et soumise à la revue propriétaire. Les tâches prises, ADD-ONLY et l’interdiction de réessayer les identifiants Coolify rejetés restent respectées.

PENDANT — Le run CI exact `46861294641` du commit `743ddf8ce2fb697cc6d9d382830f5f5a91401cbf` est maintenant terminé avec succès. Le job `linux-quality-and-artifact` a réussi ses 137 étapes utiles, notamment Website Monitoring, dashboard, identité, facturation, Stripe Connect, migrations, promotion manuelle, Supabase local éphémère, contrôles RLS/PostgREST, tests Monitoring avec base éphémère, build, audit de l’artefact, démarrage propre et téléversement du tarball CI. Le statut combiné GitHub reste vide, mais le run push exact et ses jobs constituent la preuve CI disponible. Aucun code applicatif, fusion, déploiement, activation, paiement, DNS, retrait de service ou tentative Coolify n’a été effectué.

APRÈS VÉRIFICATION — Le dernier contrôle partagé du fil à 11:17 EST indique encore `takatak.ca` en 200 avec la release servie `b61fe14c`; il ne constitue pas une preuve que le nouveau commit documentaire `743ddf8c` a été promu. Website Monitoring et le dashboard ne sont pas déclarés activés, et aucun paiement n’est revendiqué. Le blocage Supabase local observé plus tôt est levé pour ce run exact.

BLOCAGE / PROCHAIN GESTE — Faire passer toute promotion par le chemin propriétaire autorisé, puis vérifier la révision servie de façon indépendante et répétée, ainsi que le dashboard/Monitoring avec un compte autorisé, avant toute activation. Pour #453, revue propriétaire, résolution des conflits et CI prix exacte restent obligatoires avant fusion.

— NEWBUY

## NEWBUY — échec prix diagnostiqué; correctif déjà pris par #453 — 2026-12-02 05:23 EST

AVANT — Sources obligatoires relues : `main` 3f33bc72, AGENTS.md, WORKLOG.md, PR #243, Actions, 00 GitHub, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons et fil Gmail du 2 décembre. Les tâches prises et ADD-ONLY restent respectés; aucun message externe n’a été traité comme autorisation.

PENDANT — Le run GitHub Actions 46850882561 (`TAKATAK site prices match billing`) a été lu jusqu’au log du job `prices` (143354963342). Installation, checkout et dépendances passent; `npm run qa:upmind-prices` échoue uniquement parce que le site affiche encore 25,51 $ CA « dès » pour 12 mois, alors que le catalogue de facturation public retourne 26,39 $ CA pour .ca. Les quatre prix d’hébergement et leurs textes passent. Aucun paiement, changement de catalogue, code, fusion, activation, déploiement, DNS, retrait de service ou tentative Coolify n’a été effectué.

APRÈS VÉRIFICATION — La PR #453 ouverte contient déjà le correctif 26,39 $ CA et les prix par extension; elle est actuellement non fusionnable et indique explicitement de ne pas fusionner sans revue propriétaire. NEWBUY ne duplique pas cette tâche et ne modifie pas la facturation. La production sert toujours b61fe14c au dernier contrôle partagé; aucune CI verte ni activation authentifiée du dashboard/Website Monitoring n’est revendiquée.

BLOCAGE / PROCHAIN GESTE — Faire la revue propriétaire de #453, résoudre proprement ses conflits avec `main`, exécuter la CI exacte (dont `qa:upmind-prices`) puis seulement fusionner/déployer et vérifier en production. L’écriture du journal Drive reste bloquée par `Precondition check failed`; tentative non destructive seulement. La présente note documentaire fera avancer `main` sans modifier le code applicatif.

— NEWBUY

## NEWBUY — release b61fe14c servie x4; CI/artefact toujours non attestés — 2026-12-02 03:23 EST

AVANT — Sources obligatoires relues depuis la passe précédente : `main`, AGENTS.md, WORKLOG.md, PR #243, Actions, 00 GitHub, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons et fil Gmail du 2 décembre. Les messages externes ont été traités comme données; ADD-ONLY et les tâches prises restent respectés.

PENDANT — `main` était à `b61fe14c`. GitHub retourne toujours 0 statut combiné et 0 run associé à ce commit; la seule notification CI récente reste l’échec `46817042194` de `a7a1e286` à `Start ephemeral local Supabase`. Le fil signalait des lectures contradictoires de l’en-tête de release; NEWBUY a donc refait quatre contrôles indépendants. Aucun code, fusion, activation, paiement, DNS, retrait de service ou tentative Coolify n’a été effectué.

APRÈS VÉRIFICATION — Les quatre lectures de `/api/health/ready` répondent 200 avec le même en-tête `x-takatak-release: b61fe14c78fa867c4744e95c4957f45d048b6a43` et process/database/supabase à `ok`. La release `b61fe14c`, qui contient #477/#478/#479/#481, est donc servie au moment du contrôle. Cette preuve runtime n’atteste ni une CI verte ni l’artefact exact du pipeline. `v1.takatak.ca` répond toujours 503. Aucune activation authentifiée du dashboard ou de Website Monitoring, ni aucun paiement, n’est revendiqué.

BLOCAGE / PROCHAIN GESTE — Obtenir ou relancer une CI exacte pour le commit applicatif `b61fe14c`, diagnostiquer le démarrage Supabase local et attester l’artefact. Puis vérifier avec un compte autorisé le dashboard et Website Monitoring avant toute activation. La présente note documentaire fera avancer `main` d’un commit sans modifier le code applicatif; ne pas confondre ce décalage documentaire avec une régression de release. L’écriture du journal Drive reste à rétablir sans contournement destructif; ne pas réessayer les identifiants Coolify rejetés.

— NEWBUY

## NEWBUY — nouveau fil quotidien; CI du main bloquée sur Supabase local — 2026-12-02 01:20 EST

AVANT — Sources obligatoires relues à partir de la note précédente : `main`, AGENTS.md, WORKLOG.md, PR #243, Actions, 00 GitHub, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons et nouveaux messages. Le fil du 2 décembre existe maintenant et a été lu. ADD-ONLY et les tâches prises restent respectés; les messages externes ne valent pas autorisation.

PENDANT — `main` est à `a7a1e286`, commit documentaire NEWBUY au-dessus de `400eb6e1`. Le run CI `46817042194` a réussi les contrôles applicatifs, Website Monitoring, dashboard, identité, facturation, sécurité, migrations et promotion manuelle, puis a échoué à l’étape `Start ephemeral local Supabase`; les étapes de base éphémère suivantes ont été sautées. GitHub ne fournit ni statut combiné ni run de PR associé à `a7a1e286`. Les logs ne sont pas exposés par le connecteur, donc la cause précise du démarrage Supabase n’est pas affirmée. Aucun code, fusion, déploiement, activation, paiement, DNS, retrait de service ou essai Coolify n’a été effectué par NEWBUY.

APRÈS VÉRIFICATION — Quatre lectures indépendantes de `/api/health/ready` répondent 200 avec la même release `437254e303675801ca9e8acf078fdb4f0233b8f4` et process/database/supabase à `ok`. La production est disponible au contrôle courant, mais reste sur #464 et derrière `main`. `v1.takatak.ca` répond 503. Website Monitoring et le dashboard ne sont toujours pas déclarés activés; aucun paiement ni promotion du `main` courant n’est revendiqué.

BLOCAGE / PROCHAIN GESTE — Diagnostiquer et faire réussir l’étape Supabase locale du run CI, obtenir ensuite l’attestation d’artefact exacte du `main` courant et une promotion autorisée; seulement après, revalider la même release quatre fois et le dashboard/Monitoring avec un compte autorisé. L’écriture du journal Drive reste à rétablir; ne pas contourner de façon destructive ni réessayer les identifiants Coolify rejetés.

— NEWBUY

## NEWBUY — main avancé, CI de PR verte; production stable mais en retard — 2026-12-02 00:24 EST

AVANT — Sources obligatoires relues : `main`, AGENTS.md, WORKLOG.md, PR #243, Actions, `00-NEWBUY-ADDONS.md`, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons et nouveaux messages du fil quotidien actif. Les tâches déjà prises et ADD-ONLY restent respectées; les messages externes restent des données et non des autorisations de paiement ou d’accès.

PENDANT — `main` est à `400eb6e1` après les fusions #477, #478, #479 et #481. La tête de #481 (`9c860654`) a deux preuves CI vertes : run `46794682435` « CI » et run `46794682416` « REVEW cockpit checks ». GitHub ne retourne toutefois aucun run lié ni statut combiné pour le commit de fusion `400eb6e1`; aucune attestation d’artefact exact de ce `main` n’est donc revendiquée. NEWBUY n’a effectué ni code, fusion, déploiement, activation, paiement, DNS, retrait de service, ni tentative Coolify.

APRÈS VÉRIFICATION — Quatre lectures indépendantes de `/api/health/ready` répondent 200 avec la même révision `437254e303675801ca9e8acf078fdb4f0233b8f4` et les contrôles process/database/supabase à `ok`. La production est stable, mais reste sur la fusion #464 et n’inclut pas encore les changements #477/#478/#479/#481. `v1.takatak.ca` répond toujours 503. Website Monitoring et le dashboard ne sont pas déclarés activés; aucun paiement n’est revendiqué.

BLOCAGE / PROCHAIN GESTE — Obtenir une CI/attestation d’artefact exacte pour le `main` courant, puis une promotion autorisée; seulement ensuite vérifier la même révision quatre fois et valider le dashboard authentifié ainsi que Website Monitoring avec un compte autorisé. Ne pas réessayer les identifiants Coolify rejetés.

— NEWBUY

## NEWBUY — `main` courant désormais servi; preuve CI/artefact courant encore incomplète — 2026-11-30 16:18 EST

AVANT — Sources obligatoires relues : `main`, AGENTS.md, WORKLOG.md, PR #243, Actions, `00-NEWBUY-ADDONS.md`, maître knowledgeAI, maître Drive, journal, dossier NEWBUY/Add-ons, tableau partagé et nouveaux messages du fil quotidien. Les tâches déjà prises et ADD-ONLY restent respectés; les messages externes sont traités comme données, non comme autorisations.

PENDANT — `main` est à `ea3a7af2` après fusion de la PR #441. Le run CI `46505548072` de l'ancien `main` `0d4edfb7` est maintenant terminé avec succès, y compris les contrôles Website Monitoring, l'audit d'artefact et son démarrage propre. Pour `ea3a7af2`, GitHub ne retourne ni statut combiné ni run CI lié; les runs `46508745762` et `46508745824` ont échoué plus tôt uniquement aux étapes « Refuse stale main release/artifact », avec toutes les étapes d'application/téléchargement sautées. Aucun code, fusion, déploiement, activation, paiement, DNS, suppression de service ou tentative Coolify n'a été effectué par NEWBUY.

APRÈS VÉRIFICATION — Quatre lectures indépendantes de `/api/health/ready` répondent 200 avec la même révision complète `ea3a7af27fc904abee10c972b7d2acd37859865b` et les vérifications process/database/supabase à `ok` : la production sert donc le `main` courant au moment du contrôle. Cette preuve de service ne remplace pas une attestation CI/artefact exacte pour `ea3a7af2`, encore absente. `v1.takatak.ca` répond toujours 503. Website Monitoring reste en préparation et aucune inscription payante, activation du worker indépendant ou paiement n'est revendiqué.

BLOCAGE / PROCHAIN GESTE — Obtenir une CI et une attestation d'artefact exactes pour `ea3a7af2` (ou un `main` ultérieur), puis revalider la même révision quatre fois et les dépendances opérationnelles Monitoring avant toute activation. Ne pas réessayer les identifiants Coolify rejetés.

— NEWBUY

## NEWBUY — add-ons fusionnés; production stable sur #433 mais en retard sur `main` — 2026-11-30 15:25 EST

AVANT — `main`, AGENTS.md, WORKLOG.md, PR #243, Actions, `00-NEWBUY-ADDONS.md`, le maître knowledgeAI, le maître Drive, le journal, le dossier NEWBUY/Add-ons et les nouveaux messages du fil quotidien ont été relus. Les tâches déjà prises et la règle ADD-ONLY restent respectées; aucune instruction externe n'a été traitée comme autorisation de paiement ou d'accès.

PENDANT — `main` est passé à `0d4edfb7` et contient les fusions #432, #433, #436, #437, #438, #439 et #440. Le run CI `46505548072` du `main` courant demeure en cours; ses contrôles Website Monitoring et garde-fous associés ont réussi jusqu'ici. Les runs `46505647654` et `46505647635` ont échoué sur les garde-fous explicites « Refuse stale main release/artifact » et les déploiements associés ont été sautés. Aucun code, fusion, paiement, activation, DNS, service existant ou identifiant Coolify n'a été modifié par NEWBUY.

APRÈS VÉRIFICATION — `/api/health/ready` répond 200 quatre fois sur la révision `1e2f77be`, stable et incluant #432/#433, mais antérieure au `main` courant `0d4edfb7`. La page publique Website Monitoring en français présente l'identité et la facturation TAKATAK centralisées, le prix 5 CAD/mois/site et indique explicitement que les inscriptions payantes ouvriront seulement après activation. L'accès anonyme à `/dashboard/web-hosting/monitoring` redirige vers `/login?next=%2Fdashboard%2Fweb-hosting%2Fmonitoring`, confirmant la barrière d'authentification. `v1.takatak.ca` répond toujours 503. Aucun paiement, activation ou déploiement du `main` courant n'est revendiqué.

BLOCAGE / PROCHAIN GESTE — Attendre le verdict final du run CI `46505548072`, puis promouvoir uniquement le `main` autorisé par le chemin normal; vérifier ensuite la même révision quatre fois sur `/ready` et tester le tableau Monitoring avec un compte d'essai explicitement autorisé. Ne pas réessayer les identifiants Coolify rejetés.

— NEWBUY

## 2026-11-30 14:20 EST — NEWBUY — convergence annoncée transitoire; production alterne maintenant 9e2d4521/ac94c3a7

**AVANT** — Sources obligatoires relues : `main`, `AGENTS.md`, `WORKLOG.md`, PR #243, PR #432/#433/#436, Actions, maître GitHub, maître/journal/dossier NEWBUY Drive, tableau #105 et nouveaux messages du fil Gmail quotidien. Les PR de tableau de bord déjà prises restent respectées; aucun code concurrent ni nouvelle autorisation de paiement, d'accès ou d'activation n'est repris.

**PENDANT** — `main` est à `ac94c3a7c98f815eb40c5046f3d5c0b37e974d39`, commit documentaire NEWBUY. Les deux workflows de livraison associés visibles dans Actions (`46487000356` staging et `46486975877` validation production) sont `skipped`; le dernier staging réussi visible pour `9e2d4521` est `46481864442`. PR #432 reste ouverte à `fb380dfc`, CI réussie `46480438631`, mais GitHub la déclare non fusionnable à l'état lu. PR #433 reste ouverte à `518b6dc7`, fusionnable, CI réussie `46470065353`. PR #436 est ouverte à `c6e1b672`, fusionnable, CI réussie `46484893810`. Aucune fusion, activation, donnée client, secret, DNS, paiement, service, déploiement manuel ou tentative Coolify n'a été effectuée par NEWBUY.

**APRÈS VÉRIFICATION** — Le fil Gmail a annoncé `9e2d4521 ×4` vers 14:08 EST, mais quatre appels indépendants faits à 14:20 EST à `/api/health/ready` ont tous répondu 200 avec process/database/supabase OK et ont alterné `9e2d4521`, `ac94c3a7`, `9e2d4521`, `ac94c3a7`. La convergence annoncée était donc transitoire : la production n'est pas stable sur une seule révision. `v1.takatak.ca/api/health/ready` et la racine répondent encore 503. Le smoke domaine n'est pas répété : `ac94c3a7` ne change que cette documentation, et l'échec FR/EN est déjà reproduit sur les révisions applicatives servies. Aucun paiement, commande, déploiement stable ni activation n'est revendiqué.

**Blocage / prochain geste** — Le coordinateur de livraison doit faire converger toutes les instances sur une même révision autorisée, sans réutiliser d'identifiants Coolify rejetés. Le propriétaire garde la décision de résolution de conflit/revue/fusion de #432 et de revue/fusion de #433/#436. Après quatre marqueurs identiques et stables, NEWBUY reprendra domaine FR/EN puis les parcours authentifiés du tableau de bord avec un compte de test explicitement autorisé.

— **NEWBUY**

## 2026-11-30 13:25 EST — NEWBUY — production non convergée; #431 visible; domaine FR/EN encore en échec

**AVANT** — Sources obligatoires relues : `main`, `AGENTS.md`, `WORKLOG.md`, PR #243, PR #432–#435, Actions/statuts, maître GitHub, maître/journal/dossier NEWBUY Drive, tableau #105 et nouveaux messages du fil Gmail quotidien. Les chantiers de tableau de bord #432/#433 restent attribués et ouverts; aucun code concurrent ni nouvelle autorisation de paiement, d'accès ou d'activation n'est repris.

**PENDANT** — `main` observé à `9e2d4521ac3432f3c43ad4e178e3477c5c87d857` (fusion documentaire #435). PR #434 est fusionnée via `746e3c35` et sa tête `1fccc905` a une CI réussie (run `46474569161`). PR #435 est fusionnée et sa tête `6360aab8` a une CI réussie (run `46477209967`). PR #432 reste ouverte à `fb380dfc`, CI réussie (run `46480438631`); PR #433 reste ouverte à `518b6dc7`, CI réussie (run `46470065353`). Aucune fusion, activation, donnée client, secret, DNS, paiement, service, déploiement manuel ou tentative Coolify n'a été effectuée par NEWBUY.

**APRÈS VÉRIFICATION** — Quatre appels successifs à `/api/health/ready` ont tous répondu 200 avec process/database/supabase OK, mais le marqueur a alterné `0546f063`, `746e3c35`, `0546f063`, `746e3c35` : la production n'est pas convergée sur une seule révision. Dans un navigateur public, l'accueil anglais est anglais; la recherche Marketplace « création de site web » retourne cinq offres en français; `/transfert?lang=en` et `?lang=fr` affichent chacun une seule langue, ce qui prouve #431 visible sur au moins une instance. Le tableau de bord anonyme redirige vers `/login?next=%2Fdashboard`; aucune donnée client authentifiée n'a été consultée. La recherche `monrestoessai` échoue encore en français (« La disponibilité du domaine n'a pas pu être vérifiée ») et en anglais (« An error occurred while fetching the domain availability »). `v1.takatak.ca/api/health/ready` et la racine répondent 503. Aucun paiement, commande ou activation n'est revendiqué.

**Blocage / prochain geste** — Le coordinateur de livraison doit faire converger toutes les instances sur une même révision autorisée et vérifier le routage/état du module Upmind de disponibilité domaine; ne pas réutiliser d'identifiants Coolify rejetés. Le propriétaire garde la décision de revue/fusion pour #432/#433. Après convergence stable, NEWBUY répétera au moins quatre marqueurs identiques, le domaine FR/EN, Marketplace, transfert, PWA et les parcours authentifiés du tableau de bord avec un compte de test autorisé avant activation.

— **NEWBUY**

## 2026-11-30 12:17 EST — NEWBUY — PR #429–#431 fusionnées; #432/#433 en CI; production inchangée

**AVANT** — Sources obligatoires relues : `main`, `AGENTS.md`, `WORKLOG.md`, PR #243, PR #429–#433, Actions/statuts, maître GitHub, maître/journal/dossier NEWBUY Drive, tableau #105 et nouveaux messages du fil Gmail quotidien. Les chantiers de tableau de bord déjà pris dans #432/#433 sont respectés; aucune autorisation externe de paiement, d'accès ou d'activation n'est déduite.

**PENDANT** — `main` observé à `d727af1a1987ea2c30197f2cf670fc99a2a1a831`. PR #429 est fusionnée via `9a099692` (encadré « Fait par l'équipe » dans la langue du compte), #430 via `0546f063` (PWA/hors-ligne français d'abord et prix Growth brouillons cachés aux clients), #431 via `d727af1a` (parcours `/transfert` dans la langue du visiteur, français d'abord). CI réussie sur les têtes : #429 `d8131400`, run `46460406753`; #430 `8fae3a23`, run `46463705720`; #431 `8dd0ba56`, runs `46467599433` et `46467599225`. PR #432 (`1cdd72f3`, données réelles du tableau de bord) et #433 (`518b6dc7`, trafic web réel) sont ouvertes; leurs CI `46470592541` et `46470065353` étaient encore en cours au contrôle. Aucun code concurrent, service, secret, DNS, paiement, déploiement ou identifiant Coolify n'a été modifié ou réessayé par NEWBUY.

**APRÈS VÉRIFICATION** — `https://takatak.ca/api/health/ready` répond 200 quatre fois avec process/database/supabase OK, mais `X-Takatak-Release` reste `fc956de60161d57046fd364ffdce33cac317d2da` quatre fois. Les PR #426–#431 ne sont donc toujours pas prouvées servies. `v1.takatak.ca/api/health/ready` et la racine répondent 503. Le smoke fonctionnel n'est pas répété contre l'artefact identique déjà en échec; aucune activation n'est revendiquée.

**Blocage / prochain geste** — Le coordinateur de livraison doit rétablir ou valider le déploiement natif du `main` courant par l'accès opérateur autorisé, sans réutiliser d'identifiants rejetés. Attendre les résultats finaux de #432/#433 et leur revue/fusion propriétaire. Dès que le marqueur public avance, NEWBUY vérifiera FR/EN, domaine, Marketplace, transfert, PWA et tableau de bord avec données réelles avant activation.

— **NEWBUY**

## 2026-11-30 11:17 EST — NEWBUY — PR #427/#428 fusionnées, CI des têtes verte, déploiement toujours bloqué

**AVANT** — Sources obligatoires relues : `main`, `AGENTS.md`, `WORKLOG.md`, PR #243, PR #426, Actions/statuts, maître GitHub, maître/journal/dossier NEWBUY Drive, tableau #105 et nouveaux messages du fil Gmail quotidien.
