# Notes pour le dev : connexion, paiement, Upmind

Signé : Claude (session cloud festive-newton). Première version le 2026-12-01 contre `main` `20e3a47`, revérifiée le 2026-12-02 contre `400eb6e`. **Dernière revérification le 2026-12-03 contre `main` `62c03a7c`**, et contre takatak.ca en ligne le même jour.

**Révision servie :** `https://takatak.ca/api/health/ready` renvoie l'en-tête `X-TAKATAK-Release: 62c03a7c0c17f76f857da9c5b17475e16a6e611d`, lu le 2026-12-03. Main et la production sont donc sur le même commit. La version du 2026-12-02 disait que le site n'envoyait pas cet en-tête. C'était faux : il n'est envoyé que sur `/api/health/ready`, pas sur `/`.

Ce fichier ne contient que des constats. Aucun code n'a été changé.

Les PR #453 et #456 sont encore ouvertes. Les PR #460 et #461 ont été fusionnées depuis la première version. Ce fichier ne touche à aucune d'elles. Quand un constat dépend d'une de ces PR, c'est indiqué.

## 1. Les quatre constats de l'inventaire du site

Ces quatre constats viennent de la coordination. Je ne les retrouve pas dans mes propres notes de session. Ils viennent sans doute de l'inventaire d'une autre session. Je les ai quand même revérifiés un par un.

| Constat | État sur `main` 62c03a7c | Preuve |
| --- | --- | --- |
| Vérification par code cassée : le code est gardé en `localStorage` | **Faux aujourd'hui.** Aucun code de vérification n'est gardé dans le navigateur. | Le code courriel est envoyé et vérifié par Supabase : `POST /api/auth/email-code` (`signInWithOtp`), puis `supabase.auth.verifyOtp({ email, token, type: "email" })`. Le navigateur garde seulement, en `sessionStorage`, l'adresse en cours de vérification et un compteur d'essais pour l'affichage : `src/components/auth/otp-form.tsx:57-64` et `email-google-auth-form.tsx:76-78`. Le `localStorage` ne sert qu'à la langue, aux promos déjà vues, au panier de la marketplace et aux demandes de domaine (voir 1.1). Le seul « code » gardé côté navigateur est un code de campagne promo public, en `sessionStorage`, revalidé par le serveur (`src/components/website/funnel/Campaign.tsx`). |
| Pas de vraie authentification | **Réglé.** | Supabase Auth, connexion par code courriel ou par Google : `docs/EMAIL_GOOGLE_ONLY_LOGIN.md`, `src/components/auth/email-google-auth-form.tsx`. En ligne le 2026-12-01, `https://takatak.ca/register` affiche « code envoyé à votre courriel » et « Continuer avec Google ». `/api/health` répond 200. |
| Aucun lien entre le site et Upmind | **Réglé en grande partie.** Il reste une limite (1.2). | `/checkout` charge le widget Upmind (domaines, `src/components/website/domain/upmind-dac.tsx`) et les forfaits d'hébergement (`upmind-hosting-plans.tsx`). En ligne, la page charge le script `upmind.app`. Un webhook Upmind signé existe : `src/app/api/integrations/upmind/webhook/route.ts` (`verifyUpmindWebhook`). Au retour de connexion, le client Upmind est relié au profil TAKATAK par le même courriel : `src/app/auth/callback/route.ts`, `src/lib/web-hosting/upmind-session-customer.ts`. Depuis la première version, la PR #472 envoie les imports Upmind dans l'espace de facturation lié (`src/lib/integrations/upmind/billing-workspace.ts`), et la PR #477 synchronise chaque contrat d'hébergement séparément. |
| Étape de paiement manquante | **Encore vrai pour les forfaits de site web** de la marketplace. Réglé pour les autres produits. | Vérifié dans le code, **pas en direct** : le texte n'apparaît qu'avec un forfait choisi dans le navigateur, et il n'est pas dans le HTML servi. `/checkout` envoie une commande sans payer. Le texte affiché est « Aucun paiement maintenant. Le prix final est confirmé sur votre facture. » : `src/components/website/checkout/checkout-client.tsx`. La **PR #456** (autre session, en cours) ajoute Stripe Checkout pour ces forfaits, désactivé par défaut. Les domaines et l'hébergement se paient sur la page de facturation Upmind. Les autres produits ont déjà un paiement Stripe (section 2.2). |

