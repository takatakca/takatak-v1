# TAKATAK -> MIMT activation handoff

Purpose: a person who has a TAKATAK account (the identity) is announced to MIMT so
their MIMT account links to it and the line they bought is activated for them,
without depending on any third-party checkout resuming after a login.

## How the purchase connects

1. takatak.ca number picker holds a number through the MIMT public API (10 minutes).
2. The visitor goes to `app.mimt.ca/numero`. MIMT keeps the hold in `sessionStorage`
   (`apps/webphone/src/lib/numberHold.ts`), so signing in does not lose it:
   `afterSignIn()` returns to `/numero` while a hold is pending.
3. MIMT creates the Stripe checkout for the plan and number (`api.checkout`).
4. MIMT signs the person in with the TAKATAK identity (OIDC, `TAKATAK_ISSUER`).
5. TAKATAK announces the activation: `POST /api/integrations/mimt/handoff`
   (signed-in TAKATAK user) -> MIMT `POST /v1/handoff/activations` with a
   60-second RS256 token (`aud=mimt`, single-use `jti`). MIMT stores a one-time
   handoff; the person redeems it with `POST /v1/handoff/claim`, which links
   `workspace_id` / `business_id` to their MIMT telecom account.

This PR adds step 5 on the TAKATAK side: signer, public key route, and the route
the signed-in user triggers. Nothing is sent until it is enabled.

## Owner-only setup (secrets stay on the servers, never in chat or GitHub)

TAKATAK (Coolify):
- `TAKATAK_MIMT_HANDOFF_ENABLED=1`
- `TAKATAK_MIMT_ISSUER` = exactly MIMT's `TAKATAK_ISSUER` value (https URL)
- `TAKATAK_MIMT_HANDOFF_KID` = key id, e.g. `mimt-handoff-1`
- `TAKATAK_MIMT_HANDOFF_KEY_PEM` = a new RSA private key (2048 bits or more), PEM
- `MIMT_API_URL` = `https://api.mimt.ca` (already used by the VoIP dashboard)

MIMT (Coolify, `TAKATAK_JWKS_URL`): MIMT verifies both the sign-in ID token and the
handoff token with the same key set. Point it at a key set that holds the TAKATAK
auth keys and the key published at `https://takatak.ca/api/integrations/mimt/jwks`
(a merged JWKS), or MIMT will reject the handoff. Decide who publishes the merged
set before enabling.

## Verification

`npm run qa:mimt-handoff` signs with a key generated on the spot, verifies the
signature and claims MIMT requires (issuer, audience, subject, 60 s lifetime,
jti), and exercises success, rejection, unreachable and invalid input.
No live purchase, no real key, no call to MIMT production.
