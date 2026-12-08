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

## Owner directive "CORRIGER, PAS AUDITER" — status per defect (branch claude/dashboard-audit-20261208, PR #543)
| # | Defect | Done in code | Still needs (exact) |
|---|---|---|---|
| 1 | Lab absent | `/dashboard/lab` embeds lab.takatak.ca (Open WebUI) in the dashboard, "Lab" in the menu and AI Studio, new-tab fallback; origin from `TAKATAK_LAB_URL` (https only). | Open WebUI must allow framing by takatak.ca and ideally single sign-on (trusted-header/OIDC) on the Lab server; unverified live (no client login, cannot see its frame headers). Owner/infra. |
| 2 | Plugins absent | Not built as a new subsystem: no storage for per-workspace installs exists and a new table needs an owner-approved migration. Connectors made workable instead (see 7). | Owner decision: Plugins = managed Connectors (done in part), or approve a schema migration for a plugin registry. |
| 3 | Social locked | Exact cause found: Social opens only with a valid paid subscription (`ClientSubscription` status/period) or when the workspace UUID is in `SOCIAL_CONNECTION_SETUP_CLIENT_IDS`. The workspaces show "Not assigned" because no subscription rows exist and the env list does not name them. New admin page `/dashboard/admin/workspace-access` lists every workspace, its UUID and state, and prints the exact env line. | Owner: set `SOCIAL_CONNECTION_SETUP_CLIENT_IDS` in Coolify with the owner's own workspaces and redeploy. Real customers: minimum paid plan Social Essential, CAD 20/month before tax (1 brand, 20 posts); nothing was paid. |
| 4 | Food Hub closed | Cause found: Food Hub is native to the dashboard (database `foodhub` schema, one workspace at a time), not foodhub.on2go.ca; it shows "not activated" until a platform owner who owns/admins the restaurants' workspace presses Activate, or `FOOD_HUB_CLIENT_ID` is set. Status shown on the admin page. | Owner: open the restaurants' workspace, then /dashboard/food-hub and press Activate (or set `FOOD_HUB_CLIENT_ID`). Connecting to foodhub.on2go.ca is not how the module is built. |
| 5 | Ads info only | Campaign controls (activate/launch/pause/cancel), linked tools, connector links to real connect pages (earlier commits). | A TAKATAK ADS subscription (or workspace exemption) and publishers seeded in the database; Google/Meta/TikTok/Microsoft Ads need developer tokens and owner authorization. |
| 6 | Reviews | A home-made review page exists at `/r/[slug]` (public funnel). Source connections: Google Business, Facebook, Yelp, Tripadvisor need provider approvals (docs/REVEW_PROVIDER_API_CATALOG.md). | Provider approvals and credentials; walk-through not done. |
| 7 | Connectors | Staff-only "Test connection" on Stripe, Twilio SMS, Cloudflare and Upmind cards: one real read-only API call, result shown (ok / refused / unreachable), never a secret. Unit-tested with a mocked provider (`qa:connector-probes`). Not yet run against the real providers: needs the production server environment. | Run the tests on the live Connectors page as platform staff after deploy; Meta, GA4, Search Console etc. need credentials the owner holds. |
| 8 | Facturations | The admin page now lists the exact missing variable names. | Owner: `FACTURATIONS_INTEGRATION_ENABLED=1` plus the origin, issuer, audience, business id and the shared HMAC secret (32+ chars) set in Coolify; no agent creates or reads that secret. |

## 2026-12-08 live reconciliation after merge

- PR #543 was merged as 83a4409c0dd47c7f8382c38129dea3ba32a77f88; #536 and #545 followed; docs-only #547 then advanced main to 7a2f78d240d3f487dca69501aa7899ea4a5522c6.
- The current main exact CI is 48062571817 SUCCESS and artifact validation 48064780515 SUCCESS.
- Guardian runs 48108996046, 48121208332, 48133172796, 48144938806 independently confirm the live X-TAKATAK-Release exactly equals 7a2f78d…, with healthy process/database/Supabase, TLS certificates, login, dashboard access gate and lead intake.
- Therefore #543/#536/#545 are in the currently served release. This is public/anonymous release verification, not an authenticated customer walkthrough.
- Remaining client/provider work remains as in the owner directive table above: real client test account; Lab SSO/framing and Knowledge DNS; Social workspace access/Meta+Threads authorization and approved post; Food Hub activation; Facturations secrets; Ads publishers/subscription; review-provider approvals; Plugins product/migration decision. The exact live release does not close these integrations by itself.

— signé : GPT-6 @ ChatGPT · 2026-12-08 14:42 HNE