### 1.1 Petite remarque sur les demandes de domaine

`createDomainRequest` (`src/lib/website/domain-requests.ts`) envoie la demande à TAKATAK. Si cet envoi n'est pas activé ou échoue, la demande est seulement gardée dans le navigateur (`localOnly: true`). TAKATAK ne la reçoit alors jamais. Ce n'est pas un problème de sécurité, mais une demande peut se perdre en silence.

### 1.2 Limite du lien avec Upmind

La liaison Upmind ne crée jamais de client Upmind (« Never creates one »). Elle relie seulement un client déjà existant **avec le même courriel**.

Le client a donc deux comptes : son compte TAKATAK (code courriel ou Google), et un mot de passe Upmind qu'il crée lui-même sur la page de facturation. Le texte de `/checkout` le lui explique (`upmindNote`). Si le client utilise un autre courriel chez Upmind, ses services n'apparaissent pas dans son tableau de bord.

## 2. Refonte de la connexion en trois étapes (demande du propriétaire)

La demande du propriétaire :

1. Inscription gratuite par courriel.
2. Vérifier le téléphone une seule fois, avant le premier paiement.
3. Proposer une passkey après le paiement.

Le téléphone reste un moyen de récupération.

### 2.1 Étape 1, inscription gratuite par courriel : **déjà faite sur `main`**

Elle a été faite par l'ordre du propriétaire du 2026-11-12 (`docs/EMAIL_GOOGLE_ONLY_LOGIN.md`). `/register` et `/login` n'offrent que le code courriel et Google. Les routes `sms-login` et `sms-register` répondent 410 tant que `TAKATAK_PHONE_LOGIN` n'est pas `true`.

Mes anciennes notes ne s'appliquent plus. Elles parlaient de réutiliser le code courriel maison (`Profile.otpHash`, `createSessionForEmail`) et de son refus `email_not_verified`. Le nouveau parcours passe directement par l'OTP courriel de Supabase.

Écart restant : le propriétaire voulait « nom et courriel ». `/register` demande seulement le courriel et l'acceptation des conditions. Le nom n'est pas demandé. Un compte Google n'a pas de prénom ni de nom dans ses métadonnées, donc le profil affiche la partie avant le @ du courriel jusqu'à ce que la personne le change.

### 2.2 Étape 2, vérifier le téléphone avant le premier paiement : **pas commencée**

- Aucun contrôle « téléphone vérifié » n'existe avant un paiement.
- Il n'y a aucun drapeau `phoneVerifiedAt` dans `prisma/schema.prisma`. Les seules preuves sont `phone_confirmed_at` côté Supabase et `MasterIdentity.primaryPhoneVerified`.
- Les points d'entrée de paiement sur `main` aujourd'hui :
  - `startSocialStripeCheckout` : `src/lib/billing/social/stripe-service.ts:344`
  - `startPlanCheckout` (Growth) : `src/lib/billing/growth/stripe.ts:41`. La PR #461, fusionnée, a modifié ce fichier.
  - `startCreditCheckout` (crédits IA) : `src/lib/billing/ai-credits/stripe.ts:29`
  - `startHockeyMembershipCheckout` : `src/lib/billing/hockey/stripe-service.ts:143`
  - `startFacturationsInvoiceCheckout` : `src/lib/billing/client-invoices/facturations-checkout.ts:29`
  - `startMonitoringCheckout` : `src/lib/monitoring/billing.ts:16`. Il est **nouveau** depuis mes premières notes.
  - Le paiement des forfaits de site web arrive avec la **PR #456**. Il faudra aussi le protéger.
  - Les domaines et l'hébergement se paient chez Upmind. TAKATAK ne peut pas y ajouter de contrôle.
