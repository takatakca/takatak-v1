# EMPLOIDIRECT ↔ TAKATAK master identity bridge

EMPLOIDIRECT uses TAKATAK V1 as the identity and workspace authority. The bridge follows the existing Academy/SC4NNER one-time launch pattern but adds a **tenant gate** required by issue #201.

## Server contract

- `GET /api/experiences/emploidirect/launch?state=<43-char state>`
  - requires an authenticated TAKATAK account;
  - synchronizes the master profile without creating a personal workspace;
  - refuses the launch unless at least one active workspace membership has effective `manage_employment`;
  - creates a random 90-second one-time `ExperienceLaunchCode` with `productCode=emploidirect` and `entitlementCode=emploidirect`;
  - redirects only to the configured EMPLOIDIRECT `/auth/callback`.
- `POST /api/experiences/emploidirect/exchange`
  - server-to-server bearer token only;
  - atomically consumes the launch code once;
  - **re-resolves memberships after consumption**, so suspended memberships, paused/archived clients and explicit permission denials are honored;
  - returns only `masterIdentityId`, display name, product code, entitlement, allowed workspaces `{clientId, clientName, role}` and a short session expiry.
- `POST /api/experiences/emploidirect/workspaces`
  - same service token;
  - revalidates the current active workspace list for a master identity;
  - intended for EMPLOIDIRECT to re-check tenant authorization before authenticated employer operations.

No candidate data, CV, application message, password or master-account email is exported through this bridge.

## Workspace permission

Migration `20261212141500_emploidirect_manage_employment` adds the dedicated `manage_employment` workspace permission. It is separate from `manage_jobs`, which belongs to TAKATAK Studio worker operations.

Default access:
- owner/admin: allowed through the normal full permission set;
- manager: allowed;
- editor/staff/viewer: denied unless a custom role or membership grant explicitly adds `manage_employment`;
- any explicit denial removes access.

Tenant scope always comes from active `ClientMembership` records. A browser-supplied client id is never trusted as authority.

## Required configuration

On TAKATAK V1:
- `EMPLOIDIRECT_EXPERIENCE_CALLBACK_URL=https://emploidirect.ca/auth/callback`
- `TAKATAK_EMPLOIDIRECT_SERVICE_TOKEN=<dedicated high-entropy secret entered by Matt>`

EMPLOIDIRECT must use the same dedicated token server-side for exchange/workspace validation. Never reuse another product token and never expose it to browser code.

## Activation gate

Code and migration may be merged/deployed independently, but the bridge remains fail-closed until:
1. the migration is applied;
2. the callback URL is configured;
3. Matt enters the same dedicated service token on both servers;
4. EMPLOIDIRECT's consumer is deployed;
5. a real authorized workspace login proves tenant selection and revocation.

The bridge does not grant paid access, create subscriptions, or open commercial writes.
