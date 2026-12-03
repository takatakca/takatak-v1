# Phone2 → Zapier → TAKATAK bridge

Receives telephony events from TAKATAK's own Phone2 line, **(833) 825-2825**,
forwarded by Zapier, and stores them in the generic `integration_events`
table. Stored rows appear in the admin **Integration Events** page
(`/dashboard/admin/integration-events`).

- Endpoint: `POST /api/integrations/phone2/webhook`
  (`src/app/api/integrations/phone2/webhook/route.ts`)
- Logic: `src/lib/integrations/phone2/phone2-webhook.ts`
- Storage: `integration_events` with `provider = "internal"` (the `Provider`
  enum has no `phone2` value and v1 migrations are frozen), `eventType =
  "phone2:<trigger>:<eventId>"`, full normalized fields + the complete raw
  payload under `payload.raw`. Idempotent: a repeated delivery of the same
  event id — or of an identical body when no id is present — is answered
  `200 { duplicate: true }` and stored only once.

## Authentication

Shared-secret header. The receiver compares the `X-Phone2-Webhook-Secret`
header against the `PHONE2_WEBHOOK_SECRET` environment variable
(constant-time comparison). The secret value lives only in the takatak-v1
Coolify env and in the Zap — never in code.

- Secret unavailable → HTTP 503. Missing or unmatched secret → HTTP 401. The receiver checks the secret before reading the body or storing an event.
- Send a JSON object with `Content-Type: application/json`. The body cap is 100,000 bytes.
- HTTP 200 confirms the event is stored or was already recorded. HTTP 503 also covers a temporary database failure. Configure delivery retries or replay the failed Zap run when service is restored.

## Zapier setup (operator)

One Zap per Phone2 trigger you want logged (incoming call completed, missed
call, incoming message, recording completed, transcript completed, …):

1. Trigger: **Phone2** — pick the trigger, connect the TAKATAK workspace.
2. Action: **Webhooks by Zapier → POST**
   - URL: `https://takatak.ca/api/integrations/phone2/webhook`
   - Payload Type: **json**
   - Headers: `X-Phone2-Webhook-Secret` = the same value as
     `PHONE2_WEBHOOK_SECRET` in Coolify.
   - Data: map the trigger's fields. The receiver is alias-tolerant
     (snake_case or camelCase) and always keeps the raw body, but mapping
     these keys gives the cleanest normalized rows:
     `event_type`, `event_id` (or `call_id`), `direction`, `from_number`,
     `to_number`, `started_at`, `duration_seconds`, `recording_url`,
     `transcript_url`.

## After deploy

1. Set `PHONE2_WEBHOOK_SECRET` in the takatak-v1 Coolify env and redeploy.
2. Turn the Zap(s) on and confirm delivery from an authorized call or message to (833) 825-2825.
3. Confirm the row in `/dashboard/admin/integration-events`
   (provider `internal`, eventType starting with `phone2:`).
