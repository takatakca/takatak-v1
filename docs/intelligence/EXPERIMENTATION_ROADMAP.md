# TAKATAK Intelligence OS — V1 implementation checkpoint

Date: 2026-12-05. Product specification: [TAKATAK-Intelligence-OS](https://github.com/takatakca/TAKATAK-Intelligence-OS). Current continuation: [OS issue #2](https://github.com/takatakca/TAKATAK-Intelligence-OS/issues/2), [V1 issue #512](https://github.com/takatakca/takatak-v1/issues/512).

## Important history correction

V1 PR #335 was **closed unmerged on 2026-11-29**. Its helper, tests and CI insertion are not on current `main`; the old branch must not be described as merged or live. The current implementation is a fresh, isolated branch from the December 5 V1 main.

## Current P0 continuation

The implementation is tracked in [PR #518](https://github.com/takatakca/takatak-v1/pull/518), branch `feat/intelligence-experiment-policy-current-main-20261205-v3`. PRs #513 and #514 were superseded.

- `src/lib/intelligence/experiments/policy.ts` is a server-only, pure policy module. It does not read request data, database rows, cookies or environment variables itself.
- It validates experiment IDs, site binding, revisions, traffic percentage, one control variant, 2–5 variant weights, goal key and time window.
- Lifecycle transitions distinguish `manage_services` from `approve_content`; launch/resume require current workspace, active site, existing domain verification and an approval tied to the exact experiment revision.
- Assignment requires an explicitly enabled server flag, running experiment, current revision approval, active domain-verified site, purpose-specific experimentation consent, non-expired consent, no Global Privacy Control, opaque UUID subject and server-only HMAC secret.
- Output contains only experiment/revision/variant and an HMAC assignment-key hash; no raw visitor identifier or secret.
- Synthetic test command: `npm run qa:analytics-experiments`, included in full CI. The [full CI run for the initial PR #518 implementation](https://github.com/takatakca/takatak-v1/actions/runs/47581148788) passed. Review the checks on the current PR commit after each update.
- No dashboard/API, Prisma schema or migration, event persistence, cookie, visitor tracking, provider call, website mutation, AI spend or billing is included. Feature remains unconnected and cannot affect traffic.

## Existing authorities to reuse

| Concern | Canonical V1 implementation |
| --- | --- |
| Active client and permissions | `getServerAccessContext()`, `hasEffectivePermission()` |
| First-party site record | `AnalyticsSite` / `analytics_sites` |
| Domain ownership | `verifySiteDomain()`, DNS TXT or same-domain homepage meta verification |
| Existing traffic reports | `AnalyticsEvent`, Growth Analytics |
| Important privacy constraint | `AnalyticsEvent.visitorHash` rotates daily and must not be reused as a sticky experiment subject |
| AI generation | Existing TAKBOT and provider store |
| AI billing | Existing central AI credit ledger |

## Next phases

1. After exact-head CI and independent review, merge the policy source only through the normal V1 release controls.
2. Implement the P1 experiment schema, manager workflow and audit using the composite tenant/site constraints in the OS repository's data-model design.
3. Add consent-aware sticky assignments and idempotent exposure/conversion events before any website adapter.
4. Add TAKBOT recommendations using only verified analytics/SEO/creative evidence and existing credit/approval systems.
5. Pilot one verified first-party site with a server kill switch, rollback and real conversion proof.

No production database migration without a verified protected backup and reviewed release plan. No staging environment. Do not claim LIVE until authenticated two-tenant tests and the actual Coolify-served SHA confirm it.

## P1a — storage schema (2026-12-06, Taktak)

Migration `prisma/migrations/20261206190000_growth_experiments_p1` adds six server-only tables
(`growth_experiments`, `growth_experiment_variants`, `growth_experiment_approvals`,
`growth_experiment_assignments`, `growth_experiment_events`, `growth_experiment_audits`) and one
composite unique index on `analytics_sites (id, clientId)`. Existing data is untouched.

- Tenant consistency: composite foreign keys bind site, experiment, variant, assignment and event to the same `clientId`.
- Sticky assignment: unique `(experimentId, revision, assignmentKeyHash)`; only a 64-hex HMAC digest is storable.
- Events: unique `(clientId, idempotencyKey)`, one exposure per assignment, conversions require an allowlisted goal key.
- Approvals and audits are append-only; variants are immutable (DB triggers). Tenant removal still cascades.
- RLS enabled, zero anon/authenticated/PUBLIC grants, no PostgREST policies.
- Tested by `npm run qa:growth-experiments-db` on the disposable CI database.

**Not applied to production.** It is intentionally absent from `APPROVED_DEPLOY_MIGRATIONS`; the owner applies it only after a verified protected backup and review. No route, UI, event collection or website change is included.
