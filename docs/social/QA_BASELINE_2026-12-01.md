# Social and Studio QA baseline — 2026-12-01

Base: `main` at `98f19c62` (merge of PR #462), run in a clean worktree on Claude Code cloud.
Purpose: before changing Social or Studio, separate real regressions from failures that already existed.
Compared against branch `claude/studio-social-delivery-readiness`.

## Result

| Check | `main` 98f19c62 | Branch | Class |
|---|---|---|---|
| `npm run typecheck` | 0 errors | 0 errors | pass |
| 29 suites without a database (`qa:social-*` except those below, `qa:ai-handoff`, `qa:ai-studio-generation`, `qa:billing-exemption`, `qa:social-publishing`) | all pass | all pass (`qa:social-publishing`: 51 → 54 checks) | pass |
| `node --experimental-strip-types --test scripts/studio-*-tests.mjs` (the CI step) | — | 87/87 | pass |
| 10 suites that need PostgreSQL: `qa:social-threads-linked-db`, `qa:social-step5-{pages,canonical,identity,discovery-timeout,capability}`, `qa:social-step6-{sync,routing,reauth}`, `qa:brand-selector` | BLOCKED: `DATABASE_URL missing` | same | blocked by environment |
| `qa:oauth-access-logs` | fails | fails | **pre-existing failure** |
| `scripts/studio-ui-browser-check.mjs` (not in CI) | fails | **passes** (fixed on the branch) | pre-existing, fixed |

**No regression.** The 40 suites end the same on `main` and on the branch.

## The 10 suites that need a database

Six of them run in CI against the ephemeral Supabase:
- `qa:social-step5-pages`, `-canonical`, `-identity`;
- `qa:social-step6-reauth`;
- `qa:brand-selector`;
- `qa:social-threads-linked-db`.

The last finished `main` CI run, 46755719407 on `20e3a47d`, passed.

The other four run nowhere automatically today: `qa:social-step5-discovery-timeout`, `-capability`, `qa:social-step6-sync`, `-routing`.

A plain local PostgreSQL 16 cannot replace the Supabase stack. With the `auth`, `extensions`, `storage` and `realtime` objects stubbed, `prisma migrate deploy` still stops at the `authenticator` role. These suites need `supabase start`, which needs Docker.

## `qa:oauth-access-logs`: cause

1. The npm script lacks `--require ./scripts/register-server-only.cjs`, which every other social suite uses. The verifier therefore stops at the "server-only" guard.
2. With the flag, every check passes except `runtime/ingress_redirects_to_clean_handoff`. That check gets HTTP 500 from an unconfigured local dev server. It depends on the environment.
3. The suite is not in CI.

Proposed fix, not in this PR: add the flag, and run the suite in CI after the ephemeral environment exists.

**Update 2026-12-05.** Fixed on `claude/oauth-access-logs-fix`. The npm script now has the flag. On current `main`, the HTTP 500 is gone and the suite reports 8/8. A second defect was also fixed: the suite stopped only `npx`, so the `next dev` server it spawned stayed alive and the run never exited. The dev server now runs in its own process group, which is stopped as a whole, and the suite exits with its result code. The suite is still not in CI.

## `studio-ui-browser-check.mjs`: cause and fix

It has been broken since `50cb7aa4` (2026-11-14) for three reasons:
- **New imports.** The component now imports `next/link`, `library-policy`, Studio `i18n` and the site language module, and the fixture module map did not provide them.
- **French default.** The site opens in French by default since `e72a2bd6` (2026-11-30).
- **Customer messages.** Raw server messages are now replaced by customer sentences.

The branch fixes the fixture: it adds the modules, a plain-anchor `next/link`, `?lang=en`, and asserts that the raw message stays hidden.
