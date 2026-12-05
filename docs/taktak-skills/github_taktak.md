# GitHub TAKATAK — poussées et lectures sans corruption

## CLI

- Outil : `/opt/hatch/bin/github` — `call-read-tool` pour lire, `call-tool` pour écrire (approbation fraîche requise).
- `get_file_contents` lit `main` par défaut : toujours passer `ref` pour lire une branche précise.
- L'organisation **takatakca** compte 89 dépôts. Noms exacts : **takatakca/on2goca** (le dépôt « on2go » n'existe pas = 404) et **takatakca/BESOINAVOCAT.CA** (casse exacte).

## Poussée de fichiers — contenu BRUT, jamais base64

- Le connecteur `push_files` stocke le champ `content` TEL QUEL, sans décoder. Un contenu encodé en base64 est déposé comme une seule ligne base64 et corrompt le fichier (incident du 2026-11-28 : CI rouge, notes illisibles).
- Toujours passer le texte brut (utf-8) dans `content`.
- Après CHAQUE push : relire le fichier par `get_file_contents` (branche exacte via `ref`) et vérifier les premiers caractères avant d'annoncer quoi que ce soit.

## Lectures

- `git ls-remote` échoue sur les dépôts PRIVÉS depuis les sessions sans credential helper (« could not read Username »). Pour les têtes des dépôts privés, utiliser le connecteur `list_commits` (perPage 1). Un échec ls-remote n'est pas une panne du dépôt.
- Une PR ne se fusionne que CI verte, et son état mergeable se revérifie juste avant la fusion — main bouge vite.

## Secrets — jamais dans un commit

- Aucune clé privée (.pem), aucun jeton, aucune clé API dans un commit, un message ou un rapport. Les secrets se chargent par variable d'environnement.
- Si une clé a déjà été commise par erreur : la charger par variable d'environnement, lister les étapes de rotation, ne pas réécrire l'historique sans ordre du propriétaire.
