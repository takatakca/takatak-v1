# TAKATAK — Plan exécutable : dashboard white label CPM / DSP + marketplace
**Date : 2026-12-16 — Taktak. Offre premium 2027. Zéro paiement, zéro courriel, zéro reset, zéro secret exposé dans ce plan.**

## 0. Ce qui existe déjà (vérifié, ne pas dupliquer)
- **takatakca/takatak-v1** contient déjà une fondation publicitaire maison : `src/lib/ads/` (12 fichiers : `ad-server.ts`, `plan-catalog.ts`, `management-service.ts`, `management-validation.ts`, `targeting.ts`, `tracking-token.ts`, `cpc-budget-policy.ts`, `subscription-policy.ts`, `flexs-attribution.ts`, `flexs-auth.ts`, `public-request.ts`, `types.ts`), modèles Prisma `Ads*` (placement, campagne, créatif, événement impression/clic/lead/appel/formulaire/conversion) et migration `20261003194500_takatak_ads_foundation`. Modèles de prix déjà codés : `cpm | cpc | cpl | fixed` ; portées : `single_site | local_network | max_lead_pro`.
- **Marketplace déjà en place** dans takatak-v1 : `src/app/(website)/marketplace/` (page, search, post-project, gigs/[id], category/[slug]) + repo `takatakca/1lv-marketplace-hub`. Inventaire du 2026-12-16 (ordre Matt 08:43) : services 15 routes, catégories marketplace 17, gigs 28 — trop de pages, à regrouper.
- **Audit avis** déjà fusionné (PR #633, /audit live 200 le 2026-12-15) : c'est la porte d'entrée gratuite du funnel.
- **Drive** : recherche plein texte « DSP » = aucun document TAKATAK pertinent (bruit 2023). **Registre** : aucune entrée DSP/CPM/white label. Donc ce plan est le premier, il s'appuie sur le code existant, il ne crée ni nouveau repo ni nouveau dashboard parallèle.
- Règle Matt applicable : dashboard = travail réel sur vraies données, jamais informationnel/pilote ; prix clients intacts, jamais 0 $ public ; visuels du site jamais changés sans oui par item ; cartes côte à côte swipe gauche-droite, jamais empilées.

## 1. L'offre client (ce que le client comprend en 30 secondes)
**« Votre publicité partout sur le web, dans votre dashboard, à votre nom. »**
Le client (PME, resto, franchise, agence locale) achète des **impressions** (CPM = coût pour 1 000 affichages) d'annonces **visuelles** — images et vidéos (Visual Online Ad Display) — diffusées sur des sites/apps/écrans partenaires, ciblées par ville/quartier, langue (FR/EN), intérêts et reciblage de ses visiteurs. Il voit tout dans son dashboard TAKATAK **à ses couleurs et son logo** (white label) : budget, impressions, clics, appels, formulaires, coût par résultat. TAKATAK gère la technique ; le client ne voit jamais le fournisseur DSP derrière.

Trois niveaux d'offre (noms de travail, prix finaux = décision Matt, voir §4) :
- **A — Local** : une marque, une zone (ex. Montréal), display image, rapport mensuel dans le dashboard.
- **B — Réseau** : multi-emplacements/franchises, display + vidéo, reciblage, rapport temps réel, cartes swipe par campagne.
- **C — White label agence** : le client-agence revend sous sa marque (son domaine, son logo), ses propres clients en sous-comptes, marge à lui.

## 2. Dashboard white label — fonctions (sur le dashboard takatak-v1 existant)
Brancher un module **« Publicité »** dans le dashboard existant (dashboard.takatak.ca), pas un produit séparé :
1. **Vue d'ensemble** : cartes swipe gauche-droite côte à côte (règle Matt) — une carte par campagne : visuel de l'annonce, impressions, clics, CTR, CPM moyen, budget consommé/restant, statut.
2. **Créer une campagne en 4 étapes (A-B-C-D)** : A objectif (appels / visites / formulaires) → B zone + langue + audience → C visuel (image/vidéo, formats IAB 300×250, 728×90, 160×600, 320×50, vidéo 15/30 s) → D budget + dates. Brouillon → validation TAKATAK → diffusion.
3. **Rapports** : par jour/campagne/zone, export PDF/CSV aux couleurs du client, lien de partage lecture seule.
4. **White label** : logo, couleurs, nom affiché, domaine/sous-domaine client (CNAME), courriels de rapport à son nom (envoi seulement selon la méthode courriel permanente de Matt).
5. **Sous-comptes** (niveau C) : agence → ses clients, permissions lecture/gestion, facturation séparée par sous-compte.
6. **Alertes** : budget à 80 %, campagne terminée, anomalie CTR — dans le dashboard (pas de courriel automatique sans la méthode Matt).
7. **Connexion audit → campagne** : le score d'audit avis (§5) propose la campagne qui corrige le point faible détecté.

## 3. Fournisseurs DSP possibles (sans paiement aujourd'hui)
Recherche web 2026-12-16 (sources en bas). Aucun compte créé, aucun paiement, aucune inscription faite par ce plan.
| Fournisseur | Modèle rapporté | Pourquoi pour TAKATAK | À vérifier avant tout engagement |
|---|---|---|---|
| **StackAdapt** | Aucun minimum de dépense publié, pas de frais de plateforme séparé (frais dans le CPM), self-serve | Entrée la plus simple, fort au Canada, display/vidéo/CTV/audio | Contrôles white label réels, export rapports/API, inventaire FR Québec |
| **Vizibl** | Meta-DSP white label (accès Trade Desk, Amazon DSP, Beeswax), % du média, sans minimums annoncés | Vrai white label logo/couleurs/domaine, un seul siège multi-DSP | % exact, API, qui détient les données, conditions de sortie |
| **Choozle** | ~99 $/mois rapporté + média (sources secondaires) | Petit budget, interface simple | Si le 99 $ et d'éventuelles attentes de dépense 90 jours sont actuels |
| **Epom** | White label dès ~250 $ (comparatif fournisseur) | Réseaux qui bâtissent leur front-end | Achat média/support/rapports inclus ou non |
| **Basis** | ~1 000 $/mois + média, dépense typique ~10 000 $/mois rapportée | Opérations agence complètes | Probablement trop gros pour démarrer |
| **Maison (existant)** | `src/lib/ads` takatak-v1 | Inventaire propre (sites TAKATAK, réseau local, écrans) sans intermédiaire | Volume d'inventaire réel à mesurer |

**Recommandation d'exécution** : phase 1 = inventaire maison + **un** DSP externe en test (StackAdapt ou Vizibl), choisi après réponses écrites aux questions du tableau. Le dashboard TAKATAK reste la seule interface client dans tous les cas (le DSP est un moteur caché derrière une couche d'adaptation, §6) — changer de fournisseur ne change rien pour le client. **Aucun abonnement/paiement sans le oui de Matt avec montant (règle zéro dollar).**

