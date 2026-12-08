# Dashboard LIVE audit — 2026-12-08 (order of Matt, 2026-12-07)

Branch `claude/dashboard-audit-20261208` from main `53fef8c6`. Signed: Claude Code (cloud, takatak-v1). No secrets in this file.

Rule: every client section must be a working tool on real data, not text, not a sample, not a placeholder.

## Method
Listed all `src/app/dashboard/**/page.tsx` (about 180 routes), read the stubs (under 10 lines), every `ModulePlaceholder` use, and the sections Matt named. "Real tool" = a form/action that writes through a guarded API or service, or a list of real database rows.

## Findings
| Section | State found | Action in this branch |
|---|---|---|
| Ads (`/dashboard/advertising`, `/dashboard/ads`) | Real data (campaigns, KPIs, create-draft form) but a campaign could not be launched, paused or have a creative activated from the dashboard (API existed, no UI). Dead end for the client. | **Converted**: `AdsCampaignControls` (activate / pause creative, launch / pause / resume / cancel campaign) on every campaign row, calling the guarded PATCH routes; server rules (subscription, budget, creative, placement) unchanged and their messages shown. |
| Ads dashboard (`/dashboard/growth/ads-manager`) | Real summary card, but a block of six capability descriptions was text only. | **Converted**: each capability now opens the real tool (campaigns, leads, AI copy, Google Business, lead inbox). |
| Connectors (`/dashboard/growth/connectors`) | Honest status grid, but Google Ads, Meta Ads and TikTok Ads cards had no action (no `managedIn`). Real connect pages exist at `/dashboard/social/{google_ads,meta_ads,tiktok}`. | **Converted**: the three cards now open their real connect page. `qa:growth-suite` taught to resolve `[platform]` dynamic routes. |
| Social media (`/dashboard/social/*`) | Real (542-line workspace, connect pages, posts, calendar). Stubs `social/accounts`, `social/brands` are redirects to real screens. | Not changed. |
| Review page / Review dashboard (`/dashboard/local-listings/reviews`, `/dashboard/growth/reviews`) | Real (QMAPS reply form, review inbox, AI replies). | Not changed in this pass; deeper per-action check still to do. |
| Lab | No route named "lab" or "Local Lab" in the dashboard. Only the design in `docs/TAKATAK_ADS_FOUNDATION.md` ("Local Lab creative prompt"). The working equivalent today is AI Studio (`/dashboard/ai-studio/*`). | **Open — needs the owner to confirm what "Lab" must be**; not invented. |
| Plugins | No route, component or model named "plugin" in the dashboard. | **Open — needs the owner to confirm the definition**; not invented. |
| `ModulePlaceholder` fallbacks (`services`, `growth/pricing`, `integrations`, `staff-only`, AI Studio fallback) | Shown only in non-client or intentionally gated states (draft prices must not be shown to clients, per owner orders). | Kept; listed here so none is mistaken for a finished tool. |
| Redirect stubs (`ads`, `monitoring`, `settings`, `account`, `web-hosting/{blog,analytics,performance}`, `local-listings/photos`, `leads/contacts`) | Aliases to real screens. | None needed. |

## Verified
`tsc --noEmit` clean; eslint clean on the touched folders; `qa:ads` pass; `qa:growth-suite` pass. Live verification is pending: needs merge to main and the served `X-TAKATAK-Release` to equal the merged SHA.

## Remaining
Per-action walk of the review inbox and the social composer on live; the "Lab" and "Plugins" definitions; screens listed in the audit that still read as description (to be re-run page by page: `academy`, `reports/templates`, `leads/sources`, `leads/activities`, `inventory/labels`, `sc4nner`, `beh4vior`).

## Priority 1 — client feedback of 2026-12-07 ("nothing works, your AI does not work, your lab is not connected")
Live checks from the sandbox (no client login available to this agent, so a logged-in walk-through is NOT yet proven):
- `GET /api/takbot/catalog` live: engines connected = anthropic, gemini, mistral, perplexity, groq (openai, xai, deepseek, ollama not connected). AI engines exist.
- `POST /api/ai-studio/generate` unauthenticated → 401 (gated as designed).
- **Finding 1 (fixed in code):** a new client workspace has 0 credits and had to find and click a separate "get my credits" banner; the generate route refused with 402 first. The route now claims the one-time trial grant automatically when the balance is too low (idempotent ledger key; trial engine is economy, groq connected). Not live until merged.
- **Finding 2:** `lab.takatak.ca` is up (Open WebUI sign-in page, 200, checked from the public internet via Firecrawl) but nothing in the dashboard linked to it and it has its own sign-in (no SSO). Added a "Lab" tool card in AI Studio (new tab). Single sign-on or automatic Lab accounts for clients is a separate owner/infra decision (Open WebUI trusted-header or OIDC) — not done, not claimed.
- **Finding 3:** `knowledge.takatak.ca` does not resolve in DNS (docs/DEV-TODO.md 2.1–2.2, owner task). Nothing in the dashboard depends on it today.
- Checks: tsc, eslint, `qa:ai-studio-generation` (11) pass.

## Page-by-page pass (academy, reports/templates, leads/sources, leads/activities, inventory/labels, sc4nner, beh4vior)
| Page | Found | Action |
|---|---|---|
| `reports/templates` | Read-only list of templates; the only advice was "write to the team". | **Converted**: "Build a monthly report now" opens the working builder. |
| `leads/sources` | Read-only cards. | **Converted**: opens the lead inbox, where leads are worked. |
| `leads/activities` | Read-only cards with no way to act. | **Converted**: each activity opens its lead (status, priority, follow-up date, note — real form already on `leads/[id]`). `leadId` added to the summary. |
| `inventory/labels` | Real tool (label studio, permission-gated). | None. |
| `academy`, `sc4nner`, `beh4vior` | Launchers to separate apps with "one secure identity" (`/auth/start`) when `TAKATAK_*_URL` is set; honest "not connected yet" notice when it is not. Whether the variables are set in production cannot be seen from here. | None in code; **owner/ops: confirm the three URLs are set in Coolify**. |
