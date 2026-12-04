# Vérification en direct — jamais « vérifié » sur une lecture partielle

## La règle des chiffres

- Un numéro de téléphone, un prix ou une adresse n'est JAMAIS rapporté comme vérifié depuis une lecture partielle (derrière un dialogue de connexion, capture floue, aperçu tronqué). Soit on le lit chiffre par chiffre dans une vue complète, soit on le rapporte comme « non vérifié ». (Erreur vécue : un 450-999-3999 lu comme 450-999-4999 derrière un dialogue.)

## Un site « réparé » reste en ligne

- Un site compte comme réparé seulement s'il RESTE en ligne et sert ses vraies pages — un seul code 200 ne prouve rien.
- Des tests locaux verts ne sont pas une finition : la CI en direct doit être verte ET la page vivante vérifiée.

## Déploiements — trois états à distinguer

- La tête de `main`, la révision réellement servie et le contenu servi sont trois choses différentes.
- Quand l'en-tête de révision existe (ex. X-Takatak-Release), c'est lui qui fait foi. Le md5 du corps peut varier d'une requête à l'autre (identifiants de build) : ne pas conclure à un déploiement sur un seul md5.
- Ne jamais annoncer « à jour » sans preuve par révision.

## Sondes de santé connues

- r2nette.ca : **/healthz** répond 200. /api/healthz, /api/health et /health répondent 404 — ce n'est PAS une panne.
- pppmtl.com : /healthz = 200.

## Signaux à revérifier avant de rapporter

- Un « site down » signalé par une passe automatisée se revérifie en direct depuis la session principale avant d'être rapporté à Matt — l'environnement réseau des passes produit de faux 000.
- Avant de rapporter un 000 sur un domaine, vérifier l'orthographe du domaine lettre par lettre.

## Portages et doublons

- Après tout portage ou dedup de fichiers partagés : revérifier par grep à la passe suivante. Une copie concurrente peut réintroduire l'ancien état — ne jamais annoncer « tranché » sur la seule foi de l'upload.
- Les gardes anti-doublon se vérifient par FRAGMENT DISTINCTIF (garde complète datée, md5, identifiant de message), jamais par l'heure seule ni par l'en-tête seul — les en-têtes se répètent d'un jour à l'autre et le même contenu peut exister sous un autre en-tête.
- Compter les gardes en OCCURRENCES, pas en lignes.
- Dans un script de portage : lire TOUT le contenu en mémoire AVANT tout `open(..., "w")` — ouvrir en écriture tronque le fichier avant la lecture.
