# TAKATAK independent — competitor-gap continuation
Date: 2026-12-13 HNE / 2026-12-14 UTC
Scope: takatak.ca / takatakca/takatak-v1. This is not the separate SEOTAKATAK product.
Status: SOURCE FIX CANDIDATE — production remains NO-GO / NOT 100% LIVE.

## Competitor check — Metricool
Official Metricool materials were reviewed on 2026-12-13:
- Planner: https://metricool.com/planner/ — scheduling, bulk planning, content library, best-time suggestions, team collaboration and approval system; its page also promotes competitor research and a unified inbox.
- Approval workflow: https://metricool.com/approval-system-social-media/ — client sign-off through email links without requiring a Metricool login, reviewer rules (one/all), rejection notes, bulk approvals and roles per brand.
- Team access: https://metricool.com/access-to-team-members-in-metricool/ — manager/editor/content creator/analyst/client roles and custom permissions.
- Product comparison: https://metricool.com/metricool-vs/ — describes competitor analysis, cross-network analytics, unified inbox, reporting, SmartLinks and team workflows.

TAKATAK should preserve its differentiation: Canadian bilingual/local agency service, CAD pricing, native dashboard/ecosystem and its own fulfillment. Do not copy Metricool's positioning or make Metricool a runtime dependency.

## Verified TAKATAK source state at main
Base SHA: d807861abd15748d081d37f6f33cae568382ae65.
- Native social publishing code supports a durable queue/receipt model, approvals, scheduling and reconciliation for Facebook, Instagram, Threads and Bluesky. This is source evidence, not a live provider receipt.
- The Social inbox data loader currently imports Google Business Profile reviews only. It does not ingest Facebook/Instagram private messages or comments, or YouTube comments. The prior UI exposed filters/icons for unsupported message types/platforms.
- Growth Conversations currently reads the tenant-scoped website-chat conversation store. The WhatsApp builder creates a click-to-chat button; it does not sync WhatsApp conversations into this inbox. WhatsApp Business, Messenger and Twilio SMS remain external connectors whose configuration/presence is not proof of a working two-way inbox.
- The prior page/module copy incorrectly described WhatsApp, Messenger and SMS as already unified in one inbox, and showed a generic "live" badge even when no active website-chat widget existed.
- Capability profile marks Meta and Instagram inbox support as not built; provider permissions/app review remain required for future DM/comment integrations.

## Changes in this candidate
- Reword Growth Conversations to describe website chat accurately, identify WhatsApp as click-to-chat only, and label WhatsApp Business/Messenger/SMS as unverified external channels.
- Derive the page badge from whether a website-chat widget is actually active; no database write or provider call.
- Change the Growth module summary to avoid promising a unified WhatsApp/Messenger/SMS inbox.
- Limit Social inbox platform filter to Google Business Profile reviews; remove unsupported private-message/comment filter controls; show a bilingual notice that social DMs/comments are not yet synchronized.
- Add regression assertions to qa:growth-suite so the unsupported claims/filters cannot silently return.

## Production evidence / blockers
The latest direct operational evidence remains:
- main browser run #49207938982: 34/34 public French/English route checks failed with HTTP 503.
- Guardian #49205910050: readiness HTTP 503, missing full release fingerprint, login and lead-intake HTTP 503, dashboard-gate failure.
- Scheduler #49187617368: could not reserve scheduled work (HTTP 503).
- PR #603 exact-head CI #49205460674 and image build #49205460738 succeeded, but PR #603 is OPEN/DRAFT and is not a deployment.
- Production served SHA remains unverified. Coolify read-only operator access and backup/restore/rollback evidence remain unavailable.

Owner/provider gates still open:
1. Authorized read-only Coolify/host logs and identification of the production resource/image/digest/SHA; no restart or configuration mutation.
2. Protected PostgreSQL backup, isolated restore, checksum and rollback/RPO/RTO evidence before any production recovery.
3. Meta/Facebook reauthorization and required scopes; Instagram/Threads publishing scopes and app review; Bluesky reconnection/revalidation.
4. Authenticated tenant A/B and brand-isolation end-to-end proof.
5. One explicitly owner-approved test publication per enabled provider with durable confirmed receipt, remote provider ID and publicly verified permalink.
6. Social DMs/comments require provider permissions, Meta app review and actual sync adapters; WhatsApp Business/Messenger/SMS require verified connector/webhook/delivery flows.
7. Exact deployed release SHA, readiness, public browser journey and natural scheduler receipts after separately authorized release.

## Safety / next action
No email, customer message, external publication, provider action, payment, purchase, reset, secret/environment/DNS change, database mutation, workflow rerun/dispatch, merge, deployment, restart or backup mutation was performed in this task. A draft source PR is not production proof. Next: review the candidate and exact-head CI; owner/operator must restore access and authorize the production recovery and real provider test gates separately.
