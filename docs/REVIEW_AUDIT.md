# TAKATAK Review audit — `/audit` (2026-12-15)

Pre-signup public audit in the review section: `/reviews` hero links `/audit`
before the workspace CTA. The French survey captures the business, contact
email/phone, Google profile/review links, rating, negative reviews and
eligibility categories into the existing Lead/CRM/dashboard follow-up
(high priority, follow-up +24h, workspace notification, internal email alert
when configured). The visitor immediately receives the actual report by
email: what can be worked on category by category, what probably stays, no
removal guarantee, pay only after a confirmed removal, then proper review
generation from real customers. Own TAKATAK code and branding, French first,
no price change, no other visual change.

Relay: implementation in `src/lib/website-leads/review-audit.ts`,
`validation.ts` (`review_audit`), `store.ts`, `notify.ts`
(`sendReviewAuditReport`), `src/app/(website)/audit/page.tsx`,
`src/components/reputation/website/review-audit-form.tsx`; checks in
`npm run qa:website-leads`; detail in `docs/WEBSITE_LEAD_CAPTURE.md`.
Activation is the existing website-leads config
(`WEBSITE_LEADS_ENABLED` + `WEBSITE_LEADS_CLIENT_ID`); mail uses the existing
SendGrid/SMTP configuration. Live proof (deploy SHA, `/audit` 200, test lead
+ report email to takatak.ca@gmail.com) is recorded in the PR and registry
after deployment — never claim it from this file alone.

Signed: Taktak