## 4. Modèle de prix CPM (sans inventer le prix client final)
Repères marché Canada 2026 (sources en bas, à titre de planification seulement) : display standard ~3–8 $ CPM, natif ~5–12 $, vidéo en ligne ~12–28 $, CTV ~35–60 $, audio ~15–30 $, DOOH ~8–25 $ ; open exchange display 1–4 $, reciblage 2–8 $, PMP premium 5–15 $.
Formule à appliquer, prix final décidé par Matt :
```
CPM client = CPM média réel (fournisseur) + frais DSP/plateforme + marge TAKATAK
Budget client = (impressions visées / 1 000) × CPM client
```
- Afficher au client : budget, impressions estimées (fourchette, jamais une garantie), CPM moyen réel après diffusion.
- Garde-fous codés : plafond budget dur par campagne (déjà `cpc-budget-policy.ts` à étendre au CPM), arrêt automatique à 100 %, aucun dépassement facturé.
- **Décisions Matt** : marge %, budget minimum par campagne, frais de gestion (inclus ou ligne séparée), prix des niveaux A/B/C. Rien n'est affiché publiquement avant son oui ; prix existants intacts.

## 5. Intégration marketplace + audit + réservations (simple, A-B-C)
Objectif Matt : regrouper les services archaïques/logos en **un marketplace simple**, réduire les pages, réservations incluses.
- **Une page marketplace** remplace l'éparpillement (15 routes services + 17 catégories + 28 gigs → 1 page + fiches) : cartes swipe côte à côte par famille de services, logos regroupés, recherche unique.
- **Parcours A-B-C** : **A** je choisis un service (carte) → **B** je réserve (date/heure ou « demande de rappel ») → **C** je paie/confirme dans le dashboard. Même parcours pour la publicité : A campagne → B budget/dates → C diffusion + rapport.
- **Audit comme porte d'entrée** : audit avis gratuit existant (/audit) → résultat → carte « corriger ça » qui ouvre soit une réservation de service, soit une campagne CPM pré-remplie (zone, objectif). Un seul funnel, pas trois produits.
- **Réservations** : brancher sur le système de réservation existant du dashboard (ne pas en créer un deuxième) ; chaque service du marketplace = un type de réservation avec durée, prix (intact), confirmation dans le dashboard.
- Redirections 301 des anciennes routes vers la page unique pour ne pas perdre le SEO ; sitemap régénéré.

