# NEWBUY — finalization evidence checkpoint — 2026-12-10

Signed: GPT-6 @ Chat

## Scope and controls
Read-only audit of NEWBUY / TAKATAK add-ons. No application code, secrets, DNS, migrations, payments, purchases, subscriptions, provider activations, merges, production deployments, or customer records were changed. Matt's approval remains pending; no completion email is authorized.

## Canonical resources
- Repository: [takatakca/takatak-v1](https://github.com/takatakca/takatak-v1)
- Canonical NEWBUY GitHub continuity: [00-NEWBUY-ADDONS.md](https://github.com/takatakca/takatak-v1/blob/main/00-NEWBUY-ADDONS.md)
- Canonical Drive dossier: [00 — NEWBUY — Add-ons TAKATAK — Mission et suivi](https://docs.google.com/document/d/10CIMpXK9rzCAljyh9uExISi4hdZHNCZxUElj7J7EOqY/edit)
- Shared agent board: [foodhubca#105](https://github.com/takatakca/foodhubca/issues/105)

## GitHub evidence
- Current main observed: `a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1`.
- Exact-main GitHub Actions CI run [48162721838](https://github.com/takatakca/takatak-v1/actions/runs/48162721838): `completed / success`.
- Existing Website Monitoring feature PR [#243](https://github.com/takatakca/takatak-v1/pull/243) is closed/merged. Do not recreate its feature work.
- Existing continuity docs and the current open PR set were inspected. No current NEWBUY-specific application-code PR was selected for duplicate work. Open V1 work and owner-gated PRs remain untouched.

## Product / activation gates
The historical public Website Monitoring offer is CA$5/month/site. The product requires existing TAKATAK identity/workspace permissions, explicit consent, and provider-confirmed paid status before an individual domain is enabled. Its documented operational gates remain independent worker, SMTP, external watchdog, per-domain private authorization keys, Stripe Tax/portal/webhook, and a complete authenticated customer flow. Previous NEWBUY checks also reported the Studio worker disabled and did not prove that “Avis” and “Rapports mensuels” share the same persisted source/execution/revision. These are not treated as solved by the current CI run.

## Live verification — blocked, not certified
At 2026-12-10 19:46 HNE, this execution environment could not resolve `takatak.ca` or `v1.takatak.ca`: `curl` returned exit code 6, “Could not resolve host”, for both health endpoints and the apex. The web retrieval layer also could not open those endpoints. Therefore no current HTTP status, `X-TAKATAK-Release`, readiness payload, dashboard login, scheduler receipt, worker, SMTP, watchdog, Stripe flow, or served-SHA equality is certified. Historical reports of `v1.takatak.ca` returning 503 are historical only and are not presented as a fresh probe.

## Direct competitor benchmark
For the uptime-monitoring add-on, **UptimeRobot** is a direct comparator: its official pages describe HTTP/API, DNS, SSL, cron, alerting and status-page monitoring; its public homepage currently advertises 50 free monitors ([monitoring features](https://uptimerobot.com/website-monitoring/), [official homepage](https://uptimerobot.com/)). **Better Stack** is an adjacent, broader comparator with multi-location 30-second checks, Playwright transaction monitoring, cron heartbeats, error screenshots and status pages; its public uptime page advertises 10 free monitors, 10 heartbeats and a status page ([monitoring](https://betterstack.com/website-monitoring), [uptime offer](https://betterstack.com/uptime/)). The plausible TAKATAK differentiators are tenant/workspace isolation, domain-level authorization, centralized TAKATAK identity/billing, and monthly reports—but these claims must be backed by authenticated live evidence before marketing them as fully operational. No competitor account or paid trial was created.

## Next steps / owner gates
1. Restore an authorized network/DNS path and repeat the apex and `/api/health/ready` checks; record the full `X-TAKATAK-Release` value.
2. Require served SHA == approved main SHA, with repeated stable readiness checks, before calling production LIVE.
3. Validate the Monitoring dashboard with an authorized client account and tenant-isolation evidence.
4. Obtain actual worker, SMTP, watchdog, and signed Stripe/provider receipts; demonstrate the “Avis” and “Rapports mensuels” shared source/revision.
5. The owner must configure `CRON_SECRET` from the existing production value in GitHub Actions and verify the scheduler tick; this audit did not access or change secrets.
6. Keep paid enrollment/activation closed until all gates and Matt's explicit approval are satisfied.

## Result
**NOT 100% COMPLETE. NOT LIVE-CERTIFIED.** Main CI passed; production verification is blocked by DNS resolution in this environment. No purchases or payments occurred. Matt's approval remains pending. No “TERMINÉ — NEWBUY” email was sent.

---
