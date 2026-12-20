# R2F privacy-rights integration (draft)

This is a source-level implementation on branch `feat/r2f-privacy-rights-20261208`, PR #544. It is not enabled in production and the migration has not been applied to a hosted database.

## API contract

`POST /api/v1/integrations/r2f/privacy` accepts a server-to-server request signed with the existing R2F integration HMAC headers. The body requestId must match `x-event-id`. Client/tenant identity is taken exclusively from `R2F_LEADS_CLIENT_ID`; it is never accepted from the request body.

1. `operation=request_code`: validates email and language (fr/en/es), creates a PostgreSQL challenge and sends a six-digit code through SMTP only. Codes expire after five minutes, maximum three sends per email/client/hour with a 60-second cooldown and five verification attempts. Only a keyed HMAC of the code is stored.
2. `operation=submit_request`: validates the code, consumes the challenge once, creates a request and append-only event row. All reads/writes filter by the configured client UUID.
3. `access`: returns matching R2F lead data when there are at most 500 rows; the request is marked fulfilled. Larger results remain received for manual completion (no partial export is represented as complete).
4. `consent_withdrawal`: immediately sets the R2F lead marketing consent metadata to false and records the number of affected leads.
5. `rectification` and `deletion`: create a verified request with status received. They are not auto-executed because retention exceptions and operator authorization require review.

## PostgreSQL

Migration `20261208010000_r2f_privacy_rights` creates tenant-linked challenges, request records and request events. It has not been applied to staging or production. No MongoDB or direct database connection from R2F is introduced.

## Required runtime configuration (owner action)

- Existing R2F intake integration: `R2F_INTAKE_ENABLED=true`, `R2F_INTEGRATION_ID`, `R2F_INTAKE_WEBHOOK_SECRET`, `R2F_LEADS_CLIENT_ID`.
- SMTP only: `EMAIL_USER`, `EMAIL_PASSWORD` or `GMAIL_APP_PASSWORD`, `SENDER_EMAIL`, `SMTP_HOST`, `SMTP_PORT`.
- R2F server must use the matching integration ID/secret and HTTPS TAKATAK API origin.

No secret values belong in source control or agent-board comments.

## Remaining before certification

- CI and ephemeral PostgreSQL migration/isolation tests must pass on the final PR head.
- Add an authorized staff workflow for rectification/deletion review and completion receipts.
- Define and approve retention periods and recipient/processor disclosure.
- Access scope is currently R2F leads only; additional R2F data stores must be included before claiming a complete data export.
- Email OTP proves mailbox control only; phone-only records and higher-assurance identity verification remain open.
- Owner must configure SMTP and integration secrets, then authorize merge, migration and deployment separately.

## Staff processing workflow

- `GET /api/v1/privacy/requests` and `PATCH /api/v1/privacy/requests` require a client-scoped session with `view_dashboard` and `manage_integrations`, plus a trusted Origin on writes.
- `/dashboard/r2f-privacy` lists tenant-scoped rectification/deletion requests, references, email, request details and append-only events. It is linked from the Leads quick links.
- Staff can move requests through received → processing → fulfilled/rejected. Marking fulfilled requires an explicit confirmation and a detailed audit note; the staff member must actually complete the correction/deletion first.
- Status changes write a request event, AuditLog row and tenant notification. Event rows use a composite (requestId, clientId) foreign key to prevent cross-tenant attachment.

## Current boundaries

- Email OTP proves control of the mailbox only; it is not a government-ID check or a full TAKATAK Auth session. Phone-only records are not covered.
- Access exports include R2F Lead records only and automatically fulfil up to 500 matches; larger sets remain pending for manual completion.
- Marketing-consent withdrawal is applied to matching lead metadata. It does not revoke other consent categories.
- Rectification/deletion are staff-reviewed and manually executed; no automatic deletion is performed.
- Retention periods, processors/recipients, the complete set of data stores, and final privacy contact details require owner verification.
- Migration is source-only; no staging/production migration, merge or deployment has been performed.