- Piste proposée : ajouter un contrôle commun appelé au début de chacune de ces fonctions. Ajouter le téléphone avec `supabase.auth.updateUser({ phone })`, puis le confirmer avec `verifyOtp({ type: "phone_change" })`. Cela demande que le fournisseur SMS de Supabase (Twilio) soit actif. Le faire **après** la fusion de #456, pour ne pas toucher ses fichiers. La PR #461 est déjà fusionnée.

### 2.3 Étape 3, passkey après paiement : **pas commencée**

Il n'y a aucune trace de WebAuthn ou de passkey dans `src`, `prisma` ou `package.json`. Le propriétaire a choisi une version maison :

- une nouvelle table pour les clés publiques ;
- une bibliothèque standard, par exemple `@simplewebauthn/server` et `@simplewebauthn/browser`.

Il faut une migration Prisma approuvée par le propriétaire avant tout déploiement.

### 2.4 Anciens comptes inscrits seulement par téléphone

Le propriétaire avait choisi : « Garder SMS + demander courriel ». Mais depuis l'ordre du 2026-11-12, la connexion par téléphone est coupée. Ces clients **ne peuvent plus se connecter** tant que `TAKATAK_PHONE_LOGIN` n'est pas remis à `true` ou qu'ils n'ont pas ajouté un courriel (`docs/EMAIL_GOOGLE_ONLY_LOGIN.md`, « Off, not removed »).

C'est une décision à prendre par le propriétaire (voir section 3).

### 2.5 Documents qui disent encore « téléphone d'abord »

`docs/mimt/README.md` et `docs/mimt/AUTH_AND_CRM.md` disent encore « téléphone d'abord ». `docs/EMAIL_GOOGLE_ONLY_LOGIN.md` dit explicitement qu'il les remplace jusqu'à nouvel ordre. À aligner quand la refonte sera décidée.

## 3. Ce qui attend le propriétaire

- **Anciens comptes téléphone seulement :** les laisser bloqués pour l'instant, ou rouvrir le SMS pour eux seulement avec `TAKATAK_PHONE_LOGIN` ?
- **Étapes 2 et 3 :** feu vert pour commencer, une fois la PR #456 fusionnée ?

## 4. Journal avant – pendant – après (2026-12-03)

Signé : Claude (session cloud festive-newton).

- **Avant.** État lu :
  - `main` `62c03a7c`, soit 8 commits depuis `400eb6e`, tous de documentation `docs(newbuy)`. Aucun ne touche l'authentification, `/checkout`, Upmind, la facturation ou `prisma/schema.prisma`.
  - PR #453 et #456 ouvertes, #460 et #461 fusionnées.
  - Plan : revérifier chaque constat sur ce commit et en ligne, sans écrire de code et sans toucher ces quatre PR.
- **Pendant.** Les vérifications, de l'état d'avant à l'état d'après :
  - Code de vérification dans le navigateur : aucun → aucun.
  - `/register` et `/login` : courriel et Google → inchangé. Vu en ligne : « code envoyé à votre courriel », « Continuer avec Google ».
  - Routes SMS : réponse 410 → inchangé.
  - `/checkout` : script `upmind.app` chargé en ligne → inchangé.
  - Liaison Upmind par courriel seulement (« Never creates one ») → inchangé.
  - « Aucun paiement maintenant » dans le code → inchangé. Ce texte reste non vérifié en direct : il ne s'affiche qu'avec un forfait choisi dans le navigateur.
  - Fonctions de paiement : 6, aux mêmes lignes → inchangé.
  - Contrôle « téléphone vérifié » : 0 → 0.
  - Passkey : 0 → 0.
  - Repli local des demandes de domaine → inchangé.
- **Après.** Aucun constat n'a changé d'état depuis le 2026-12-02. Une erreur de cette note a été corrigée : l'en-tête de révision existe bien sur `/api/health/ready`. Ce qui reste est dans la section 3.
