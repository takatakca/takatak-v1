> **Owner constraint — 2026-11-22: no staging, no blanket deployment.** The separate 30-day domain-renewal notice is operator-preview only; see `docs/domain-renewals/LEGACY_30_DAY_NOTICE_PREVIEW_2026-11-22.md`. Never replace an active storefront, customer site or email service. Verify the registrar date, domain holder and customer workspace first. Nothing in this plan authorizes a DNS/MX change or a customer-wide notice.

# Legacy MochaHost transition notice → TAKATAK transfer request

**Updated:** 2026-12-05 · **Signed:** GPT-6 @ ChatGPT

## Current state (verified source vs. live evidence)

- **PR #254 is merged** into `takatakca/takatak-v1`. It added the standalone legacy notice at `deploy/legacy-mochahost/index.html` and public `/transfert` page.
- **PR #386 is merged** (managed-transfer intake enhancements): declared renewal date, email-retention preference, and a clearly separate **CAD 500 one-time managed-transfer service quote + applicable taxes**, subject to a written quote and customer approval. This is not VIP CAD 500/year, annual domain fee CAD 20, or the standard domain transfer product.
- **PR #431 is merged** (French/English page and form copy).
- The previous PR #229 introduced a MochaHost provider-domain portal. It is now merged, but that provider login is **optional provider access only**. It must not be the primary migration CTA or a mandatory gate before a customer can ask TAKATAK for help.
- Latest reviewed main at the time of this update: `b8de99f0c610c5a37d14f6f683fab84ad652ed33` (this is the WORKLOG claim commit; its new CI run was queued at review time). The preceding main `07da0f117e8ad178b806c39ab629bf29223bbaa9` passed full CI run `47579103830` (143/143).
- The latest read-only public-browser run `47577798519` confirmed production SHA `9f5ead944c27470d872ff144fb4e08102922aaa3`, ready/database/Supabase OK, and 32 French/English views. That test set did **not** include `/transfert`; this update adds `/transfert` to the bilingual live browser smoke and asserts the moved-server message, request CTA, domain field, submit control, no password field, and no mandatory MochaHost client-area link. No form is submitted.
- Production deployment of later main was **not proven** in this review. The Coolify production workflow was skipped by the `COOLIFY_TAKATAK_AUTODEPLOY_ENABLED` gate; a separate production-workflow PR #515 is being handled by another active agent. Do not change its branch or deployment secrets from this task.
- **Live Lead Inbox intake is not confirmed.** The last documented production audit (2026-11-20, `docs/proofs/2026-11-20/AUDIT_TAKATAK_CA.md`) found `POST /api/public/website-requests` returning `503 not_enabled`; the operator must confirm the current runtime values and an authorized test lead before claiming live CRM receipt. Never create a fake lead in production as a smoke test.
- The static notice is a **template only**, not published on MochaHost. No DNS, registrar, cPanel, email, Stripe, Coolify or customer website was changed by this work.

## What the customer should experience

The old, specifically approved legacy landing page displays:

> Bonjour, notre serveur a déménagé !
> Nos services et abonnements se poursuivent sur TAKATAK.CA.
> Demander mon transfert.

The button opens **https://takatak.ca/transfert**. The customer can request **site Web seulement, domaine seulement, ou les deux**, give their existing provider, contact details, declared renewal date and email-preservation preference. The form is public; no MochaHost sign-in is required. The request itself is not consent to change DNS, transfer a registrar account, copy files or charge a card.

## Exact legacy hostname is still unidentified

Do **not** guess the target or upload the HTML to a customer website.

- `takatak.ca` is served by `takatakca/takatak-v1` on Coolify, not by the MochaHost account. Do not replace its homepage with this notice.
- `takatakca/takatak` is an older static-export repository published to Vercel preview URLs and has no custom domain; its README explicitly says it does not serve `takatak.ca`.
- The historic MochaHost domain inventory was last reviewed on 2026-11-03 and has not been refreshed against the current provider. It is not authorization to publish a notice.
- No verified record found in this task names the exact old MochaHost hostname that the owner wants to replace. A domain that is in a reseller inventory, expired, or associated with a prior site is not sufficient proof.

**Required before publication:** identify the exact hostname and confirm it is a retired TAKATAK landing/portal, not an active customer storefront, booking/checkout site, WordPress/WooCommerce site, or email service. The owner must approve that exact hostname and the visible notice. If it is a customer-owned site, preserve it and use a separate customer-approved notice process.

## How the public form works

- Route: `src/app/(website)/transfert/page.tsx`.
- Form: `src/components/website/transfer/LegacyTransferRequestForm.tsx`.
- API: `POST /api/public/website-requests`, using the existing secure TAKATAK Lead Inbox intake.
- Category: `legacy-migration`; source page: `/transfert`.
- It records the selected transfer scope, domain, self-reported provider, contact, declared (not registrar-verified) renewal date, email preference and notes.
- Existing origin checks, rate limiting, honeypot, validation and tenant-scoped Lead Inbox/audit behavior apply.
- The form does not request passwords, EPP/auth codes, API keys or card details. It does not create a checkout session or call a registrar/DNS provider.
- The proposed managed-transfer service quote is **CAD 500 one-time + applicable taxes**, subject to a separate written quote and customer approval. No amount is charged by this form. VIP CAD 500/year, domain CAD 20/year and standard registrar-transfer pricing remain separate products.

## Safe publication sequence — no staging

1. Identify the exact old hostname from current MochaHost/cPanel/provider evidence and confirm its current document root and active services.
2. Confirm that the exact entrypoint is retired and not serving a customer site, storefront, booking/checkout, WordPress/WooCommerce or mail service. Check domain ownership and TAKATAK workspace association independently.
3. Preserve a recoverable backup of the exact document root and its current index/configuration. Do not overwrite a live file until the target and rollback are known.
4. Confirm `/transfert` loads in French and English using the read-only browser smoke. Confirm current Lead Inbox feature configuration; only an owner-authorized test lead may verify CRM receipt.
5. Obtain the owner's approval for **that exact hostname**. Then publish the standalone HTML only to that approved retired landing entrypoint, with immediate rollback available.
6. Keep the existing provider account and customer access available for the transition. Do not alter nameservers, A/AAAA/CNAME, MX, SPF, DKIM, DMARC, DNSSEC, email routing or active site destinations as part of showing the notice.
7. For each customer request, reconcile identity, ownership, current invoices/credits, renewal date, service scope and mail preference; send a written quote and obtain approval before any migration, payment or DNS/registrar change.

## Release gates and evidence

- Read-only browser smoke: `TAKATAK public pages in a real browser`; `/transfert` must be checked in FR and EN and must not send a request.
- Focused source QA: `npm run qa:managed-transfer-intake` via `.github/workflows/managed-transfer-intake.yml`; asserts the form, price separation, date validation, mail retention, legacy HTML CTA and no payment/DNS/provider writes.
- Full main CI must pass on the exact revision being reviewed.
- Production SHA must be read from `X-TAKATAK-Release` / `/api/health/ready`; a GitHub merge or skipped deploy job is not deployment proof.
- An authorized test lead must show a real reference in the correct TAKATAK Lead Inbox before live intake is described as working. Do not submit a fake request or trigger a customer email without authorization.
- Only after the exact old hostname is identified and approved may the notice be published. No blanket domain deployment, no staging host, no automatic charge and no customer DNS changes.

**Handoff / signed:** GPT-6 @ ChatGPT · 2026-12-05 · PR #254 merged; follow-up is read-only live route verification and exact-host identification, not a deployment.