## 6. Étapes code / déploiement (dans takatak-v1, par PR, sans casser)
1. **PR docs** (ce plan) dans `docs/` — aucun code touché.
2. **Couche d'adaptation DSP** : `src/lib/ads/providers/` avec interface unique (`createCampaign`, `pauseCampaign`, `getStats`) + implémentation `maison` (ad-server existant) d'abord ; fournisseur externe ajouté derrière la même interface quand Matt choisit. Clés API en variables d'environnement Coolify seulement, jamais dans le repo/chat.
3. **Module dashboard Publicité** : cartes swipe, création A-B-C-D, rapports — sur les modèles Prisma `Ads*` existants ; migration seulement si un champ manque (revue avant `migrate`, jamais forcée).
4. **White label** : table `brand_settings` (logo, couleurs, domaine) + résolution par domaine ; défaut = TAKATAK.
5. **Marketplace unique** : page regroupée + redirections, visuels seulement après oui de Matt par item.
6. **Preuves** : chaque PR → CI verte → déploiement Coolify → vérification live (URL 200, capture, campagne test à 0 $ sur inventaire maison seulement — aucune dépense média de test sans oui Matt).
7. **Lancement 2027** : pilote avec les marques du groupe (inventaire maison), puis 2–3 clients, puis offre publique quand les rapports sont prouvés sur vraies données.

## 7. Risques et conformité
- **Loi 25 (Québec)** : pixels/reciblage/profilage = fonctions désactivées par défaut, activées par un geste positif de la personne (art. 8.1), consentement manifeste/libre/éclairé par fin (art. 14), politique de confidentialité claire, responsable publié (Pierre Lévesque, déjà en place), EFVP avant communication hors Québec (le DSP externe traitera des données hors Québec → EFVP obligatoire avant branchement). CMP qui bloque les témoins non nécessaires avant choix, refus aussi simple qu'accepter.
- **Charte de la langue française** : annonces et dashboard en français d'abord au Québec ; ciblage FR par défaut.
- **LCAP/CASL** : aucun courriel commercial sans consentement ; rapports clients = courriels transactionnels seulement, et tout envoi suit la méthode permanente de Matt.
- **Publicité** : normes canadiennes de la publicité, pas d'allégations trompeuses, secteurs réglementés (alcool, jeux, santé, finance) = validation manuelle avant diffusion ; brand safety (listes d'exclusion, catégories bloquées).
- **Fraude publicitaire / qualité** : inventaire vérifié, plafonds de fréquence, rapports d'emplacements au client (transparence = argument de vente premium).
- **Argent** : zéro paiement/abonnement fournisseur sans oui de Matt avec montant ; budgets clients prépayés ou plafonnés dur pour ne jamais avancer le média ; TPS/TVQ sous Quadro Holdings Ltée comme le reste.
- **Dépendance fournisseur** : interface d'adaptation (§6.2) + données de campagne chez TAKATAK, jamais seulement chez le DSP.

## 8. Décisions qui appartiennent à Matt (rien d'autre ne bloque)
1. Fournisseur DSP de test : StackAdapt, Vizibl, ou maison seulement pour commencer.
2. Marge % et prix finaux A/B/C + budget minimum par campagne.
3. Nom public de l'offre (ex. « TAKATAK Ads » ou autre) et domaine white label.
4. Oui visuel par item pour la page marketplace regroupée (cartes swipe).
5. Date de lancement public 2027 et premiers clients pilotes.

## Sources (recherche 2026-12-16)
- White label DSP 2026 : http://pocketsquare.io/blog/best-white-label-programmatic-ad-serving-platform/ ; https://datalatte.pro/blog/white-label-dsp-options-small-marketing-agencies-2026 ; https://www.vizibl.ai/vizibl-dsp-ad-agency/
- CPM Canada 2026 : https://www.namediaexperts.com/blog-posts/programmatic-advertising-cost-toronto-2026 ; https://www.namediaexperts.com/blog-posts/programmatic-display-advertising-canada
- Loi 25 marketing : https://superquanti.com/fr/blog/loi-25-marketing-numerique-obligations-reelles ; https://webkraftz.com/fr/blog/law-25-cookie-banner-requirements-checklist
- Code existant vérifié via GitHub : takatakca/takatak-v1 `src/lib/ads/`, `src/app/(website)/marketplace/`, migration `20261003194500_takatak_ads_foundation`.

— Taktak
