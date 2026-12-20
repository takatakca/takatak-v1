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
handoff token with the same key set. The TAKATAK route
`https://takatak.ca/api/integrations/mimt/jwks` is now implemented as the deliberate
merged publisher: it validates the exact Supabase Auth discovery issuer, fetches the
same-origin public Auth JWKS, strips all non-public JWK parameters, checks unique KIDs,
and appends the separate MIMT handoff public key. It returns 503 until the owner
configuration and upstream public keyset are valid. Its in-process cache is five
minutes; MIMT's remote JWKS cache is ten minutes.

After the owner confirms the canonical issuer, both public key families/KIDs, and
the publisher URL, set MIMT `TAKATAK_JWKS_URL` to that exact route and add
`https://takatak.ca` to `TAKATAK_ALLOWED_ENDPOINT_ORIGINS`. Do not change live
Coolify variables or enable the handoff until those values and the live merged
response are independently verified.

## Verification

`npm run qa:mimt-handoff` signs with a key generated on the spot, verifies the
signature and claims MIMT requires (issuer, audience, subject, 60 s lifetime,
jti), and exercises success, rejection, unreachable and invalid input.
No live purchase, no real key, no call to MIMT production.
