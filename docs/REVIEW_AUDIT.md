# TAKATAK Review audit — `/audit` instantané (2026-12-16)

Ordre Matt : le gars met le nom de sa compagnie, pop pop, résultats live
immédiats à l'écran — pas un formulaire dont la réponse arrive plus tard.

## Ce qui est live sur `/audit`

1. **Audit instantané en premier** (`ReviewAuditInstant`) : nom de compagnie
   + ville → `POST /api/public/review-audit` → résultats immédiats : score
   /100, note et nombre d'avis Google quand la source les fournit, avis
   récents, problèmes détectés, actions à faire, cartes swipe
   gauche-droite, fiche Google en direct (carte intégrée + lien), fiches
   homonymes cliquables. Aucun courriel, aucun compte, aucune attente.
   Préremplissage par `?entreprise=…&ville=…` (recherche lancée seule).
2. **Sources en direct, dans l'ordre** (route serveur, clé jamais exposée) :
   Google Places API (New) si `GOOGLE_PLACES_API_KEY` (sinon
   `GOOGLE_MAPS_API_KEY`, sinon la clé Routes existante) est configurée et
   que Places y est activé; sinon annuaire public OpenStreetMap
   (Photon + Nominatim en parallèle, Canada) : fiche réelle, adresse,
   catégorie, site/téléphone/heures publiés quand ils y sont; sinon fiche Google exacte en direct
   (carte + lien) avec score de fiche et actions — **aucune note inventée**
   (`rating`/`reviewCount` restent `null`, étiquetés comme tels).
   Rate-limit 12/min/IP, cache mémoire 10 min, `Cache-Control: no-store`.
   Sources interrogées en parallèle (timeouts 4–6 s) : réponse pop pop.
   Sans fiche annuaire, score de départ neutre 50/100 étiqueté comme tel,
   aucun manque inventé (site/téléphone/heures = à vérifier sur Google).
3. **Formulaire détaillé en secondaire** (`#audit-detaille`,
   `ReviewAuditForm`, inchangé) : pour faire travailler les avis négatifs
   contestables. Lead/CRM haute priorité + rapport par courriel existants
   (`sendReviewAuditReport`), payé seulement après retrait confirmé,
   aucun retrait garanti : Google décide.

Score (`src/lib/reputation/review-audit-live.ts`, logique pure testée par
`scripts/review-audit-live-tests.ts`, branché dans `npm run qa:website-leads`) :
note /40 + volume d'avis /25 + avis récents /20 + fiche complète /15;
sans note Google, score de fiche étiqueté comme tel. Prix intacts, aucun
0 $ public, FR d'abord, visuel premium navy/electric, cartes swipe.

## Reste Matt seulement

- Pour la note/avis Google automatiques sur **toutes** les compagnies :
  activer Places API sur le projet Google Cloud et poser
  `GOOGLE_PLACES_API_KEY` dans Coolify (geste compte/facturation Google =
  Matt; aucun paiement décidé par l'agent). Sans cette clé, l'audit reste
  instantané avec fiche réelle + carte Google en direct, sans note chiffrée
  automatique.

Relay : `src/app/(website)/audit/page.tsx`,
`src/components/reputation/website/review-audit-instant.tsx`,
`src/app/api/public/review-audit/route.ts`,
`src/lib/reputation/review-audit-live.ts`,
`scripts/review-audit-live-tests.ts`; détail lead dans
`docs/WEBSITE_LEAD_CAPTURE.md`. Preuve live (SHA servi `/api/release`,
test vraie compagnie, captures) dans la PR et le registre après
déploiement — jamais affirmée depuis ce fichier seul.

Signed: Taktak

## RepVive-exact (Matt screenshot 2026-12-17 00:38 EST)
`/reviews` top + `/audit`: "See which reviews qualify in 30 seconds",
OUR 4 GUARANTEES (risk-free/no upfront, pay only when reviews come down,
10+ new 5-star/month, protected 24/7), business-name input with live
autocomplete dropdown (photo, category, ★ rating, review count, address),
"Can't find your business?" hint, green "Check which reviews qualify →".
Autocomplete: `GET /api/public/review-audit?q=…` (Google Places first when
key configured — real rating/count/photo via server photo proxy — else
OpenStreetMap real listings, rating null never invented). Qualify banner
counts recent ≤2★ reviews to check; pay only after confirmed removal,
Google decides. No fake reviews, no payment, no email before results.
Blocker for screenshot-exact rating/photo on every business: Matt gesture
`GOOGLE_PLACES_API_KEY` in Coolify + Places API enabled.
