# ÉCRAN 3 — PR bloquées (CI rouge / conflits) — 2026-12-18 ~09:15 HNE

Signé Taktak (Claude Sonnet 5.5, conversation parallèle 2/2, petit volume, cas durs seulement).
Aucun courriel, paiement, déconnexion, reset, fusion ni déploiement. BesoinAvocat.ca : rien touché.
Preuves : API GitHub interrogée en direct à 14:03–14:12Z (09:03–09:12 HNE).

## Inventaire live (main au relevé)

| Projet | main | PR ouvertes |
|---|---|---|
| takatak-v1 | 33ba70e1 | 30 (8 non-draft, 22 draft) |
| BESOINAVOCAT.CA | — | 0 (API pulls?state=open = liste vide) |
| foodhubca | — | 0 (idem) |
| mimtcaapp | 0cd94551 | 10, toutes draft |

FoodHub : l'ancien relevé indiquait main c935653b ; non revérifié ici (aucune PR ouverte à débloquer).

### takatak-v1 — état (mergeable_state, CI exact-head)
- Conflits (dirty) : #519, #554, #561, #578, #590, #593, #595, #596, #601, #603, #604, #606, #610, #619, #624, #625.
- CI rouge sur le HEAD exact : #601 (lab-public-readiness, browser), #614 (linux-quality, merged-jwks-contract), #616 (lab-public-readiness, browser), #665 (linux-quality), #673 (linux-quality).
- Propres (clean) : #575, #594, #608, #617, #629, #674 — toutes en draft ; aucune PR non-draft n'est propre.
- #601 : échecs du 2026-12-14, cause = HTTP 503 du site (« This site is not available ») pendant la sonde. Ce n'est pas un défaut du code de la PR ; il faut que takatak.ca réponde, puis relancer. La PR est aussi en conflit avec main (mergeable_state = dirty relevé en direct ; retard de 86 commits selon le relevé Drive de 08:50, non recompté ici).
- #614 : garde propriétaire (KID/issuer/JWKS). Non touchée.
- #665, #596, #625 : UI dashboard / social. Hors périmètre sans oui Matt. Non touchées.
- #673 : exclue sans oui explicite de Matt. Non touchée.

### mimtcaapp — état
- Dirty : #204, #207, #209, #211, #213, #223, #224. Clean : #215, #219, #220.
- #220 (OIDC) : owner-gated, non touchée. #224 : visuel/prix, owner-gated, non touchée. #219 : dashboard, non touchée.

## Fait (poussé sans force, fast-forward)

1. **mimtcaapp #223** — merge de main 0cd94551 dans la branche (un seul conflit, WORKLOG.md journal en ajout seul : les deux lignes conservées). Retrait du fichier `.pyc` suivi par erreur (`scripts/smoke/__pycache__/android-welcome.cpython-313.pyc`) + règle `.gitignore`. 16 tests hermétiques `android-welcome-test.py` : OK en local. HEAD 75dd1d4c → 63dec2ae.
   Échecs d'avant : companion-launch (amazon) = « Android system launcher remained unresponsive » (émulateur, intermittent) ; companion-store-targets (huawei) = téléchargement NDK « Archive is not a ZIP archive » (transitoire). Ni l'un ni l'autre n'est un défaut du code de la PR.
2. **mimtcaapp #215** — merge de main dans la branche, aucun conflit. 7/7 tests du classifieur : OK en local. HEAD dabcc030 → b590cb8a. Base 1cbdef39 → main 0cd94551.
3. **takatak-v1 #590** — merge de main 33ba70e1 dans la branche (un seul conflit, WORKLOG.md, les deux côtés conservés). Le diff net face à main est identique au diff propre de la PR (5 fichiers, +168/−50), donc rien d'étranger n'est entré. HEAD e7caf528 → 3b59febb. Tests locaux non lancés (dépendances non installées) : la CI exacte tranche.

## Vérifié (CI sur les nouveaux HEAD, relevé ~09:12 HNE)

- #215 b590cb8a : check success, e2e success, **classify failure**. Le job de diagnostic dit la vérité : `mimt.ca`, `app.mimt.ca`, `api.mimt.ca` = « unavailable ». Ce n'est pas un défaut du code ; c'est la panne VPS1/domaines déjà signalée par l'écran 5. Elle se débloque quand Matt rétablit les domaines.
- #223 63dec2ae : check success, e2e success, jobs companion-store-targets / android / ios encore en cours ou en file au relevé.
- #590 3b59febb : keyboard-and-axe success, linux-quality-and-artifact en cours au relevé.

## Reste

1. Relire la CI finale de #223 et #590 (en cours). Si companion-launch (amazon) retombe sur « launcher unresponsive », relancer seulement ce job (intermittent) ; ne pas modifier le code.
2. #215 : attend que les domaines MIMT répondent (owner, Coolify/vps1), puis relancer `classify` ; aucune fusion avant.
3. takatak-v1 #601 / #616 : relancer les sondes quand takatak.ca répond ; #601 et la plupart des dirty ont aussi besoin de la synchro avec main (même méthode : merge de main, WORKLOG en ajout seul).
4. Dirty non touchées dans ce lot (volume volontairement petit) : #554, #561, #578, #593, #595, #603, #604, #606, #610, #619, #624, #519 ; MIMT #204, #207, #209, #211, #213.
5. Fusions : aucune. Rien n'a été fusionné ; #673 et les PR owner-gated attendent Matt.

## Blocages

- Domaines MIMT et takatak.ca injoignables depuis GitHub (HTTP 503 / unavailable) : propriétaire, Coolify/vps1.
- Aucun accès admin Coolify/VPS ici ; aucun contournement tenté.

Signé : Taktak

TAKTAK_DONE::e3-pr-bloquees-20261218-01::ecran3::pr-bloquees::https://github.com/takatakca/takatak-v1/blob/claude/ecran3-pr-bloquees-20261218/docs/session-notes/2026-12-18-ecran3-pr-bloquees.md::relire-CI-finale-223-et-590-puis-synchroniser-601-et-les-dirty-restantes-apres-retour-des-domaines
