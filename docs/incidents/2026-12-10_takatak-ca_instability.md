# Incident: takatak.ca intermittent 503 / slow TLS: read-only evidence, 2026-12-10/11

Signed: Claude Code @ cloud (takatak-v1), branch `claude/stoic-ramanujan-n9mt6v`. **Read-only.** No restart, deploy, merge, migration, payment or credit reset was performed by this agent. Server logs were not accessible from this session (no Coolify/host access), so every cause below is a **hypothesis**, not a finding.

## Live state (UTC, probes from the agent proxy, `curl --max-time 8–12`)

| Window (UTC) | Result |
|---|---|
| ~17:00 → 2026-12-11 00:40 | Intermittent failures all evening (Guardian smoke failures 17:00, 17:01, 19:29, 22:01, 22:04, 22:27, 22:55, 23:22, 23:45; last success seen 23:19:49). |
| 23:04:52–23:11:14 | 3 OK / 25 cycles (worst window; ~4.5 min of 503/timeouts). |
| 23:38:30–23:43:19 | `/robots.txt` (static, no DB): 9×200, 6×503, 5 timeouts. TCP connect ~0.0001 s; TLS handshake 5–7 s or never completes. |
| 00:18:14–00:22:58 | `/api/health/ready` 4×200 (3 slow), 1×503, 9 timeouts; `/login` 4×200, 10 timeouts. |
| 00:28:28–00:31:01 | ready 8×200 / 3×503 / 2 timeouts. Three consecutive 503s on both ready and login at 00:30:45–00:31:01. |
| 00:38:24–00:39:51 (after the owner restart ordered 19:29 EST) | ready 8×200 / 4×503 (00:38:59–00:39:20, four consecutive on ready+login) / 0 timeouts. Latency 0.2–4 s. |
| 00:40:29–00:41:24 | `/robots.txt` 10×200, 0.36–3.7 s (TLS handshake 0.2–2.7 s). |
| 00:48:16–00:51:06 | ready 3×200 / 7×503 / 2 timeouts; login 2×200 / 6×503 / 4 timeouts. Seven consecutive 503s on ready and login 00:48:16–00:49:14: degraded again after the restart. |
| 00:58:40–01:01:45 | ready 9×200 / 3×503 / 2 timeouts (0.4–10 s); login 9×200 / 1×503 / 4 timeouts. Final header read: HTTP 503 with `X-TAKATAK-Release` a6b859ba (the proxy/app answered the header request with 503 while still serving the same release). |

Constant in every successful read: `X-TAKATAK-Release` = `a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1` = `main` (unchanged since 2026-12-08T21:13Z). DNS `takatak.ca` → `31.220.96.134` (stable; this is the Contabo/Coolify server in `docs/COOLIFY_DIRECT_PRODUCTION.md`). Port 80 answers 302 in ~0.45 s. Certificate valid to 2027-01-09. GitHub deploy/staging/migration/validation runs "skipped" at 22:33–22:46Z are not deployment evidence (`docs/DEPLOYMENT.md`).

## What the evidence rules out

- **Not a new release:** same SHA before, during and after.
- **Not (only) a slow route or the database:** the static `/robots.txt` and the TLS handshake are slow or fail too, before any application code runs.
- **Not DNS/TCP:** name lookup and TCP connect are instant even on failing cycles.

## Probable causes (ranked, none confirmed)

1. **Host/proxy saturation on the shared Contabo server.** The same `31.220.96.134` host runs Coolify and its Traefik proxy, and (per `docs/mission-live-100/audit-30-jours.md`) other TAKATAK/related workloads. A slow TLS accept with instant TCP connect is the signature of a starved proxy or CPU/memory pressure (swap, OOM kills, a build or crash-loop competing for CPU).
2. **Health-check flapping.** The container HEALTHCHECK (`scripts/container-healthcheck.cjs`) requires `/api/health/ready` to report both database and Supabase `ok`, and `/api/health/ready` returns 503 otherwise (`docs/COOLIFY_DIRECT_PRODUCTION.md`). If the DB/Supabase round-trip stalls, the container is marked unhealthy, Traefik stops routing and every URL returns the proxy's "no available server" 503 (observed as fast 0.2–0.7 s 503s on both `ready` and `/login`) until the next healthy check. This would explain the clustered 503 bursts but not the slow TLS by itself.
3. **Supabase/Postgres latency or connection exhaustion** feeding cause 2.

Owner report (19:35 EST): after the Coolify restart ordered at 19:29 EST the app still ran internally and crons answered 200, yet the public site stayed down/503. That points at the **proxy/routing/health layer** rather than the application process. The post-restart probes above (no timeouts, but bursts of proxy-style 503) are consistent with it.

## Owner steps (not doable from this session)

1. Coolify `takatak-v1`: container status history, restart count, health-check result log (which probe failed and why), exit codes / OOM kill.
2. Host: CPU, load, memory, swap, disk, `dmesg` OOM entries around 17:00–00:40Z; which other containers use the CPU.
3. Traefik logs for `takatak.ca`: "no available server", backend-unhealthy, TLS handshake timeouts, rate or connection limits.
4. Supabase: pooler connections, slow queries and latency in the same window (to confirm or discard cause 3).
5. If the health check is the trigger, decide with the owner whether readiness should keep gating on live DB/Supabase for the container health check (a code change, not made here).

## Re-verification commands (read-only)

```bash
curl -sI https://takatak.ca/api/health/ready | grep -i -E '^HTTP|x-takatak-release'
curl -s -o /dev/null -w '%{http_code} tcp=%{time_connect} tls=%{time_appconnect} total=%{time_total}\n' --max-time 10 https://takatak.ca/robots.txt
```
