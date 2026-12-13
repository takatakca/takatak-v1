# Social Manager — finalization checkpoint (2026-12-09)

Status: **NOT FINALIZED / LIVE acceptance incomplete**. This is an evidence checkpoint, not a 100% completion claim.

## Historical scope and source of truth (2026-12-09; superseded below)
- Canonical repository: `takatakca/takatak-v1`, branch `main`.
- Current main observed from GitHub: `a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1`.
- Project notes reviewed: `docs/AGENT_HANDOFF.md`, `docs/SOCIAL_PUBLISHING_ENGINE.md`, `AGENTS.md`, `WORKLOG.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`; Drive Social Manager journals dated 2026-12-01 and 2026-12-02 and the 2026-12-05/09 TAKATAK handoff journals.

## Verified source/CI status
- PR #483 merged: publication queue writes valid Prisma `Job.provider = internal`; regression tests prevent social provider names from entering the enum.
- PR #466 merged: shared per-account delivery readiness rule across Studio, AI Studio and Social; unsupported text-only destinations are explicitly review-only.
- PR #484 merged: Threads text/text+image adapter with permission gate, read-back receipt and reconciliation.
- PR #500/#504/#506 and related social fixes are on main per handoff; CI on exact main `a6b859b` passed (run 48162721838).
- These results prove source/CI, not live provider publishing.

## Production evidence and blockers
- Latest recorded Guardian public smoke run 48239172523 passed its public checks at 2026-12-09 05:52 UTC. It observed `X-TAKATAK-Release = 7a2f78d240d3f487dca69501aa7899ea4a5522c6`, not current main `a6b859b...`. Health, database, Supabase, TLS, login and anonymous dashboard gate were healthy on that older served release.
- Exact-main Coolify deploy run 48165209690 (head `a6b859b...`) reached the authenticated deploy request, then failed after 96/96 readiness attempts because the served release header did not match the requested SHA. Logs show HTTP 200 health with DB/Supabase OK, but exact release SHA failed. Therefore current main is not proven live.
- Production scheduler runs 48198093011 and 48208574806 are documented as GitHub-success but returned “Scheduled work was already reserved by another trigger”; no distinct downstream route receipt is established. Re-run only after safe coordination and verify route-level receipts.
- The latest handoff identifies a Browser host-permission blocker for `https://coolify.takatak.ca`; this session cannot inspect/operate the Coolify UI. Do not start competing deploys blindly.
- Owner-controlled provider gates remain: authorize Meta `threads_content_publish` and `instagram_business_content_publish` as applicable; connect an owner-authorized Facebook Page/Instagram/Threads account; approve the first real post; capture remote ID/permalink receipt. Do not publish a test post without an explicitly authorized real account/content.
- Workspace onboarding/configuration still has owner-side dependency `SOCIAL_CONNECTION_SETUP_CLIENT_IDS`; the current dashboard audit records the Social lock cause and the need for Coolify workspace configuration.
- Live browser QA with an authenticated customer workspace, real PostgreSQL Social/Studio route flow, token refresh/reconnect, schedule/cancel/replay, and remote publication receipts are not evidenced in this checkpoint.
- Publishing adapters are implemented only for Facebook, Instagram, Bluesky and Threads. TikTok, YouTube, LinkedIn, Pinterest, X and Google Business may have connect/sync/analytics surfaces, but publishing is explicitly not built for them in the current engine notes.

## Competitor benchmark — HighLevel Social Planner
Official HighLevel documentation describes a Social Planner with a cross-platform planner/calendar, drafts and scheduling, approvals, platform/account/category/type/tag filters, and workflow triggers for approval requested, approved, rejected, scheduled, published and failed posts. It also documents account pre-expiry/expired and post-failed notifications with configurable recipients/templates.
- Notifications: https://help.gohighlevel.com/support/solutions/articles/155000002407
- Social Planner workflow trigger: https://help.gohighlevel.com/support/solutions/articles/155000009162
- Planner setup and capabilities: https://help.gohighlevel.com/support/solutions/articles/155000005063

TAKATAK parity already present in source: approval lifecycle, durable queue, scheduling/cancel/replay protections, provider capability profile, verified receipts/reconciliation design and deduplicated terminal-failure/reconnect alerts. Material gaps versus HighLevel: broader platform publishing coverage, configurable account-expiry notifications, and user-configurable event-triggered workflows. Priority after the P0 LIVE gates: (1) production proof for the existing four publishing adapters; (2) account-expiry alerting and event automation; (3) add providers only with supported official APIs and verified live receipts.

## Historical next actions (superseded; do not execute)
1. Restore authorized Browser/Work host permission or operator access to Coolify; inspect the existing application queue and deployment logs. Do not create a duplicate application or concurrent deployment.
2. Deploy current main `a6b859b...` through the approved Coolify path; require Guardian proof of exact `X-TAKATAK-Release` plus `/api/health/ready` DB/Supabase readiness.
3. Align production `CRON_SECRET` with the Coolify runtime; manually run the documented production scheduler once and verify each Social route's distinct HTTP/result receipt and durable worker outcome (not merely a GitHub green status).
4. Owner completes Meta permissions/account connections and approves a first real publication. Verify the remote permalink/ID and stored receipt; repeat per adapter that is claimed LIVE.
5. Perform authenticated customer-workspace E2E for draft → approval → schedule/publish → receipt → cancel/replay → failure/reconnect, including tenant isolation and real PostgreSQL.
6. Update provider capability matrix and client instructions; keep unsupported networks clearly review-only until their publishing adapters are implemented.

