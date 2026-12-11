# TAKATAK.CA — suivi de relève et revue PR — 2026-12-11 13:38 HNE

Mise à jour documentaire en lecture seule, fondée sur les derniers éléments de GitHub relus dans #522 et sur l'audit des PR. Aucun déploiement, merge, redémarrage, changement de configuration, accès secret, paiement ou envoi externe.

## État LIVE prouvé dans le dernier checkpoint GitHub

Le commentaire #7629639754 (12:55 HNE) rapporte :
- Main et version servie : `d8df45db7059afe4b257b29bb9b797d7f353ed0c`.
- Guardian #48727887752, tentative 4 / job #150181857284, vérifié à 12:54:20 HNE : SUCCESS. `/api/health`, `/api/health/ready`, PostgreSQL et Supabase OK; SHA servi exactement égal à main; TLS, login, dashboard gate, www et intake verts.
- Le planificateur `host_schedule` a réservé les créneaux réguliers sans interruption jusqu'à 12:52 HNE. Les reçus horaires à 09:07, 10:07, 11:07 et 12:07 pour `growth-reviews-sync` et `monthly-reports` sont HTTP 200, `failed=0`, sur le SHA exact `d8df45db...`.
- Smoke Chromium #48462530113, tentative 2 / job #150032448492 : 34 vues publiques FR/EN, HTTP 200. Aucun login ni formulaire soumis.
- Contrôle prix/facturation #48715586316, tentative 2 / job #150032610147 : 8 prix et 4 libellés de forfait concordants.
- CI main #48733752379 SUCCESS; artefact #16495394289 conservé; validation d'artefact production #48735592313 SUCCESS.

**Limite temporelle :** ce checkpoint n'est pas une sonde fraîche à 13:38 HNE. Le lecteur web de cette session n'a pas pu ouvrir `https://takatak.ca`, `/api/health` ni `/api/health/ready`; cette erreur du lecteur ne prouve ni panne ni disponibilité de l'origine. Il faut une nouvelle lecture d'en-tête `X-TAKATAK-Release` et un Guardian sur le SHA réellement servi avant de certifier l'état courant.

## Audit PR et prochaine action sûre

- **#563 — accessibilité publique :** OPEN, non fusionnée; head `1c36688e6a6ed6fc9c85220869b6aee5747465f7`, base `a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1`, `mergeable=false`. CI historique verte sur sa tête, mais base obsolète. Réconcilier avec main en préservant toutes les entrées WORKLOG, sans force-push, puis relancer la CI exacte.
- **#567 — dossier d'incident :** OPEN, non fusionnée; head `6bdc5998645f6ed66cecae4a407cbfc728305af7`, base `d8df45db7059afe4b257b29bb9b797d7f353ed0c`; CI exacte #48812805096 SUCCESS. PR documentaire uniquement. Cette note est un addendum daté, pas un remplacement du WORKLOG ni de la note d'incident.
- **#572 — healthcheck liveness-only :** OPEN, non fusionnée; head `6cd2f1f1f10302b574a58ef69b20f1c06f117940`, base `d8df45db7059afe4b257b29bb9b797d7f353ed0c`; CI #48769271827 SUCCESS et image Coolify #48769271807 SUCCESS. Le script de conteneur appelle désormais `/api/health` et exige `alive: true`; `/api/health/ready` reste fail-closed pour PostgreSQL/Supabase et doit rester la sonde externe de readiness.

### Revue technique non bloquante de #572

1. **Commentaire Dockerfile périmé :** juste au-dessus de HEALTHCHECK, le commentaire dit encore « Fail closed if DB/auth are not configured (unlike public /api/health) ». Il contredit désormais le comportement liveness-only; le corriger pour éviter que l'opérateur pense que Coolify « healthy » garantit la base.
2. **Dépendance au paramètre de diagnostic :** `/api/health` court-circuite les vérifications dépendances en production lorsque `HEALTH_DETAILS_ENABLED` n'est pas `true`. Si ce paramètre est activé, la route exécute encore le ping DB (timeout 2,5 s), mais renvoie toujours `alive: true` même en état dégradé. Le script accepte bien `alive: true`; le risque est surtout une latence inutile, pas un échec DB direct. Le fichier de configuration Coolify consulté ne documente pas ce paramètre : confirmer qu'il reste unset/false, ou à terme fournir un endpoint liveness dédié sans ping DB.
3. **Couverture de test :** les neuf combinaisons de readiness sont testées et le contrat du script est vérifié par assertions de code; le test ne lance pas réellement le script contre un serveur avec DB indisponible. Ajouter un test d'intégration liveness sous panne de dépendance avant de considérer la couverture complète.

La proposition technique est cohérente avec le découplage liveness/readiness et la CI est verte, mais ces éléments ne sont pas une autorisation de merge. Le document `docs/COOLIFY_DIRECT_PRODUCTION.md` rappelle un verrou de release : seul le coordinateur désigné fusionne sur main ou déploie; obtenir sa relève explicite avant toute promotion. Aucun merge ni déploiement n'a été effectué.

## Portes de certification qui restent ouvertes

- **Website Monitoring :** le checkpoint #7629639754 rapporte zéro `domain_assets` avec `monitoringBilling`, zéro avec `monitoringSnapshot`, et zéro abonnement actif/trialing. Le worker indépendant, son snapshot signé, SMTP et watchdog ne sont donc pas certifiés. Prochaine action : identifier le worker autorisé; vérifier les noms de variables uniquement (jamais leurs valeurs); rapprocher un snapshot signé pour un domaine autorisé de l'entrée du dashboard. Ne pas activer de service payant ni envoyer de courriel.
- **Studio :** aucun job `takatakstudio_agent_v1`; ne pas activer de flags pouvant consommer des crédits sans approbation.
- **Parcours authentifié et isolation A/B :** exiger une session client déjà autorisée; aucun OTP ou email ne doit être déclenché dans cette reprise.
- **WorkspacePlugin (#551) :** aucune migration avant preuve de sauvegarde/restauration protégée et rapprochement du registre des migrations.
- **PR #563/#567/#572 :** garder ouvertes jusqu'à réconciliation/revue et décision explicite du coordinateur.

## Sécurité et périmètre

Aucun courriel, achat, paiement, reset, déconnexion, changement DNS, modification de secret, migration, redémarrage, déploiement ou merge. Le projet n'est pas certifié 100 % LIVE tant que les portes d'opérateur ci-dessus ne sont pas levées.

Sources principales :
- https://github.com/takatakca/takatak-v1/issues/522#issuecomment-7629639754
- https://github.com/takatakca/takatak-v1/pull/563
- https://github.com/takatakca/takatak-v1/pull/567
- https://github.com/takatakca/takatak-v1/pull/572
- https://github.com/takatakca/takatak-v1/blob/main/docs/COOLIFY_DIRECT_PRODUCTION.md
