# FIGMA — Balayage de complétude (lecture seule)

Passe du 2026-11-28, ordre de Matt (compléter les screens de tous ses projets Figma Pro avant le renouvellement du 2026-12-07). **Aucune modification faite dans Figma pendant cette passe.**

Méthode (la même que pour le fichier déjà balayé) : pour chaque fichier, parcours de toutes les pages ; comptage des frames, des frames vides (0 enfant), des frames minces (1–2 enfants, noms), des frames contenant du texte « lorem / placeholder / todo / tbd » et des sections ; nœuds et textes comptés pour juger la richesse réelle. Les très gros fichiers (896 enfants de premier niveau) ont été balayés par tranches de 150 enfants, parce qu'un parcours complet en un seul appel retourne une erreur.

Limite rencontrée : le fichier original partagé par falaksher appartient à une équipe au plan **Starter** (le message de limite de l'API vise l'équipe 1540733297540779309, pas l'équipe Pro de Matt) ; son quota d'appels MCP est épuisé — voir le bloc nº 6.

---

## 1. TAKATAK OFFICIAL — Dashboard Mockups — `NmUkXtvqGFfQxGyJsMmRgp`

- **Pages : 3** — « TAKATAK Dashboard Mockups » (1 frame, 205 nœuds, 152 textes), « 01 — Core Dashboard » (2 frames, 283 nœuds, 172 textes), « 02 — Web & Domain » (8 frames, 907 nœuds, 689 textes).
- **Frames : 11** au total. Sections : 0.
- **Frames vides : 0. Frames minces : 0. Frames avec texte placeholder : 0.**
- **Verdict : COMPLET.** Chaque frame est substantielle (la page « Web & Domain » à elle seule porte 907 nœuds et 689 textes). Rien à compléter dans ce fichier.

## 2. Untitled (projet d'équipe) — `gokhh6iq1PXUPZ6x33O7yU`

- **Pages : 1** — « Page 1 » : 2 023 nœuds, 776 textes, **162 frames**, 0 section.
- **Frames vides : 26** — presque toutes sans nom (« Frame 105 », « Frame 106 », « Frame 107 », « Frame 108 », « Frame 109 », « Frame 86 », « Frame 87 », « Frame 6 »…), plus une nommée « Wireframe - 2 ».
- **Frames minces : 42** — là aussi dominées par des « Frame N » sans nom (1–2 enfants).
- **Frames avec texte placeholder : 5** — « Dicover Profile », « Driver Profile », « Hot Table Profile », « Gudes & Excursion profile », « Profile » (écrans de profils d'un annuaire de services, avec texte de remplissage).
- **Verdict : À COMPLÉTER.** C'est un fichier de wireframes bruts : 26 frames vides et 42 minces à remplir ou à retirer, 5 écrans de profils encore en texte placeholder, et pratiquement aucune frame nommée — le renommage fait partie du travail de complétion.

## 3. m.yelp.com — `QkwuwMlB8kU0JzcOdMX4Lp`

- **Pages : 1** — « Page 1 » : 15 092 nœuds, 6 680 textes, **238 frames**, 0 section.
- **Frames vides : 72** — l'échantillon de 60 noms relevés est uniforme : **« proicons:heart »** (conteneurs d'icônes cœur). Ce ne sont pas des écrans inachevés, mais des frames d'icônes sans enfant.
- **Frames minces : 56** — catégories et écrans à 1 enfant (« Restaurants », « Locksmiths », « Log in yelp for Business », « Sign Up », « Log In »…) et la série « Android Compact - 1 » à « Android Compact - 21 » à 1 enfant chacun — profil typique d'un écran portant une seule image ou instance pleine page.
- **Frames avec texte placeholder : 0.**
- **Verdict : COMPLET comme fichier de référence.** C'est la maquette de référence Yelp mobile (celle qui sert au spec QMAPS) : riche et sans texte de remplissage. Les 72 frames « proicons:heart » vides sont un résidu de conversion d'icônes, pas un manque d'écrans. Rien à compléter pour l'usage de référence.

## 4. takatak ca's team library — `lugtBwbWDSfbdVqeQEKzw6` (bibliothèque)

- **Pages : 1** — « Page 1 », 13 frames.
- **Composants locaux : 0. Ensembles de composants (component sets) : 0. Instances : 0.**
- **Styles locaux : 6 couleurs** (« Fuschia/100 », « Fuschia/80 », « Fuschia/60 », « Iris/100 », « Iris/80 », « Iris/60 »), **3 textes** (« Header 1 », « Header 2 », « Body »), 0 effet, 0 grille.
- **Variables : 0 collection, 0 variable.**
- **Verdict : À COMPLÉTER — bibliothèque pratiquement vide.** Les seuls styles présents sont ceux du gabarit de démarrage par défaut de Figma (Fuschia/Iris, Header 1/2, Body) ; **aucun composant du design system TAKATAK n'existe ni n'est publié ici**. Tout est à construire si cette bibliothèque doit servir de source de composants partagés : composants d'écrans, palette des marques, typographie réelle, variables.

## 5. TakaTak Marketplace (Copy) — ancienne — `QqGIRXXdnTjQ1wVWO5fd5b`

- **Pages : 1** — « Page 1 », **896 enfants de premier niveau**, balayée en 6 tranches.
- **Totaux : 225 800 nœuds, 71 198 textes, 83 367 frames, 1 section.**
- **Frames vides : 96** — surtout des micro-frames de conversion (« Frame 9 », « Frame 11 », « Frame 561 », « Frame 562 »…) et des frames-conteneurs d'images sans enfant (« Splash », « stefan_wesley.jpg », « Loblaws logo », « Twitter Logo », « ca-flag.png… ») : une frame dont l'image est un remplissage (fill) compte 0 enfant sans être visuellement vide.
- **Frames minces : 62 423** — à cette échelle, ce sont les micro-frames d'auto-layout produits par la conversion HTML→Figma, pas des écrans ; le chiffre n'est pas significatif au niveau « screen ».
- **Frames avec texte placeholder : 0.**
- **Verdict : COMPLET comme archive de conversion — pas un fichier d'écrans à compléter.** Aucun texte de remplissage nulle part dans 71 198 textes. Le travail d'écrans se fait dans la copie récente (KW0VGNTJesMw7TyGrZkcsI), pas dans cette ancienne copie.

## 6. TakaTak Marketplace — original partagé par falaksher — `ekbtl69iPNWi8C9UF6h23b`

- **Pages : 1** — « Page 1 », **896 enfants de premier niveau**.
- **Couverture du balayage : tranches 0–600 sur 896 enfants (67 % des enfants, ≈ 85 % du volume)** — les 4 tranches vérifiées donnent des comptes **identiques, chiffre pour chiffre, à ceux de la copie ancienne (nº 5)** : 50 957 / 53 913 / 47 680 / 39 327 nœuds par tranche, mêmes noms de frames vides et minces. Sous-total vérifié : **191 877 nœuds, 60 523 textes, 70 182 frames, 82 frames vides, 0 frame avec texte placeholder**.
- **Tranche 600–896 non vérifiée** : le quota d'appels MCP de l'équipe propriétaire du fichier (plan **Starter**) est épuisé — 4 tentatives espacées, même refus. À titre de comparaison, dans la copie nº 5 cette même tranche contient 33 923 nœuds, 14 frames vides et **0** placeholder.
- **Verdict : COMPLET (sous réserve de la tranche finale non relue).** Tout ce qui a pu être lu est identique à la copie nº 5 : archive de conversion sans texte de remplissage. La fin du balayage pourra se faire quand le quota MCP de l'équipe Starter se renouvellera ; aucun geste de Matt ne peut l'accélérer (ce n'est pas son équipe).

---

## 7. Examen rapproché — 3 frames « minces » du fichier KW0VGNTJesMw7TyGrZkcsI (TakaTak Marketplace (Copy) récente)

Recherche au premier niveau de la page (896 enfants) : les trois noms existent, mais **« Login Page ( Mobile ) » existe en 8 exemplaires** au premier niveau — le nom a été réutilisé par la conversion pour des écrans différents.

### « Buyer Dashboard » (nœud 25:6315) — 1440 × 1096
- Enfants directs : 2 — « Frame 7 » (1440 × 71, en-tête, 3 enfants) et « Frame 589 » (1241 × 929, corps, 2 enfants).
- Descendants : 64 ; textes : 21 ; instances : 0.
- **Verdict : complète malgré 2 enfants directs.** La structure est celle d'un vrai écran (en-tête + grand corps) ; le corps est léger (64 descendants pour un dashboard 1440 × 1096), mais ce n'est pas une frame inachevée — rien à reconstruire, au plus à enrichir si Matt veut un dashboard plus dense.

### « Tabs » (nœud 619:3252) — 1240 × 13 354
- Enfants directs : 2 — texte « All services » (192 × 26) et « Frame 537 » (1240 × 13 248, 30 enfants).
- Descendants : 529 ; textes : 207 ; instances : 0.
- **Verdict : complète — le signal « mince » était trompeur.** C'est une méga-page verticale qui empile le contenu de tous les onglets de services ; 529 descendants et 207 textes, rien d'inachevé.

### « Login Page ( Mobile ) » (nœud 634:553) — 440 × 765
- Enfants directs : 2 — texte « TakaTak » (85 × 19) et « Frame 1015 » (420 × 394, **1 seul enfant**).
- Descendants : **15 seulement** ; textes : 7 ; instances : 0.
- **Verdict : réellement mince — à compléter.** Un logo texte et un conteneur à enfant unique : c'est le seul des trois écrans examinés qui a l'air d'un écran de connexion inachevé ou squelettique.
- **Confusion de nommage à corriger** : les 7 autres frames nommées « Login Page ( Mobile ) » (440 × 892) sont en fait d'autres écrans mobiles — « Setting », « Filter », « Leads » (×3), « Reminders », « Responses » — avec 30 à 118 descendants chacune : elles sont fournies, mais portent toutes le mauvais nom, hérité de la conversion.

---

## Synthèse — ce qui reste à compléter (pour la passe de complétion)

1. **Untitled (nº 2)** : remplir/retirer 26 frames vides et 42 minces, remplacer le texte placeholder des 5 écrans de profils, nommer les frames.
2. **Team library (nº 4)** : tout à construire — 0 composant, styles de gabarit par défaut seulement.
3. **KW0 (copie récente), « Login Page ( Mobile ) » 634:553** : compléter l'écran de connexion ; renommer les 7 autres frames qui portent ce nom par erreur.
4. **Rien à compléter** : TAKATAK Dashboard Mockups (nº 1), m.yelp.com (nº 3, référence), copies Marketplace ancienne et originale (nº 5–6, archives de conversion sans placeholder).
5. **Point de quota à surveiller** : l'équipe Starter propriétaire de l'original (nº 6) a épuisé son quota MCP ; la tranche 600–896 de ce fichier reste à relire quand le quota se renouvellera.

— Taktak

---

## Complétion nº 1 — Marketplace (Copy) — `KW0VGNTJesMw7TyGrZkcsI`

Passe du 2026-11-28 (après le balayage ci-dessus, section nº 7). Travaux demandés : compléter l'écran « Login Page ( Mobile ) » 634:553 et renommer les 7 autres frames qui portaient ce nom par erreur.

### AVANT (état relu frais avant modification)

- Frame 634:553 « Login Page ( Mobile ) » : 440 × 765 à (−50828, −128389), fond #F9F9F9 ; **15 descendants, 7 textes, 2 enfants directs** — texte logo « TakaTak » (Gordita Medium 26, marine #111637) en haut, puis un vide de ~187 px, puis la carte blanche « Frame 1015 / Frame 554 » (420 × 394, rayon 6) contenant : titre « Login » (24), champ courriel (bordure grise #A0A3B8 1 px, rayon 4, valeur « takatak.ca@gmail.com »), champ mot de passe (« Password »), case « Keep Me Signed in », bouton bleu #2D7AF1 « Login », lien « Forget Your Password? » — et **rien sous la carte** (145 px vides : aucune bascule inscription, aucun pied).
- Modèles frères relus : « Email To Login ( Mobile ) » 633:246 (même format 440 × 765 : séparateur « OR », bouton secondaire contouré « Sign In With a Password », bouton bleu « Send Another Link ») et les écrans pro 440 × 892 (barre d'en-tête 440 × 59, onglets bas Leads / Responses / Reminders). Charte du fichier : Gordita Medium partout (26 logo / 24 titre / 16 champs et boutons / 14 petit texte), marine #111637, gris #A0A3B8, bleu primaire #2D7AF1, fond #F9F9F9, carte blanche rayon 6, champs et boutons rayon 4.
- Les 7 homonymes (440 × 892) relus un par un, premier titre et textes : 906:2 = « Setting » (hub Profile / Reviews / Pricing / Account details / Lead Settings, 42 desc.) ; 909:606 = « Filter » (« Filtered result: 18 », 54 desc.) ; 909:713, 909:983, 909:1102 = « Leads » (listes de demandes, 117 / 118 / 109 desc. — la 909:1102 vérifiée en enfants directs : en-tête « Leads », « 18 Matching leads », cartes de demandes, onglets bas) ; 907:443 = « Reminders » (30 desc.) ; 908:532 = « Responses » (« No responses », 36 desc.).

### PENDANT (modifications, ajouts seulement — aucun nœud existant supprimé, taille et position de 634:553 inchangées)

**⚠️ Blocage police — Gordita indisponible via l'API, substitution signalée.** La police du fichier, **Gordita, n'existe pas dans l'environnement Figma MCP** : `loadFontAsync({Gordita, Medium})` échoue (« The font family "Gordita" does not exist » — 1 938 familles disponibles, seule « Gorditas », sans rapport, ressemble au nom), et l'édition d'un clone de texte Gordita existant échoue aussi (« Cannot write to node with unloaded font "Gordita Medium" » ; le clone de test a été retiré). Aucun texte Gordita ne peut donc être créé ni édité depuis cette passe. **Solution appliquée** : les textes ajoutés sont en **Poppins Medium**, la sans géométrique la plus proche de Gordita, aux mêmes tailles et couleurs que la charte. Les 9 nœuds créés sont listés ci-dessous : quand le fichier sera ouvert sur un poste où Gordita est installée, la bascule de police se fait en une sélection sur ces seuls nœuds.

Ajouts dans 634:553 (coordonnées relatives au frame) :
1. Texte « Welcome back » (3009:2) — 24, marine, centré, y=96 : comble la bande vide entre le logo et la carte.
2. Texte « Log in to your TakaTak account to manage your leads, responses and reminders. » (3009:3) — 14, gris, centré, y=134, largeur 320 (rendu sur 2 lignes, vérifié par capture).
3. Texte « Show » (3009:4) — 14, gris, dans le champ mot de passe (634:1155). Le champ est en auto-layout : le texte suivait le flux (x=101) ; il a été passé en `layoutPositioning = ABSOLUTE` et ancré au bord droit (x=316, y=21), vérifié par capture.
4. Séparateur « OR » : deux lignes (3009:5, 3009:6 — rectangles 150 × 1, gris à 50 %, y=643) et texte « OR » (3009:7) — 14, gris, centré, y=636. Motif repris de l'écran frère 633:246.
5. Bouton secondaire « Google Button » (3009:8) — frame 380 × 50 en (30, 664), fond blanc, bordure grise 1 px, rayon 4, texte « Continue with Google » (3009:9) — 16, marine, centré. Même gabarit que le bouton secondaire de 633:246.
6. Bascule inscription « New to TakaTak? Create an account » (3009:10) — 14, centré, y=730 ; la partie « Create an account » est en bleu #2D7AF1 (lien), le reste en marine.

Renommages (avant → après, contenu vérifié pour chacun) :
| Nœud | Avant | Après |
|---|---|---|
| 906:2 | Login Page ( Mobile ) | **Settings ( Mobile )** |
| 909:606 | Login Page ( Mobile ) | **Filter ( Mobile )** |
| 909:713 | Login Page ( Mobile ) | **Leads ( Mobile )** |
| 909:983 | Login Page ( Mobile ) | **Leads ( Mobile )** |
| 909:1102 | Login Page ( Mobile ) | **Leads ( Mobile )** |
| 907:443 | Login Page ( Mobile ) | **Reminders ( Mobile )** |
| 908:532 | Login Page ( Mobile ) | **Responses ( Mobile )** |

Les trois « Leads ( Mobile ) » gardent le même nom : ce sont trois variantes de conversion du même écran, et le fichier utilise déjà abondamment les noms en double pour ses variantes (ex. « Search results 7 ( mobile ) » × 15, « Contact us ( Mobile ) » × 3).

### APRÈS (preuve par re-scan frais + captures)

- Re-scan ciblé final : 634:553 = **440 × 765, position inchangée (−50828, −128389), descendants 15 → 24, textes 7 → 13, enfants directs 2 → 9**. Tous les ajouts présents aux positions prévues.
- Comptage au premier niveau de la page : il ne reste **qu'une seule** frame nommée « Login Page ( Mobile ) » (634:553) ; les 7 renommées relues avec leurs nouveaux noms et leurs comptes inchangés (42 / 54 / 117 / 118 / 109 / 30 / 36 descendants).
- Deux captures d'écran de 634:553 relues visuellement : écran de connexion complet et cohérent — logo, « Welcome back » + sous-titre, carte (courriel, mot de passe avec « Show » au bord droit, « Keep Me Signed in », bouton « Login », « Forget Your Password? »), séparateur OR, bouton « Continue with Google », bascule « New to TakaTak? Create an account ».
- Aucune suppression de nœud, aucun autre fichier touché. **Reste à faire (geste d'atelier, pas un blocage)** : repasser les 9 nœuds créés (3009:2 à 3009:10) de Poppins Medium à Gordita Medium quand le fichier sera ouvert sur un poste disposant de la police Gordita.

— Taktak

---

## Complétion nº 2 — Untitled (équipe) — `gokhh6iq1PXUPZ6x33O7yU`

Passe du 2026-11-28 (après le balayage ci-dessus, section nº 2). Travaux demandés : remplacer le texte placeholder des 5 écrans Profile, corriger les noms « Dicover » et « Gudes », traiter les 26 frames vides. Le fichier est l'app **CCC — Canada Connexion Cuba** (annuaire de services à Cuba : profils chauffeurs, restaurants « Hot Table », guides/excursions, rencontres « Like Or Not », PhoneChat). Charte du fichier : **Montserrat** (ExtraBold titres 32/24, SemiBold corps 20/16/12/10, Medium libellés), textes blancs sur fond marine/noir — la police Montserrat est disponible via l'API, **aucune substitution de police dans cette passe** (contrairement à la complétion nº 1).

### AVANT (état relu frais avant modification)

- Page unique : 2 023 nœuds, 162 frames. **7 textes « Lorem ipsum » dans 5 frames** (paragraphes de description/bio, enfants directs des frames) : 47:1145 (bio, « Dicover Profile »), 52:180 (description, « Driver Profile »), 55:17 + 55:30 + 58:425 (description + 2 avis, « Hot Table Profile » 55:4), 60:361 (description, « Gudes & Excursion profile »), 99:328 (« About Me », « Profile » 99:240). Boîtes 382 × 144 (SemiBold 20) pour les descriptions, 146 × 36 (SemiBold 10) pour les avis, 352 × 100 (SemiBold 16) et 307 × 60 (SemiBold 12) pour les deux autres.
- **26 frames vides localisées précisément** (le balayage ne donnait que des noms) : 15 dans le formulaire d'offre d'essai PhoneChat répété en 3 exemplaires (Dashboard mobile 111:7/formulaire 117:67, Wireframe - 1 desktop 111:3/formulaire 114:22, iPad Pro 111:6/formulaire 117:17) — à chaque fois 4 champs de saisie blancs (324 ou 374 × 41, sous les libellés FIRST NAME* / PHONE NUMBER / EMAIL ADDRESS* / GENDER*) + 1 case de consentement (25 × 26, rayon 5, à côté du texte de consentement, bouton SUBMIT mauve #aa00f3 déjà présent) ; 6 cases du code de vérification (53 × 57, blanches, rayon 10) dans « Sign in verification code » 4:45 ; 4 cartes « New Matches » (123 × 151, blanc à 14 % d'opacité) dans « Chats » 92:41 et « Chats Safety » 93:460 — 2 par écran, à droite de la carte modèle « Frame 14 » (carte « Likes » : cercle or « 6 » + libellé sous la carte) ; 1 bande « Wireframe - 2 » (114:84, 1440 × 228, fond blanc) dans Wireframe - 1.
- Modèles frères relus : la seconde « Hot Table Profile » (58:519, complète : menu, prix), « Profile » touriste (41:6, complet), les libellés de formulaire (Montserrat Medium 14 mobile / 16 desktop-iPad, blancs), le libellé « Likes » (Montserrat ExtraBold 15, blanc, centré sous sa carte), les photos de profils déjà utilisées dans le fichier (hash d'image `c0950a5e…` — photo principale des écrans Discover/Likes et avatar d'« Isabella K » ; `60fc411c…` — photo héro des écrans PhoneChat).

### PENDANT (modifications — aucun nœud existant supprimé)

**1. Les 5 écrans Profile — textes placeholder remplacés en place** (même nœud, même police, même taille ; longueurs équivalentes aux lorem d'origine, hauteurs de boîte inchangées après remplacement) :

| Nœud | Frame | Avant | Après |
|---|---|---|---|
| 47:1145 | Dicover Profile | Lorem ipsum (197 car.) | Bio de « Chloe Emily, 36 » : « Travel lover living in Havana, always ready for a new adventure. I love long walks in the old town, live music, dancing and the sea. Looking for someone who enjoys exploring as much as I do. » (190 car.) |
| 52:180 | Driver Profile | Lorem ipsum (197 car.) | Description du chauffeur « Matt » : « Professional driver with eight years of experience in Havana and western Cuba. Clean record, air-conditioned Honda Accord, always on time. Airport pickups, city tours and day trips. » (181 car.) |
| 55:17 | Hot Table Profile | Lorem ipsum (197 car.) | Description de « Mariah's Kitchen » : « Family-run Cuban kitchen in the heart of Old Havana, serving traditional recipes made with fresh local ingredients. Famous for our ropa vieja, grilled fish and live music every evening. » (185 car.) |
| 55:30 | Hot Table Profile | Lorem ipsum (69 car.) | Avis : « Best ropa vieja in Havana, the service was warm and fast. We loved it all! » (74 car.) |
| 58:425 | Hot Table Profile | Lorem ipsum (69 car.) | Avis : « Fresh fish, fair prices and a lovely terrace with music. A real hidden gem! » (75 car.) |
| 60:361 | Gudes & Excursion profile | Lorem ipsum (193 car.) | Description de « Hiking in the Heights » (Viñales) : « Guided hike through the Vinales valley with a local expert guide. Visit tobacco farms, limestone mogotes and hidden caves, with a traditional farm lunch included. Small groups and hotel pickup. » (193 car.) |
| 99:328 | Profile (99:240) | Lorem ipsum (153 car.) | « About Me » de « Danny, 27 » : « Easy-going guy who loves the beach, good food and spontaneous road trips. New in town, here to meet people and explore the city together. Say hi! » (145 car.) |

**Renommages des frames à fautes** : 47:1092 « Dicover Profile » → **« Discover Profile »** ; 60:345 « Gudes & Excursion profile » → **« Guides & Excursion Profile »**.

**2. Formulaires PhoneChat (×3 exemplaires, 15 frames)** — chaque champ reçoit un texte d'exemple (Montserrat Medium, gris bleuté #38456e — la couleur de corps du fichier sur fond clair ; 13 px mobile / 15 px desktop-iPad, centré verticalement dans le champ) et chaque case de consentement reçoit une coche vectorielle sombre (#080D1D) centrée, créée par SVG :

| Frame | Avant | Après (contenu ajouté + nouveau nom) |
|---|---|---|
| 117:74 / 114:34 / 117:24 | Frame 105/106 vide (champ sous FIRST NAME*) | Texte « Enter your first name » → **« Input - First Name »** |
| 117:75 / 114:38 / 117:25 | Frame vide (champ sous PHONE NUMBER) | Texte « Enter your phone number » → **« Input - Phone Number »** |
| 117:76 / 114:39 / 117:26 | Frame vide (champ sous EMAIL ADDRESS*) | Texte « Enter your email address » → **« Input - Email Address »** |
| 117:77 / 114:40 / 117:27 | Frame vide (champ sous GENDER*) | Texte « Select your gender » → **« Input - Gender »** |
| 117:78 / 114:53 / 117:28 | Frame 109 vide (case de consentement) | Coche SVG → **« Checkbox - Consent »** |

Nœuds créés : textes 2006:2 à 2006:13 ; coches 2006:14, 2006:16, 2006:18 (frames SVG, vecteurs enfants 2006:15, 2006:17, 2006:19).

**3. Code de vérification (6 frames)** — chaque case reçoit son chiffre, centré (Montserrat SemiBold 24, marine #191D29 — la couleur des textes sombres du fichier), code d'exemple 4-8-2-9-1-6 : 4:49 → « Code Digit 1 » (chiffre 2006:20), 5:59 → « Code Digit 2 » (2006:21), 5:61 → « Code Digit 3 » (2006:22), 5:63 → « Code Digit 4 » (2006:23), 5:65 → « Code Digit 5 » (2006:24), 5:67 → « Code Digit 6 » (2006:25).

**4. Cartes « New Matches » (4 frames)** — chaque carte vide reçoit la photo d'un profil (rectangle 123 × 151, rayon 10, remplissage image FILL réutilisant les photos déjà présentes dans le fichier : `c0950a5e…` pour Sophia, `60fc411c…` pour Emma) et le parent reçoit le nom centré sous la carte, au format du libellé « Likes » (Montserrat ExtraBold 15, blanc, y=344) : 92:109 → **« New Match - Sophia »** (photo 2006:26, libellé 2006:27), 92:110 → **« New Match - Emma »** (photo 2006:28, libellé 2006:29), 93:464 → **« New Match - Sophia »** (photo 2006:30, libellé 2006:31), 93:465 → **« New Match - Emma »** (photo 2006:32, libellé 2006:33). Les deux écrans (Chats et Chats Safety, qui est le même écran avec la feuille Safety Toolkit) portent les mêmes deux matches.

**5. Frame laissée en place, documentée — « Wireframe - 2 » (114:84)** : bande pleine largeur 1440 × 228 à fond blanc (y 1012–1240 dans Wireframe - 1), exactement derrière la section des avantages (groupe 100, y 1074–1608 : « Free Personal ad profile… », « Audio greetings and mailboxes », « Live Chat Room »). C'est le **fond de section** de ce bloc, pas un écran inachevé : sa taille (pleine largeur), sa position (sous le groupe des avantages) et son remplissage blanc — qui contraste avec les panneaux noirs du wireframe — le prouvent. Aucun contenu ajouté, aucune suppression.

### APRÈS (preuve par re-scan frais + captures)

- Re-scan complet du fichier : **nœuds 2 023 → 2 055 (+32 créés), frames 162 → 165** (+3 frames SVG des coches) ; **frames vides : 26 → 1** (la seule restante est « Wireframe - 2 » 114:84, documentée ci-dessus) ; **textes « Lorem ipsum » dans tout le fichier : 0**.
- Renommages relus au re-scan : « Discover Profile », « Guides & Excursion Profile », 12 × « Input - … » / « Checkbox - Consent », « Code Digit 1 » à « Code Digit 6 », 2 × « New Match - Sophia » / 2 × « New Match - Emma » — tous en place avec 1 enfant chacun.
- Quatre captures d'écran relues visuellement : **Chats** (cartes Sophia et Emma avec photos et noms, cohérentes avec la carte « Likes ») ; **formulaire mobile 117:67** (4 champs avec exemples, coche visible dans la case de consentement, bouton SUBMIT) ; **« Sign in verification code »** (chiffres 4 8 2 9 1 6 centrés dans les 6 cases, bouton Continue) ; **« Hot Table Profile »** (description complète et les 2 avis rendus dans leurs cartes sous « Reviews »).
- Aucune suppression de nœud, aucun autre fichier Figma touché. Aucun nœud en police de substitution (Montserrat disponible via l'API) — rien à rebasculer.

— Taktak

---

## Complétion nº 3 — Bibliothèque d'équipe

Fichier : « takatak ca's team library » — `lugtBwbWDSfbdVqeQEKzw6`. Ordre de Matt (2026-11-28) : compléter tous ses projets Figma à 100 % avant le renouvellement Pro du 2026-12-07. Travail de bibliothèque fait avec les guides figma-use + figma-generate-library + figma-generate-design.

### AVANT (état relu en direct avant toute modification)

- Pages : 1 (« Page 1 », 35 enfants). **Collections de variables : 0. Variables locales : 0. Composants : 0.**
- Styles locaux : 6 couleurs de gabarit par défaut (« Fuschia/100 », « Fuschia/80 », « Fuschia/60 », « Iris/100 », « Iris/80 », « Iris/60 ») et 3 textes (« Header 1 », « Header 2 », « Body ») — aucun actif TAKATAK.
- Police Poppins vérifiée disponible via l'API (Regular, Medium, SemiBold, etc.). **Gordita reste indisponible via l'API** (constaté en complétion nº 1) : les styles de texte créés sont en Poppins ; la bascule vers Gordita se fera en une ligne le jour où la police sera installée sur le poste qui ouvre le fichier (changer la famille des 3 styles « TAKATAK/… » suffit, les composants suivront).

### PENDANT

**Étape 1 — Variables de couleur.** Collection « TAKATAK » créée (`VariableCollectionId:5313:2`, mode `5313:0`) avec 7 variables couleur de la charte vérifiée (Marketplace + app CCC), toutes relues après création (total local : 7) :

| Variable | Id | Valeur |
|---|---|---|
| brand/navy | VariableID:5313:3 | #111637 |
| brand/blue | VariableID:5313:4 | #2D7AF1 |
| neutral/gray | VariableID:5313:5 | #A0A3B8 |
| neutral/bluegray | VariableID:5313:6 | #38456E |
| surface/background | VariableID:5313:7 | #F9F9F9 |
| surface/white | VariableID:5313:8 | #FFFFFF |
| text/primary | VariableID:5313:9 | #111637 |

**Étape 2 — Styles de texte** (Poppins, créés en plus des styles par défaut, rien supprimé) : « TAKATAK/Heading » 24 SemiBold, interligne 32 (`S:2fe36a8112b3a120ec77927828b1fccf277da767,`) ; « TAKATAK/Body » 16 Regular, interligne 24 (`S:608a818178326e7102a4cca36ae7b4f6d553e26b,`) ; « TAKATAK/Caption » 14 Regular, interligne 20 (`S:20c78ad590a8b81d5400df1c07710d9a1cee5c71,`).

**Étape 3 — Page « Components »** créée (`5313:13`) et 4 vrais composants Figma posés dessus, en auto-layout, couleurs **liées aux variables** de l'étape 1 (remplissages/contours bindés, pas seulement codés en dur) :

| Composant | Id | Taille | Construction |
|---|---|---|---|
| Button/Primary | 5313:14 | 101 × 48 | Fond brand/blue, libellé « Button » Poppins Medium 16 blanc (surface/white), padding 24 × 12, rayon 6 |
| Button/Secondary | 5313:16 | 104 × 51 | Fond surface/white, contour brand/blue 1,5 px, libellé brand/blue, padding 24 × 12, rayon 6 |
| Input/Text | 5313:18 | 320 × 47 | Fond surface/white, contour neutral/gray 1 px, texte d'exemple « Enter text » Poppins Regular 14 neutral/gray, padding 12, rayon 4, largeur fixe 320 |
| Card/Service | 5313:20 | 320 × 81 | Fond surface/white, rayon 6, padding 16, titre « Service title » Poppins SemiBold 16 text/primary + sous-titre « Service subtitle » Poppins Regular 14 neutral/gray, espacement 4 |

### APRÈS (preuve par re-scan frais + capture relue)

- Re-scan complet : **collections 0 → 1 (« TAKATAK »), variables 0 → 7** (noms, ids et valeurs hex relus un par un, conformes au tableau ci-dessus) ; **styles de texte 3 → 6** (les 3 par défaut intacts + les 3 TAKATAK) ; styles de couleur par défaut inchangés (6) ; **composants 0 → 4**, tous sur la page « Components » (4 enfants), « Page 1 » inchangée (35 enfants).
- Capture d'écran de la page « Components » relue visuellement : bouton primaire bleu à libellé blanc, bouton secondaire contouré bleu à libellé bleu, champ de saisie blanc à contour gris avec texte d'exemple, carte service blanche avec titre marine et sous-titre gris — rendu conforme à la charte.
- Aucune suppression, aucun autre fichier Figma touché. Reste d'atelier connu, non bloquant : bascule Gordita des 3 styles « TAKATAK/… » quand la police sera disponible sur un poste (voir AVANT).

— Taktak