## Change log
- 2026-12-09: read-only verification of current main, exact-main CI, deploy run and latest Guardian proof; competitor benchmark refreshed against official HighLevel support docs. No production secrets, migrations, provider permissions, customer posts, billing or external customer messages changed.
- 2026-12-09: GitHub/Drive handoff updated with this checkpoint. Status remains **NOT FINALIZED**; no completion email sent because the requested 100% LIVE acceptance is not met.


## Correction — exact-main LIVE proof obtained (2026-12-09 17:25 UTC)
- Newer Guardian run 48361493002 supersedes the earlier production-SHA mismatch: `X-TAKATAK-Release` now exactly equals main `a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1`. Guardian reports all public checks passing: health, DB/Supabase, TLS, login, anonymous dashboard gate and lead-intake refusal.
- The current-main deployment gate is now cleared. This still does not prove Social-specific publication or authenticated client-workspace E2E.
- Latest scheduler run 48330113728 (2026-12-09 14:57 UTC) completed GitHub-success but its log says `Scheduled work was already reserved by another trigger.` No distinct downstream Social route receipts are available in that run. Scheduler is still an acceptance blocker.
- Remaining: production scheduler route receipts; owner Meta permissions and authorized provider accounts; first approved real post with remote permalink/ID; authenticated customer workspace E2E across PostgreSQL queue, approval, scheduling, publish, receipt, cancel/replay, failure/reconnect and tenant isolation.
- Correction recorded in Drive Social Manager journal and this GitHub checkpoint. Status remains **NOT FINALIZED**; no completion email sent.


## Superseding checkpoint — 2026-12-11 14:41 EST
Signed: ChatGPT / Taktak. Historical instructions above are retained for audit, not current dispatch instructions. Main and served release d8df45db7059afe4b257b29bb9b797d7f353ed0c match in Guardian 48727887752 job 150249656280 at 19:39:28 UTC. Exact-main CI 48733752379 green, including Social queue/lease/receipt and scheduler tests on ephemeral DB. No redeploy needed on this evidence. Host claims through 12:52 EST and hourly receipts are recorded in #522 comment 7629639754; regular Social route receipts and historical 03:52 UTC slot attribution still missing. Do not dispatch or replay jobs. Studio default-off; owner decision required. Registry 3/15 last known, real posts 0/4. Owner-approved accounts/content, remote IDs, verified public permalinks and durable receipts required; authenticated tenant isolation remains open. Drive admin-disabled; no connector invocation or reconnect this rotation. No email, purchase, reset, production mutation or merge. This replacement documentation branch preserves #555 history without rewriting it or touching shared WORKLOG; #555 remains for coordinator disposition.


## Superseding checkpoint — 2026-12-12 13:31 EST
Signed: GPT-6.2 / ChatGPT. Main a597679f1c2761e6ecc8c2e7a2f8d3b677777728. Existing CI 48988987640, artifact validation 48990196886 and Coolify deploy 48990196851 succeeded; original deploy log attested exact release and strict readiness at 10:25 EST. No redeployment or active probes requested. Prior Social Manager checkpoint #574 comment 7657366309 (13:24 EST, observation cutoff 13:22:55) records 88/88 regular, 22/22 hourly, 44/44 HTTP 200 receipts, zero failures/duplicates; these are inherited documented observations, not fresh SQL in this branch. Real Social publications remain 0/4; last-known registry 3/15 not reclassified. Guardian natural run on new main not yet evidenced. Keep A–G owner/operator gates: approved accounts/content, provider reauthorization and publish scopes, authenticated tenant A/B isolation, confirmed durable remote ID/permalink receipts, host logs, canonical registry, separate social.takatak.ca readiness. No manual replay, dispatch, email, purchase, reset, account change, production access, merge or deployment. This documentation-only successor to #574 preserves historical material and does not change shared WORKLOG.md. Fresh PR CI required; green CI is not Social LIVE acceptance.


## Superseding checkpoint — 2026-12-12 19:50 EST
Signed: ChatGPT / Taktak. Validation base 34218e6c5a2f4fcefb2f108fb676e0555013004a. The 17:38 EST handoff in Drive records HTTP 200 strict readiness on apex/www at this exact SHA, deployment run 49032005090. This is inherited evidence; no live probe or deployment was initiated for this document. Latest canonical Social Manager FINAL #522 comment 7662954707 (19:37 EST) reports 113/113 regular through 19:37, 28/28 hourly through 19:07, 56/56 receipts, no duplicates or failures; these are documented earlier SQL observations, not new SQL in this rotation. Real Social 0/4, no publication receipts, registry remains last-known 3/15. Named gates A–G from prior checkpoint remain open, including provider permission/account/content approval, tenant isolation, receipt proof and separate Social domain readiness. Do not replay or publish. This branch is a documentation-only successor to #580/#574, from exact current main; the document was absent in the complete main tree. All concurrent main files including WORKLOG are preserved. Prior #580 CI 49012777653 is historical; require fresh combined-tree CI. Technical refusal of previous merge remains a hold; no merge or alternative merge route attempted. No RESET, email, purchase, secret, database mutation or deployment.
