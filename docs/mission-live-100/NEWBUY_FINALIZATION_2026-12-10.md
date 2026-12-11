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
