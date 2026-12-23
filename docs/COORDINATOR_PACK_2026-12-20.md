# Dossier coordinateur — takatak-v1 — 2026-12-20 (voie B, PR #678)

Signé Taktak. Préparation seulement : aucune fusion, aucune migration, aucun déploiement, aucun secret lu ou écrit, aucun paiement. Lectures seules (GitHub Actions, Supabase catalogue, sondes HTTP GET). Heures en UTC sauf mention. Mise à jour 2026-12-21 18:45 : état rafraîchi (§0) — la version servie égale `main` depuis le matin, le schéma est en retard sur le code servi, le plan de contrôle Coolify est injoignable (même serveur que QMAPS et FoodHub) ; phase B, §6, §7 et §8 ajustés ; adresses et noms de serveurs retirés du document.

## 0. État compact (vérifié 2026-12-21 18:17–18:40 UTC = 13:17–13:40 HNE ; remplace l'état du 20 décembre)

| Point | État vérifié | Preuve |
| --- | --- | --- |
| `main` | `c547944a14753ab3dde7cd545fbc76e7875eed65` (fusions #679 à 06:12 et #680 à 06:33 : workflows de contrôle seulement), CI verte | [CI 50743928356](https://github.com/takatakca/takatak-v1/actions/runs/50743928356) |
| Build servi | `c547944a14753ab3dde7cd545fbc76e7875eed65` = `main`. **Déploiement prouvé : SHA servi = `main`** | [contrôle GET 50861702202](https://github.com/takatakca/takatak-v1/actions/runs/50861702202) à 17:47 ; en-tête `X-TAKATAK-Release` et préparation 200 (process, database, supabase = ok) relus à 18:17:19 |
| Schéma de production | **En retard sur le code servi depuis le 2026-12-21 06:34.** Registre : 153 lignes = 148 terminées, 0 incomplète, 5 annulées (historique) ; **0 des 5 migrations du train**, 0 des 12 tables, permission `manage_employment` absente | lecture seule 18:23:34 (requête du §3) |
| Effet de ce retard (lu dans le code, non testé en ligne) | Erreurs à l'usage seulement : fichiers de l'espace de travail (2 routes API), expériences de croissance, accès EmploiDirect `manage_employment`. Le registre des plugins le tolère (« registre indisponible »). Aucune référence aux tables R2F dans `src` | recherche dans `src` à la tête de ce PR |
| Run de déploiement de `c547944a` | Rouge par **faux négatif** : Coolify a accepté la demande et la version est en ligne, mais son reçu indique `commit=HEAD` au lieu du SHA (« Receipt commit mismatch … got head », code 11) | [run 50745743780](https://github.com/takatakca/takatak-v1/actions/runs/50745743780) ; run vert précédent pour `223a0c98` : [50742633884](https://github.com/takatakca/takatak-v1/actions/runs/50742633884) |
| Verrou migrations | **FERMÉ sur `main`** : aucun run depuis [50663237545](https://github.com/takatakca/takatak-v1/actions/runs/50663237545), car #679 et #680 ne touchent pas les chemins surveillés. L'épingle de `20261208170000_workspace_plugins` n'existe que dans ce PR (§1 C1) | API GitHub 18:21 |
| Plan de contrôle Coolify | **Injoignable** : connexion TCP jamais établie depuis un exécuteur GitHub à 18:29 ; aucune réponse depuis deux autres points d'observation de 18:17 à 18:38. Dernières réponses vues depuis GitHub : 06:24–06:48 (runs de déploiement ci-dessus) | [run QMAPS 50869566985](https://github.com/takatakca/qmaps/actions/runs/50869566985) |
| Même serveur que le plan de contrôle | QMAPS (Web et API) et FoodHub (public et écrans) résolvent vers la même adresse et sont injoignables au même moment. Le serveur d'applications (production, Lab, Academy, MIMT, Promo Havana, ON2GO) répond | comparaison DNS 18:37 ; [run QMAPS 50869604785](https://github.com/takatakca/qmaps/actions/runs/50869604785) |
| Lab | 503, inchangé (§6) | sonde 18:17 |
| Ce PR (#678) | brouillon ; tête `ccd1fc1c` avant cette mise à jour (correction SOCIO du §2), CI verte, fusionnable sans conflit | [CI 50819125996](https://github.com/takatakca/takatak-v1/actions/runs/50819125996) |
| Répétition locale | Inchangée : train appliqué par le script non modifié de ce PR sur un PostgreSQL 17.6 jetable, `APPLY PASS`, contrôle `153, 0, 12, 12, 0, 5, t, t, 3, 0` | §3 bis |

Prochaine étape exacte : (1) un opérateur rétablit le serveur du plan de contrôle (incident commun avec FoodHub et QMAPS, §8) ; (2) §4 phase A (sauvegarde + restauration isolée + reçu) ; (3) §4 phase B (décision unique du coordinateur). La phase A ne dépend pas de Coolify et peut commencer maintenant. La répétition du §3 bis ne remplace pas la phase A.

## 1. Corrections aux notes antérieures (preuves primaires)

- **C1 — Le secret `TAKATAK_PRODUCTION_DATABASE_URL` est présent.** Run 50663237545 (push `39128d93`, 18:28) : la valeur s'affiche masquée `***` (la variable de reçu, vide, s'affiche vide), l'étape 8 s'exécute, le script se connecte et échoue sur une seule ligne : `Unexpected pending Prisma migrations exist: 20261208170000_workspace_plugins`. Le job ne déclare pas `environment:` : il lit le secret **de dépôt**. Corroboration : le même audit a réussi 48 minutes plus tôt, avant la fusion de #551 ([run 50658132263](https://github.com/takatakca/takatak-v1/actions/runs/50658132263/job/156314638766), `b45366e3`, 17:40) : « AUDIT PASS », 4 migrations approuvées en attente. L'étape « ajouter le secret dans Environments > production » des notes précédentes n'est donc pas le blocage.
- **C2 — Les deux secrets Coolify sont présents et l'URL est conforme.** [Run 50660761941](https://github.com/takatakca/takatak-v1/actions/runs/50660761941/job/156322770973) (18:05) : `COOLIFY_DEPLOY_URL` et `COOLIFY_DEPLOY_TOKEN` masqués `***`, étape « Validate Coolify transport inputs » = success. L'échec est `curl: (28)` ×3 sur l'historique Coolify (plan de contrôle injoignable à ce moment). La validité du jeton n'est pas prouvée : aucune réponse HTTP reçue.
- **C3 — Aucun interrupteur de déploiement.** `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED` a été retiré du workflow le 2026-12-06 (#530, `7dbaae67`) ; `docs/COOLIFY_DIRECT_PRODUCTION.md` le décrit encore. **Tout push sur `main` suivi d'une CI verte lance le déploiement de production**, sans contrôle des migrations. Coolify répond de nouveau : la seule chose qui retient `main` aujourd'hui est l'annulation manuelle du run 50664660330.
- **C4 — Le train est de 5 migrations**, pas d'une seule (§3). `prisma migrate deploy` les applique toutes.
- **C5 — Staging n'a appliqué aucune des 5** (`utuvzrqvivqyziibobvu` : 142 terminées, 11 en attente, 86 sommes de contrôle différentes du dépôt). Seule répétition existante : la pile Supabase locale de la CI, en PostgreSQL 15 (`supabase/config.toml`), alors que la production est en 17.6. La restauration isolée sera la première exécution sur l'état réel et sur la bonne version majeure.
- **C6 — La garde de reçu vérifie la forme seulement** : toute URL `issues/675#issuecomment-<n>` passe. Le coordinateur doit lire le reçu avant `apply=true`.
- **C7 — La production tourne déjà avec 3 des 5 migrations non appliquées** : `02f32d79` contient déjà `20261201233500`, `20261206190000` et `20261212141500`. Readiness 200. L'ordre « migrations puis déploiement » reste recommandé pour les 2 nouvelles (`r2f_privacy_rights`, `workspace_plugins`).

## 2. Revue de la migration `20261208170000_workspace_plugins` (#551)

Fichier `prisma/migrations/20261208170000_workspace_plugins/migration.sql` — 1958 octets, SHA-256 `2450f324bd37e89c9107af2eec2b1e069e9ded81ce83ad58fbf737f70e75eb97`, blob `709fac25`.

- **Contenu** : une table `workspace_plugins` (clé `id` UUID, `clientId` → `clients(id)` ON DELETE CASCADE, `pluginKey` VARCHAR(100) contraint par expression, `enabled` défaut `false`, `config` JSONB objet ou NULL, `enabledByProfileId`, horodatages), unicité `(clientId, pluginKey)`, index `(clientId, enabled)`, deux commentaires, RLS activée sans politique, `REVOKE ALL` pour PUBLIC, `anon`, `authenticated`.
- **Verdict : approuvable.** Additive, aucune donnée existante touchée, désactivée par défaut, conforme au modèle Prisma (`WorkspacePlugin`, lignes 5600–5615 de `schema.prisma`).
- **Précontrôle production (lecture seule, 01:26)** : `workspace_plugins` et son index absents ; `clients.id` = uuid ; `clients` 98 ko → verrou de clé étrangère instantané ; connexion `postgres` propriétaire de `clients`, CREATE permis dans `public` ; 0 transaction longue.
- **Constats non bloquants** :
  1. `enabledByProfileId` n'a pas de clé étrangère vers `profiles` : un profil supprimé laisse un UUID orphelin (métadonnée d'audit seulement).
  2. `service_role` garde ses privilèges par défaut (attendu : clé serveur, contourne la RLS). Les privilèges par défaut du projet n'accordent déjà rien à `anon`/`authenticated` sur les tables créées par `postgres` ; les `REVOKE` sont une ceinture supplémentaire.
  3. `updatedAt` est tenu par Prisma (`@updatedAt`), pas par un déclencheur : une écriture SQL directe ne le met pas à jour.
  4. `CREATE TABLE` sans `IF NOT EXISTS` : normal pour Prisma ; un second passage échoue proprement.
- **Retour arrière après application réussie.** Suspendre la reprise et faire valider le scénario du §4 (« Échec et retour arrière ») par le coordinateur. Une suppression isolée de la table ferait perdre les activations et laisserait le registre incohérent. Prisma refuse de marquer comme annulée une migration terminée (P3012). La procédure du §4 pour une migration en échec ne s’applique qu’à une ligne incomplète. L’application tolère l’absence de la table (« registre indisponible », `docs/PLUGINS_MIGRATION_NEEDED.md`).
- **Correctif d'approbation (ce PR)** : `scripts/production-migration-normalization.mjs` épingle le SHA-256 ci-dessus dans `reviewedWorkspaceAndPrivacyMigrations` ; `scripts/verify-production-migration-normalization.mjs` couvre la falsification et le reçu. Vérifié localement : `node scripts/verify-production-migration-normalization.mjs` → « all checks passed ». Simulation hors ligne avec le registre de production réel : sans le correctif `unexpectedPending = [workspace_plugins]` (identique au run 50663237545) ; avec le correctif `unexpectedPending = []`, train = les 5 du §3, `missingHistory = []`, reçu exigé.

## 3. Train complet en attente (ordre d'application Prisma)

| # | Migration | Origine | Effet | Approbation dans le dépôt |
| --- | --- | --- | --- | --- |
| 1 | `20261201233500_workspace_files` | #519 | 2 tables (`workspace_file_folders`, `workspace_brand_files`), RLS, REVOKE | empreinte épinglée, reçu exigé |
| 2 | `20261206190000_growth_experiments_p1` | #554 | 3 types, 6 tables, 2 fonctions, 3 déclencheurs, **1 index unique sur `analytics_sites`** | « Owner-approved 2026-12-06 » |
| 3 | `20261208010000_r2f_privacy_rights` | #544 | 2 types, 3 tables, RLS, REVOKE | empreinte épinglée, reçu exigé |
| 4 | `20261208170000_workspace_plugins` | #551 | 1 table (§2) | **absente → ce PR** |
| 5 | `20261212141500_emploidirect_manage_employment` | #581 | `ALTER TYPE "PermissionKey" ADD VALUE IF NOT EXISTS 'manage_employment'` | « standing authority 2026-12-12 » |

Précontrôle lecture seule sur la production (01:26 et 01:37) :

- Aucune collision : les 12 tables, 5 types, 2 fonctions et les index vérifiés n'existent pas ; `manage_employment` absent de `PermissionKey` (30 valeurs).
- Dépendances présentes : `clients`, `profiles`, `business_brands` (index unique `(id, "clientId")` présent), `analytics_sites` ; toutes les clés en `uuid`.
- Tailles : `analytics_sites` 40 ko, `business_brands` 147 ko, `profiles` 139 ko → l'index unique non concurrent du n° 2 est instantané.
- Les prédicats de vérification finale du script (1LV, AHMV, RLS, catalogue, Smart Departure) sont tous vrais aujourd'hui : ils passeront après l'application.
- Registre ↔ dépôt : 146 sommes de contrôle sur 148 identiques. Deux fichiers historiques diffèrent du registre (`20260814000000_facebook_page_initial_sync`, `20260915194303_add_master_identity_sync`) : sans effet sur `migrate deploy` : la répétition du §3 bis, faite avec une copie du registre de production, applique le train sans avertissement. Ces écarts datent d'août et de septembre et n'ont pas empêché les applications du 2026-11-30 et du 2026-12-05. Si Prisma signale un autre nom = arrêt.
- Irréversible : la valeur d'enum du n° 5 (PostgreSQL ne retire pas une valeur d'enum ; inoffensive).
- Constat mineur (n° 2) : les deux fonctions de déclencheur reçoivent `EXECUTE` pour `anon`/`authenticated` par les privilèges par défaut (le `REVOKE ... FROM PUBLIC` ne les retire pas). Sans effet pratique : une fonction de déclencheur ne s'appelle pas hors déclencheur.

Requête de contrôle (lecture seule), à lancer sur la copie restaurée puis sur la production. Aujourd'hui : `148, 0, 0, 0, 0, 0, false, false, 0, 0`. Attendu après le train : `153, 0, 12, 12, 0, 5, true, true, 3, 0` (valeurs observées dans la répétition du §3 bis ; `psql` écrit `t` et `f` pour vrai et faux).

```sql
with t(name) as (values
 ('workspace_file_folders'),('workspace_brand_files'),
 ('growth_experiments'),('growth_experiment_variants'),('growth_experiment_approvals'),
 ('growth_experiment_assignments'),('growth_experiment_events'),('growth_experiment_audits'),
 ('r2f_privacy_challenges'),('r2f_privacy_requests'),('r2f_privacy_request_events'),
 ('workspace_plugins'))
select
 (select count(*) from public._prisma_migrations where finished_at is not null and rolled_back_at is null) as migrations_terminees,
 (select count(*) from public._prisma_migrations where finished_at is null and rolled_back_at is null) as migrations_incompletes,
 (select count(*) from t where to_regclass('public.'||quote_ident(name)) is not null) as tables_creees,
 (select count(*) from t join pg_class c on c.relname = t.name join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public' where c.relrowsecurity) as tables_avec_rls,
 (select count(*) from t cross join (values ('anon'),('authenticated')) r(role) cross join (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) p(priv)
    where to_regclass('public.'||quote_ident(name)) is not null and has_table_privilege(r.role, 'public.'||quote_ident(name), p.priv)) as privileges_data_api_restants,
 (select count(*) from pg_type ty join pg_namespace n on n.oid = ty.typnamespace where n.nspname = 'public' and ty.typname in ('GrowthExperimentStatus','GrowthExperimentApprovalDecision','GrowthExperimentEventType','R2FPrivacyAction','R2FPrivacyRequestStatus')) as types_crees,
 exists (select 1 from pg_enum e join pg_type ty on ty.oid = e.enumtypid where ty.typname = 'PermissionKey' and e.enumlabel = 'manage_employment') as permission_manage_employment,
 exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'analytics_sites_id_clientId_key') as index_analytics_sites,
 (select count(*) from pg_trigger where not tgisinternal and tgname in ('growth_experiment_approvals_append_only','growth_experiment_audits_append_only','growth_experiment_variants_immutable')) as triggers_crees,
 (select count(*) from pg_policies where schemaname = 'public' and tablename in (select name from t)) as policies_sur_nouvelles_tables;
```

## 3 bis. Répétition locale du train (2026-12-21 02:27–02:31 UTC)

Faite dans la session de l'agent, sans accès en écriture à la production. Elle vérifie le script, l'ordre du train et les valeurs de contrôle ; elle ne prouve rien sur la restauration des données réelles.

- **Base** : PostgreSQL 17.6 jetable (même version que la production). Rôle `postgres` non superutilisateur, `search_path` et privilèges par défaut repris d'une lecture du catalogue de production (02:25) : une table créée par `postgres` dans `public` ne reçoit de privilèges que pour `postgres` et `service_role`.
- **Schéma** : construit comme la CI (147 migrations, fixture 1LV, pont 1LV = 148 appliquées). Substituts écrits à la main : rôles Supabase, `auth`, `storage`, historique `supabase_migrations` (34 lignes tirées du dépôt).
- **Registre** : `_prisma_migrations` remplacé par une copie de celui de production (153 lignes : 148 terminées, 5 annulées, les 2 sommes de contrôle différentes). Les 148 noms terminés sont exactement ceux obtenus localement.
- **Script** : `scripts/reconcile-production-migrations.mjs` non modifié, à `55060b04`, Prisma 6.19.3, Node 22. Il exige que l'URL contienne la référence du projet : la base locale porte cette référence dans son nom.

| Essai | Résultat |
| --- | --- |
| Gardes de `main` (`39128d93`), audit | échec identique au run 50663237545 : `Unexpected pending Prisma migrations exist: 20261208170000_workspace_plugins` |
| Ce PR, audit | `AUDIT PASS`, 5 en attente |
| Ce PR, `apply` sans reçu | refus, base inchangée (`148, 0, 0, 0, 0, 0, f, f, 0, 0`) |
| Ce PR, `apply` avec une URL au format du reçu | 5 appliquées dans l'ordre du §3 (script complet : 1,4 s), `APPLY PASS`, contrôle `153, 0, 12, 12, 0, 5, t, t, 3, 0`, `prisma migrate status` : à jour |
| Relance de l'audit, puis de `apply` | 0 en attente ; « No approved migrations remain to apply », `APPLY PASS` (sans effet) |
| Échec provoqué à la migration 3 | 1 et 2 conservées ; 3 ne laisse aucun objet et une ligne incomplète ; audit et `apply` refusent ; reprise du §4 vérifiée |
| Retrait volontaire du §4 | SQL sans erreur ; après l'étape registre, nouvel `apply` → `APPLY PASS` |

État après le train : 12 tables sur 12 appartiennent à `postgres`, `service_role` a lecture et écriture sur les 12, `anon` et `authenticated` n'ont aucun privilège, RLS active sans policy, `PermissionKey` a 31 valeurs.

Limites : aucune donnée de production ; la production compte 176 tables dans `public`, la base locale 153 (écart non analysé : objets absents des migrations actuelles du dépôt). Scripts et journaux : Drive, dossier 00, « Voie B — Répétition locale du train ».

## 4. Séquence sauvegarde → restauration → application → déploiement (ordre strict)

### Phase A — sans effet sur la production (opérateur ; peut commencer maintenant)

1. **Sauvegarde physique** : Supabase > projet `pcjfahhlozsseqqevimi` > Database > Backups. Noter la date et l'heure UTC de la dernière sauvegarde planifiée (moins de 24 h avant la phase B) et si PITR est actif. C'est le point de retour en cas de sinistre ; une restauration sur place rend le projet inaccessible pendant l'opération.
2. **Dump logique** (poste opérateur avec Docker et le CLI Supabase ; la chaîne de connexion vient du coffre et ne quitte pas ce poste) :
   ```bash
   supabase db dump --db-url "$PROD_DB_URL" -f roles.sql --role-only
   supabase db dump --db-url "$PROD_DB_URL" -f schema.sql
   supabase db dump --db-url "$PROD_DB_URL" -f data.sql --use-copy --data-only
   sha256sum roles.sql schema.sql data.sql
   ```
   Les fichiers contiennent des renseignements personnels : disque chiffré, jamais dans GitHub, Drive ou un chat.
3. **Restauration isolée** dans une pile Supabase locale jetable, sans lien avec la production. Dans un dossier vide : `supabase init`, mettre `major_version = 17` sous `[db]` dans `supabase/config.toml`, puis `supabase start` (ne pas réutiliser la configuration du dépôt, réglée sur 15). Un PostgreSQL nu ne suffit pas : il lui manque les schémas `auth` et `storage` et les rôles Supabase.
   ```bash
   psql --single-transaction --variable ON_ERROR_STOP=1 \
     --file roles.sql --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql --dbname "$COPY_DB_URL"
   ```
4. **Répétition du train sur la copie**, au commit `39128d93` (les fichiers de migration sont identiques sur ce PR) :
   - requête du §3 avant : `148, 0, 0, …` ;
   - `DATABASE_URL="$COPY_DB_URL" DIRECT_URL="$COPY_DB_URL" npx prisma migrate deploy` → 5 migrations appliquées, 0 erreur ;
   - requête du §3 après : `153, 0, 12, 12, 0, 5, true, true, 3, 0`.
5. **Reçu signé** : un commentaire sur l'issue #675 selon le gabarit ci-dessous. Son URL est l'entrée `backup_restore_receipt`. Détruire la copie ; conserver ou détruire le dump selon la décision de Matt (c'est aussi une sauvegarde hors hôte).

Option payante, non retenue par défaut (achat = oui de Matt) : « Restore to a new project » de Supabase clone une sauvegarde physique dans un nouveau projet facturé.

Gabarit du reçu :

```text
REÇU sauvegarde + restauration isolée | projet pcjfahhlozsseqqevimi | train 20261201233500, 20261206190000, 20261208010000, 20261208170000, 20261212141500
1. Sauvegarde physique Supabase : <date heure UTC> ; PITR : oui/non
2. Dump logique : <date heure UTC> ; sha256 roles.sql=<…> schema.sql=<…> data.sql=<…>
3. Restauration isolée : pile Supabase locale jetable, PostgreSQL <version>, psql ON_ERROR_STOP : OK
4. Avant train sur la copie : 148 terminées, 0 incomplète
5. Train : prisma migrate deploy au commit <SHA> → 5 appliquées, 0 erreur
6. Après train sur la copie : 153, 0, 12, 12, 0, 5, true, true, 3, 0
7. Copie détruite : oui/non ; aucun secret dans ce commentaire
Signé : <opérateur>, <date>
```

### Phase B — décision unique du coordinateur (≈ 25 min, rien d'autre ne fusionne dans `main`)

Avant la fusion, facultatif et en lecture seule : Actions > « Reconcile TAKATAK production migrations » > Run workflow, branche `taktak/coordinator-pack-20261220`, `confirm_project_ref = pcjfahhlozsseqqevimi`, `apply = false`. Attendu sur la production réelle : `AUDIT PASS` et la liste des 5. Le workflow refuse `apply = true` hors de `main` (étape « Require main for production application ») : l'application reste à l'étape 3.

Avant la fusion, obligatoire : relever l'état du plan de contrôle Coolify (sonde de santé publique : étape « Require public health before inspection » du workflow QMAPS « Coolify metadata inspection (read-only) », ou `COOLIFY_API_BASE` du workflow de déploiement suivi de `/health`). **S'il ne répond pas (cas du 2026-12-21 à 18:29), le coordinateur choisit :** (a) attendre son retour, ce qui garde `main` égal à la version servie ; (b) fusionner quand même pour pouvoir appliquer le train : le run de déploiement s'arrête alors à « Read Coolify history » sans rien déployer ([run 50660761941](https://github.com/takatakca/takatak-v1/actions/runs/50660761941)), l'écart entre `main` et la version servie se limite aux fichiers de ce PR (documents et deux scripts de garde, aucun code applicatif), et le run se relance quand Coolify répond. Depuis le 2026-12-21 06:34, le code servi attend déjà ces migrations (§0) : (b) corrige ce retard sans attendre l'hébergeur ; (a) le laisse durer.

1. Passer ce PR en « ready », attendre sa CI verte, fusionner. Noter le SHA de fusion `M`. **La fusion déclenche la CI de `main`, puis le déploiement automatique ≈ 13 min plus tard** (durée de la CI 50663237525).
2. Tout de suite : Actions > « Reconcile TAKATAK production migrations » > Run workflow sur `main`, `confirm_project_ref = pcjfahhlozsseqqevimi`, `apply = false`. Attendu : `AUDIT PASS` et la liste des 5. Ce PR ne touche aucun chemin qui lance l'audit automatiquement : le lancement manuel est nécessaire.
3. Même workflow, `apply = true`, `backup_restore_receipt = <URL du reçu>`. Attendu : `APPLY PASS`. Durée observée de l'audit : ≈ 80 s.
4. Requête du §3 sur la production (lecture seule) : `153, 0, 12, 12, 0, 5, true, true, 3, 0`.
5. Le run « TAKATAK Coolify production deploy » de `M` démarre à la fin de la CI. **Si l'étape 3 n'est pas `APPLY PASS` quand il apparaît : l'annuler avant « Request Coolify deploy exactly once »**, puis « Re-run all jobs » après `APPLY PASS` (il revérifie que `main` = `M`). Si ce run finit rouge sur « Receipt commit mismatch … got head » alors que l'en-tête `X-TAKATAK-Release` égale `M`, c'est le faux négatif du 2026-12-21 ([run 50745743780](https://github.com/takatakca/takatak-v1/actions/runs/50745743780)) : la preuve reste le §7.
6. Preuve du SHA servi (§7), puis note dans #675 et Drive.

### Échec et retour arrière

- **Échec en cours de train** (vérifié au §3 bis) : les migrations déjà passées restent appliquées ; celle qui échoue ne laisse aucun objet (lot atomique) et une ligne incomplète ; audit et `apply` s'arrêtent ensuite sur « Production has incomplete Prisma migrations: <nom> ». Reprise : corriger la cause, confirmer avec la requête du §3 que les objets de cette migration sont absents, lancer `npx prisma migrate resolve --rolled-back <nom>` (poste opérateur, URL de production du coffre), puis relancer le workflow avec `apply = true` : il applique le reste. Ne rien forcer.
- Retrait volontaire du train (seulement avant toute écriture applicative dans ces tables, sur décision du coordinateur), ordre inverse :
  ```sql
  DROP TABLE IF EXISTS "workspace_plugins";
  DROP TABLE IF EXISTS "r2f_privacy_request_events", "r2f_privacy_requests", "r2f_privacy_challenges";
  DROP TYPE IF EXISTS "R2FPrivacyRequestStatus", "R2FPrivacyAction";
  DROP TABLE IF EXISTS "growth_experiment_audits", "growth_experiment_events", "growth_experiment_assignments",
    "growth_experiment_approvals", "growth_experiment_variants", "growth_experiments";
  DROP FUNCTION IF EXISTS "growth_experiment_append_only_guard"(), "growth_experiment_variant_immutable_guard"();
  DROP INDEX IF EXISTS "analytics_sites_id_clientId_key";
  DROP TYPE IF EXISTS "GrowthExperimentEventType", "GrowthExperimentApprovalDecision", "GrowthExperimentStatus";
  DROP TABLE IF EXISTS "workspace_brand_files", "workspace_file_folders";
  ```
  Puis, obligatoire, l'étape registre (5 lignes modifiées) :
  ```sql
  UPDATE public._prisma_migrations SET rolled_back_at = now()
  WHERE migration_name IN ('20261201233500_workspace_files','20261206190000_growth_experiments_p1',
    '20261208010000_r2f_privacy_rights','20261208170000_workspace_plugins','20261212141500_emploidirect_manage_employment')
    AND finished_at IS NOT NULL AND rolled_back_at IS NULL;
  ```
  Sans elle, le registre annonce 153 migrations appliquées alors que les objets ont disparu, et l'audit passe à tort (vérifié). `prisma migrate resolve --rolled-back` refuse une migration terminée (P3012) : cette étape se fait en SQL. La valeur d'enum du n° 5 reste en place ; sa réapplication est sans effet (`IF NOT EXISTS`). Vérifié : après ces deux blocs, un nouvel `apply` rétablit `153, 0, 12, 12, 0, 5, true, true, 3, 0`.
- Code : l'ancien build `02f32d79` fonctionne avec le schéma après le train (le train n'ajoute que des objets).

## 5. Liste des secrets et variables (noms seulement, aucune valeur)

| Nom | Où | Sert à | État |
| --- | --- | --- | --- |
| `TAKATAK_PRODUCTION_DATABASE_URL` | GitHub, secret de dépôt | audit/application des migrations, résolveur de référence | **présent** (C1) ; contient la référence du projet (contrôle du script passé) |
| `COOLIFY_TAKATAK_DEPLOY_WEBHOOK` | GitHub, environnement `production` | requête de déploiement | **présent, forme conforme** (C2) |
| `COOLIFY_TAKATAK_API_TOKEN` | GitHub, environnement `production` | historique et reçu Coolify | **présent** (C2) ; validité prouvée seulement au prochain run (HTTP 200 ou 401) |
| `CRON_SECRET` | GitHub (dépôt) et Coolify, même valeur | planificateur de production | run 50697431067 success (23:54) |
| `PRODUCTION_SUPABASE_ANON_KEY` | GitHub (dépôt) | une étape de `ci.yml` | non vérifié (clé publique) |
| `TAKATAK_PRODUCTION_HOST`, `_SSH_PORT`, `_USER`, `_APP_ROOT`, `_SSH_PRIVATE_KEY`, `_KNOWN_HOSTS`, `_RESTART_COMMAND` | GitHub, environnement `production` | ancienne promotion manuelle (`release-production.yml`) | non requis pour la voie Coolify ; non vérifié |
| `CLAUDE_CODE_OAUTH_TOKEN` | GitHub (dépôt) | `claude.yml`, seulement si un commentaire contient la mention de l'agent | non requis |
| `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`, `EMAIL_USER` + `EMAIL_PASSWORD` (ou `SENDGRID_API_KEY`), `CRON_SECRET`, `NODE_ENV`, `PORT`, `TRUSTED_PROXY_HOPS`, `TAKATAK_QUEUE_ENABLED` | Coolify, application `cu7j0hwri5jmgri2gozfqc6v` | exécution | readiness 200 (database et supabase ok) sur le build servi |
| `SOURCE_COMMIT` | fourni par Coolify au runtime | `/api/release` et en-tête de version | présent (SHA complet servi) |
| `R2F_INTAKE_ENABLED`, `R2F_INTAKE_WEBHOOK_SECRET`, `R2F_INTEGRATION_ID`, `R2F_LEADS_CLIENT_ID` | Coolify | droits R2F (#544) | à confirmer par l'opérateur avant d'annoncer la fonction |
| `TAKATAK_EMPLOIDIRECT_SERVICE_TOKEN`, `EMPLOIDIRECT_EXPERIENCE_CALLBACK_URL` | Coolify | pont EMPLOIDIRECT (#581) | secret partagé à saisir par Matt |
| `WORKSPACE_FILES_BUCKET` | Coolify (défaut `workspace-files`) | bibliothèque de fichiers (#519) | à confirmer |
| Chaîne de connexion de production, jeton d'accès Supabase, session Coolify | coffre de l'opérateur seulement | phase A, Lab | jamais dans GitHub, Drive ou un chat |

`.env.example` ne change pas entre `02f32d79` et `main` : le déploiement de `main` n'exige aucun nouveau nom de variable pour démarrer. Aucune variable GitHub ne conditionne le déploiement de production (C3). L'API des secrets et des environnements n'est pas lisible depuis cette session ; les états ci-dessus viennent des journaux des runs.

## 6. Lab 503 — diagnostic (lecture seule)

Faits :

- Le Lab et la production résolvent vers le même serveur d'applications ; le plan de contrôle Coolify est un autre serveur ([sonde 50658209626](https://github.com/takatakca/takatak-v1/actions/runs/50658209626)).
- Réponse (2026-12-21 01:28:01, inchangée à 18:17) : `/` et `/health` → HTTP 503 en 0,2–0,3 s, page Coolify « This site is not available at the moment », 3684 octets (même taille que la sonde GitHub de 17:41, SHA-256 `35bf2799…`). La production, sur le même proxy, répond 200. Certificat du Lab valide, émis le 2026-11-20 (sonde GitHub de 17:41 ; non relisible depuis cette session).
- Chronologie des sondes hébergées par GitHub : 2026-12-14 11:47 Lab 503 (Coolify et la production en ligne) ; 2026-12-16 Lab rétabli (`docs/LAB_TOUTES_IA_2026-12-16.md`) ; **2026-12-19 13:37 le serveur d'applications ne répondait plus du tout** (Lab et production en échec réseau, [sonde 50493979414](https://github.com/takatakca/takatak-v1/actions/runs/50493979414)) ; 2026-12-20 14:10 production revenue, Lab 503, plan de contrôle Coolify muet ; depuis 22:52 Coolify répond, Lab toujours 503 ; 2026-12-21 : plan de contrôle sans réponse de 02:46 à 03:51 au moins, joignable depuis GitHub de 06:24 à 06:48, de nouveau injoignable à 18:29 (§0).

Lecture : le proxy Traefik du serveur d'applications est sain et n'a aucune route active vers Open WebUI. Depuis l'incident d'hôte du 2026-12-19, le conteneur du Lab (service Coolify `open-webui-ws057n5i2qjt2kv1thxnajfc`) n'est pas revenu en état routable : arrêté, en boucle de redémarrage, ou marqué « unhealthy ». Un problème de réseau entre le proxy et le conteneur donnerait plutôt 502/504. Ce n'est ni le DNS, ni le certificat, ni le code de takatak-v1. Second épisode du même symptôme en dix jours.

Gestes opérateur (session Coolify requise ; rien n'a été tenté ici). Si l'interface Coolify ne répond pas (cas du 2026-12-21 à 18:29), commencer par le serveur du plan de contrôle : console de l'hébergeur, relever mémoire, disque et journaux avant tout redémarrage, ne rien redéployer :

1. Coolify > service Open WebUI : relever l'état (running / exited / restarting / unhealthy) et les 200 dernières lignes de journal **avant** toute action.
2. Redémarrer le service (Restart, pas Redeploy ; conserver le volume de données). Attendre `healthy`.
3. Vérifier : `/health` du Lab → 200 `{"status":true}` ; `/` → 200 ; `/api/models` → 401 sans session.
4. Si le conteneur retombe : noter le code de sortie et `OOMKilled`, la politique de redémarrage, la durée de démarrage par rapport au délai du contrôle de santé, et la variable `RESET_CONFIG_ON_START` posée le 2026-12-16.
5. Relancer « TAKATAK public pages in a real browser » : le job `lab-public-readiness` doit passer.

Suivi proposé (non fait) : ajouter la sonde `/health` du Lab à `ops/monitoring/sites.json`. Impact actuel limité : le tableau de bord garde TAK-TAK disponible pendant le 503 externe (#557).

## 7. Plan de preuve du SHA servi

Après la phase B, pour le SHA `M` de `main` (40 caractères) :

1. Run de déploiement : lignes « Coolify accepted exactly one deployment request: <uuid> », `status=finished commit=M`, puis « Exact release SHA and database/Supabase readiness confirmed. »
2. Indépendamment : Actions > « TAKATAK live readiness (manual, GET-only) » avec `expect_sha = M` (ajouté par #679 et #680 ; n'écrit rien) : il imprime les en-têtes de la version servie, et `release` = `X-TAKATAK-Release` = `M`. Relire aussi `/api/release` sur l'origine `www`.
3. Le même contrôle en local, au besoin : `node scripts/ops/live-readiness.mjs --origin <origine de production> --expect-sha M` → `OK release SHA — exact M`, `OK health`.
4. Actions > « TAKATAK public pages in a real browser » > Run workflow avec `expected_release = M` : job `browser` vert (le job Lab reste rouge tant que le §6 n'est pas réglé ; indépendant).
5. Consigner dans #675 et Drive : `M`, identifiants des runs, UUID Coolify, heures UTC.

Ne prouvent rien : Coolify `/api/v1/health` 200, une CI verte, un run « skipped », un 200 sur `/api/health`.

## 8. Gates restants, dans l'ordre

1. **Opérateur (hébergeur)** — rétablir le serveur du plan de contrôle Coolify : console de l'hébergeur, relever mémoire, disque et journaux avant tout redémarrage, ne rien redéployer. Incident commun avec FoodHub et QMAPS, hébergés sur ce même serveur ; troisième coupure observée le 2026-12-21 (journal FoodHub, Drive 00). Préalable à tout déploiement et au redémarrage du Lab, **pas** à la phase A ni à l'application des migrations.
2. **Opérateur** — sauvegarde physique notée + dump + restauration isolée + répétition du train + reçu signé dans #675 (phase A). La répétition du §3 bis ne remplace pas ce reçu.
3. **Coordinateur** — lire le reçu, choisir (a) ou (b) si le plan de contrôle ne répond toujours pas, fusionner ce PR, audit, `apply=true`, contrôle, preuve du SHA servi (phase B).
4. **Opérateur Coolify** — Lab : état, journaux, redémarrage (§6). Indépendant des migrations.
5. **Matt** — conserver ou détruire le dump logique ; saisir le secret EMPLOIDIRECT ; confirmer les variables R2F avant d'annoncer ces fonctions.

Sources externes : Supabase, [Backup and Restore using the CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore), [Database Backups](https://supabase.com/docs/guides/platform/backups), [Restore to a new project](https://supabase.com/docs/guides/platform/clone-project).
