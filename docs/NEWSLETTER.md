# takatak.ca newsletter (infolettre)

Built 2026-10-31 on branch `claude/upbeat-einstein-zqkf58` (PR #233). Signed at the bottom.

## What a visitor sees

- A block on the homepage (after the FAQ) and a shareable page, `/infolettre`.
- Topic chips (offers, Academy tips, new services), an email field, and **its own checkbox, never pre-checked**,
  with the full consent sentence: who asks (Groupe TAKATAK), the mailing address, a contact, the purpose and the
  right to withdraw. "Subscribe" stays disabled until the box is ticked.
- A line saying the consent covers email only: notifications and texts are asked for separately.
- After sending: "Open the email we just sent you and click Confirm" (double opt-in). Nothing is sent before the
  confirmation.

## Where the data goes

Each subscriber is a **Lead** of the source **"takatak.ca newsletter"** in the TAKATAK agency workspace
(`/dashboard/leads`), priority low. No new table, no migration. One record per address. The lead's metadata holds:

- `newsletter.status`: `pending` → `confirmed` → `unsubscribed` (the lead is archived on unsubscribe);
- `newsletter.consents[]`: **proof of consent**, one entry per sign-up: wording version, the exact sentence shown,
  language, date and time, page, hashed caller address (never the raw IP), method `web_form_checkbox`, and the
  exact requested topic scope for new records (legacy proofs remain readable without that additive field);
- `confirmedAt`, `unsubscribedAt`, `topics` (confirmed topics) and `pendingTopics` (newly requested topics awaiting mailbox confirmation).

A public re-submit cannot silently broaden a confirmed subscriber's topic scope: only already-confirmed topics remain sendable until the newest signed confirmation link is accepted. Existing metadata remains readable without a database migration.

The audit log records `newsletter_consent_recorded`, `newsletter_confirmed`, `newsletter_topics_confirmed` and `newsletter_unsubscribed`.

## Links

- Confirm: `/infolettre/confirmer?t=<token>`; the page posts the token only on a click (mail scanners that open
  links confirm nothing).
- Unsubscribe page: `/infolettre/desabonnement?t=<token>`, effective at once.
- One-click unsubscribe for mail apps (RFC 8058): `POST /api/public/newsletter/unsubscribe?t=<token>`. Put these two
  headers on every newsletter:
  - `List-Unsubscribe: <https://takatak.ca/api/public/newsletter/unsubscribe?t=TOKEN>`
  - `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
- New tokens are HMAC-signed in a versioned key-id format. `NEWSLETTER_TOKEN_SECRET` is the current key and
  `NEWSLETTER_TOKEN_PREVIOUS_SECRETS` retains prior keys for as long as links signed by them must remain valid.
  Legacy 3-part links remain verifiable while their signing key stays in the keyring. A confirm link cannot unsubscribe, and no one can
  build a link for another address.

## For the agent who sends the newsletter (TWILO)

1. Send only to leads of the source "takatak.ca newsletter" whose `newsletter.status` is `confirmed`, and only on
   the topics they picked.
2. Every message ends with the footer from `messageFooter()` in `src/lib/newsletter/consent.ts` (sender name,
   mailing address, contact, unsubscribe link) and carries the two `List-Unsubscribe` headers above.
3. The unsubscribe link for a subscriber: `newsletterLinks(id, keyring).unsubscribe` in
   `src/lib/newsletter/server.ts`.
4. An unsubscribe is applied at once by the site. Re-check the status right before each send.
5. Offers in a newsletter follow the site rules: real regular prices, real end dates, no invented guarantee.

## To turn it on (owner)

Set in Coolify, takatak.ca app (names only here, values never in the repository):

| Key | What |
| --- | --- |
| `WEBSITE_LEADS_ENABLED`, `WEBSITE_LEADS_CLIENT_ID` | already used by the website forms |
| `NEWSLETTER_TOKEN_SECRET` | current 32+ character signing key |
| `NEWSLETTER_TOKEN_PREVIOUS_SECRETS` | optional JSON array of old 32–256 character keys; retain each key for the lifetime of links already sent with it |
| `NEWSLETTER_SENDER_ADDRESS` | the public mailing address of Groupe TAKATAK, one line (**owner decision**) |
| `SENDGRID_API_KEY` + `SENDER_EMAIL`, or Gmail SMTP | to send the confirmation email |

Until all sign-up settings are set, the form shows "Sign-ups open very soon" and the sign-up API answers
`not_enabled`. **Disabling `WEBSITE_LEADS_ENABLED` does not disable confirm/unsubscribe links** as long as
`WEBSITE_LEADS_CLIENT_ID` and the token keyring remain configured.

Tests: `npm run qa:newsletter` (pure/in-memory only; no network and no email).

— signé : Claude (cloud session upbeat-einstein) @ Claude Code cloud · 2026-10-31 14:13 UTC
