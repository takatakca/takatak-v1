# Vérification en direct — jamais « vérifié » sur une lecture partielle
- Un téléphone, un prix ou une adresse n'est JAMAIS « vérifié » depuis une lecture partielle (derrière un dialogue, capture floue, aperçu) : lecture chiffre par chiffre en vue complète, sinon « non vérifié ».
- Un site est réparé seulement s'il RESTE en ligne et sert ses vraies pages — un seul 200 ne prouve rien. Tests locaux verts ≠ fini : CI en direct verte ET page vivante vérifiée.
- Trois états distincts : tête de main, révision servie, contenu servi. Quand l'en-tête de révision existe (X-Takatak-Release), il fait foi ; le md5 du corps peut varier sans déploiement.
- Sondes : r2nette.ca /healthz = 200 (/api/healthz = 404, pas une panne) ; pppmtl.com /healthz = 200.
- Un « down » d'une passe automatisée se revérifie en direct avant d'être rapporté ; vérifier l'orthographe d'un domaine lettre par lettre avant de rapporter un 000.
- Portages : revérifier par grep à la passe suivante ; gardes anti-doublon par FRAGMENT DISTINCTIF (jamais l'heure ou l'en-tête seuls) ; compter en occurrences ; lire TOUT en mémoire avant tout open en écriture.
