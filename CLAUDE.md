@AGENTS.md

## Économie de crédits Claude (Matt, 2026-12-16)

- Modèle le moins cher qui suffit : Haiku/Sonnet par défaut, Opus/Fable seulement si créativité ou complexité réelle l'exige. Effort par défaut, jamais plus haut sans besoin prouvé.
- Nouvelle conversation dès qu'une tâche est terminée, et au plus tard après ~10 prompts. Ne jamais relire de longues conversations : repartir des notes GitHub/Drive et de ce fichier.
- Avant de fermer un long fil : compacter (pas résumer — les résumés perdent de l'information), puis coller le compact dans la nouvelle conversation.
- Recherche live : maximum 4 recherches par prompt.
- Lire seulement les fichiers nécessaires à la tâche; ne pas recharger tout le dépôt ni tout l'historique à chaque passe.

### Anti-réanalyse — suivre à la lettre (Matt, 2026-12-16)
- **État compact unique = source de vérité.** Un seul bloc court à jour (fait vérifié / reste / prochaine étape exacte / blocages), tenu dans la note du projet (GitHub + Drive). Tout le reste est historique, pas à relire.
- **Lire seulement le delta** depuis la dernière passe : nouveaux commits/PR/commentaires, fichiers touchés. Jamais relire l'historique complet, les longues conversations, tout le dépôt, tout le registre ou toutes les notes pour « se remettre dedans ».
- Si l'état compact suffit, travailler dessus. Rouvrir un ancien fil/fichier seulement pour un fait précis manquant, en lecture ciblée (grep/section), jamais en entier.
- **Notes courtes** : après chaque tâche, mettre à jour l'état compact (remplacer, pas empiler). Pas de longs rapports qui forceront une réanalyse plus tard.
- **Nouvelle conversation = reprise compact** : coller l'état compact + la prochaine étape, rien d'autre. Tâche finie ou ~10 prompts : fermer, compacter, repartir neuf.
- Ne jamais repayer pour réanalyser ce qui est déjà tranché/noté : décision notée = appliquée, pas rediscutée.
