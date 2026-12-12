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
| 01:09:35–01:13:38 | ready 7×200 / 3×503 / 4 timeouts; login 8×200 / 6 timeouts. Final header HTTP 200, release a6b859ba. |
| 01:19:27–01:22:26 | ready 6×503 / 2 timeouts / 0×200 (15–30 s spacing); login 4×503 / 3 timeouts. Seven consecutive 503s from 01:21:07; down, not merely slow. |
| 01:53:46–01:57:05 | ready 7×200 (0.4–9.6 s) / 3×503; login 10×200. |
| 02:02:31–02:05:41 | ready 3×200 / 6×503 / 1 timeout; login 8×200 / 1×503 / 1 timeout. **Mode change:** from 02:03 `/login` answers 200 while `/api/health/ready` answers 503. |
| 02:08:43–02:12:25 | ready 6×200 / 2×503 / 2 timeouts; login 6×200 / 4 timeouts (mostly mode 1). |
| 02:25:06–02:29:20 | ready 3×200 (3.1–7.9 s) / 4×503 / 3 timeouts; login 5×200 (6.7–9.5 s) / 5 timeouts (10 s). Final header read HTTP/2 200, release a6b859ba. No improvement. |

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

## Read-only log checklist for the owner (run on the Coolify host; nothing here restarts or changes anything)

Resource names are placeholders: take the real container id/name from the Coolify `takatak-v1` application page. The app id in `docs/DEPLOYMENT.md` dates from 2026-11-07, so confirm it.

```bash
# 1. Is the container flapping? (status, restart count, health history)
docker ps -a --format 'table {{.Names}}\t{{.Status}}\t{{.RunningFor}}' | grep -i takatak
docker inspect <container> --format 'restarts={{.RestartCount}} oom={{.State.OOMKilled}} exit={{.State.ExitCode}} health={{.State.Health.Status}}'
docker inspect <container> --format '{{range .State.Health.Log}}{{.Start}} exit={{.ExitCode}} {{.Output}}{{"\n"}}{{end}}'   # last health probes and why they failed

# 2. Host pressure around 17:00Z-now
uptime; free -m; df -h /; docker stats --no-stream
dmesg -T | grep -i -E 'out of memory|oom|killed process' | tail -20
journalctl --since '2026-12-10 17:00' -p warning --no-pager | tail -100

# 3. Proxy view (Traefik container name from `docker ps`)
docker logs --since 8h <traefik-container> 2>&1 | grep -i -E 'takatak|no available server|unhealthy|handshake|timeout|502|503' | tail -100
```

How to read it: `OOMKilled=true` or climbing `RestartCount` = container instability; health log entries failing on `database`/`supabase` = cause 2 (readiness gate); `no available server` in Traefik with a healthy-looking container = routing/health-state problem; high load/swap/OOM in `dmesg` with Traefik handshake timeouts = cause 1 (host saturation). Also check the Supabase dashboard (pooler connections, slow queries) for the same window.

## Two failure modes seen (added 02:05Z)

1. **Proxy-level:** ready AND login both 503 (0.2–1 s) or both time out; static `/robots.txt` also affected. Points at the proxy/host (causes 1 and 2).
2. **Readiness-only:** `/login` 200 while `/api/health/ready` 503 (02:03–02:05Z, and earlier 01:55–01:56Z). The app answers, so the application process is up and routed; the 503 comes from the readiness gate, i.e. database or Supabase reported `unavailable` or slow (cause 3). If the container health check uses the same endpoint, this mode can also trigger mode 1 by getting the container marked unhealthy.

Owner check to separate them: the container health log (checklist above) and the Supabase pooler/latency graphs for 01:55–02:05Z.

## Decision note for the owner: decoupling the container health check from DB/Supabase state (proposal, NOT implemented)

Facts read from the repo at main a6b859ba:
- `Dockerfile` L89–90: `HEALTHCHECK --interval=30s --timeout=8s --start-period=90s --retries=3`, command `node scripts/container-healthcheck.cjs`.
- That script calls `http://127.0.0.1:$PORT/api/health/ready` with a 5 s abort and fails unless `ok===true` and `checks.process/database/supabase` are all `ok`.
- `/api/health/ready` pings Postgres with `SELECT 1` and a 2.5 s timeout; a slower answer is reported as `database: unavailable` and the route returns 503.

Consequence (hypothesis, unconfirmed without the container health log): a Supabase/Postgres latency spike longer than 2.5 s makes readiness 503; three consecutive failed checks (about 90 s) mark the container unhealthy, and Coolify/Traefik can then stop routing to it, turning a partial DB problem into a full public outage (mode 1).

Options for the owner (each needs an explicit yes; none is applied):
1. **Liveness-only container check:** make the HEALTHCHECK test the process only (for example a lightweight route or TCP/HTTP 200 on `/api/health`), and keep `/api/health/ready` for external monitors such as Guardian. A DB blip then degrades pages that need the DB but does not remove the container from routing.
2. **Keep the check, relax it:** more retries or a longer interval, and a DB ping timeout above 2.5 s. Smaller change, slower detection of real failures.
3. **Do nothing in code** until the Coolify health log shows which probe actually fails.

Recommendation: read the container health log first (checklist above). If it shows the health check failing on `database`, option 1 is the safer fix. Not a replacement for finding why the DB or host is slow.

## Phase timings, 03:09:49–03:12:48Z (added; read-only, 10 cycles, ready + /robots.txt)

- TCP connect is always instant (about 0.0001 s), but the TLS handshake took 0.2–9.6 s, and 2 of 10 ready probes never finished the handshake (6.8 s, 9.6 s, then timeout). The delay sits before any application code runs, so the slow component is whatever terminates TLS (Traefik/host), not Next.js or the database.
- At 03:12:31 and 03:12:48 `/api/health/ready` AND the static `/robots.txt` both returned 503, with `/robots.txt` TTFB up to 3.4 s. A static file cannot depend on Postgres, so these 503s are proxy-level (no healthy backend, or backend overloaded).
- Reading: the dominant fault is host/proxy saturation or flapping backend health (causes 1 and 2), with DB-driven readiness 503s (mode 2) as a secondary contributor. Still hypotheses: only the host/Traefik/container logs can confirm.
- Release header still `a6b859bab9e5d8e997c9c4648c92fce44ff6f1f1` = main.

## Probe windows 03:18–03:28Z (added)

| Window (UTC) | Result |
|---|---|
| 03:18:15–03:22:21 | ready 0×200 / 4×503 / 6 timeouts; /robots.txt 0×200 / 4×503 / 6 timeouts; TLS 3–9 s or unfinished. Site effectively down about 4 min; static file fails with ready, so proxy/host level. |
| 03:24:31–03:28:14 | ready 1×200 / 5×503 / 4 timeouts; login 2×200 / 3×503 / 5 timeouts. Only one cycle (03:26:03) where both answered 200. Last header HTTP/2 503, release a6b859ba. |

CI on PR head `ae7804df` (this note): success.

### Option comparison, kept current for the coordinator (nothing applied)

| | Fixes proxy/host saturation | Fixes DB-driven unhealthy flapping | Code change | Risk |
|---|---|---|---|---|
| 1. Liveness-only container HEALTHCHECK | No | Yes | Small (script + optionally a light route) | Low; real DB failures no longer remove the container from routing, keep `/api/health/ready` for external monitors |
| 2. Relax retries/timeouts, DB ping > 2.5 s | No | Partly | Tiny | Low, slower failure detection |
| 3. Host-side: free memory/CPU, move or limit co-hosted apps, check Traefik | Yes (if confirmed) | No | None | Needs host access; the most likely main cause given TLS handshake stalls and static 503s |

Evidence so far favours option 3 as the primary fix and option 1 as hardening: TLS handshakes stall before any app code and static files return 503. Option 1 alone will not clear mode 1.

## Full-outage window and partial recovery (added)

| Window (UTC) | Result |
|---|---|
| 03:31:24–03:39:43 | ready 10×200 / 6×503 / 4 timeouts over two windows; login mostly 200. High latency (TLS to 7.5 s, TTFB to 8.7 s). |
| 03:48:02–03:49:57 | `/`, ready, login all 200 (24/24), root 1.2–9.2 s; final header read HTTP/2 503. `www` not testable (blocked by the probing session's network policy, not a site finding). |
| 03:58:11–04:01:16 | **Full outage:** 10 cycles, `/`, `/api/health/ready` and `/login` = 0×200 out of 30; every request 503 (0.2–9.4 s) or timeout (4 root timeouts at 10 s). Last header HTTP/2 503, release a6b859ba. |

Reading: the site alternates between near-normal and full 503 within ten minutes while the release never changes. A 503 on `/` and `/login` together (not only readiness) is a proxy-level "no healthy backend" answer, consistent with the container being marked unhealthy and re-admitted in cycles. This matches the HEALTHCHECK flapping hypothesis; the container health log (checklist above) is the one artefact that would confirm or refute it.

## Windows 04:09–04:46Z (added; result logged here, no email sent per owner order 23:39 EST)

| Window (UTC) | Result |
|---|---|
| 04:09:00–04:12:45 | Sustained outage: 0×200 of 30 (26×503, 4 timeouts). |
| 04:37:31–04:40:06 | 6×200 / 24×503 of 30; all three URLs 200 from 04:39:46. |
| 04:42:14–04:46:01 (12 cycles × 3 URLs = 36) | 29×200, 2×503 (ready 04:42:14 and 04:46:01), 5 root timeouts at 10 s. ready: 10×200/2×503; login 12×200; root 7×200/5 timeouts. Latency: ready/login mostly 0.4–3 s with spikes to 9.7 s; root 1.3–9.7 s. Final header read HTTP/2 200, release `a6b859ba`. |

Context from the coordinator (23:33 EST): a deployment finished and the Coolify app shows `running:unhealthy`, which matches the HEALTHCHECK hypothesis (container unhealthy while the app still answers some requests). Release header unchanged (`a6b859ba` = main), so this deployment was a redeploy of the same commit.

State: improving but NOT proven stable. Stability proof needs a sustained run (for example 30 minutes with no 503/timeout and normal latency), the container health log, and a `healthy` status in Coolify.

### Window 04:48:02–04:53:30Z (14 cycles × 3 URLs = 42 requests; logged only, no email)

Result: 37×200, 3×503 (ready 04:48:02, 04:49:03, 04:51:11), 2 root timeouts/near-timeouts (04:48:02, 04:51:11; root at 04:48:35 and 04:49:57 answered 200 at 10.0 s, i.e. at the client limit). `/login` 14×200. The last 7 cycles (04:51:49–04:53:30) were all 200 with latency 0.4–5 s. Final header read HTTP/2 200, release `a6b859ba`.

Trend: 0/30 (04:09Z) -> 6/30 (04:37Z) -> 29/36 (04:42Z) -> 37/42 (04:48Z). Improving, but errors and 10 s root responses still occur: not proven stable. The proof criterion stays: at least 30 minutes with no 503/timeout, normal latency, and Coolify showing `healthy`.

### Window 04:59:02–05:05:32Z (16 cycles × 3 URLs = 48 requests; logged only, no email)

Result: 40×200 (of which 5 answered at 10.0 s, i.e. at the client limit: root 04:59:59, 05:01:29, 05:03:11, 05:04:19; ready 05:00:44), 8 hard timeouts (04:59:59 ready+login, 05:00:44 root+login, 05:01:56 root, and none after), 0×503 in the cycles. Final header read **HTTP/2 503** (release `a6b859ba`). A clean stretch 05:02:27–05:05:32 (7 cycles) with latency 0.4–7.5 s followed a bad stretch 04:59:59–05:01:56.

Context from the coordinator: at 23:53 EST Coolify showed takatak-v1 `running:healthy`; 7 other apps exited and 16 `running:unknown` remain on the same host (vps1). That is consistent with host-level pressure from co-hosted apps (cause 1).

Status: still NOT proven stable; recovery is intermittent (bad stretches of 2–3 minutes every ~10–15 minutes). CI on #567 heads ddd81b33 and 72ffe20a was `in_progress` at 04:59Z (queued, not failed).

### Window 05:36:28–05:41:55Z (16 cycles × 3 URLs: `/`, `/pricing`, `/api/health/ready` = 48 requests; logged only, no email)

Result: 47×200, 1 root timeout (05:37:45, 10 s). 0×503. `/pricing` 16/16 at 200 (0.7–7.0 s), ready 16/16 at 200 (0.36–4.1 s), root 15/16 at 200 (1.5–7.6 s). The last 12 cycles (05:38:21–05:41:55, about 3.5 min) were fully clean with latency mostly 0.4–3.9 s. Final header read HTTP/2 200, release `a6b859ba` = main. CI on #567 heads 97298fb8 and 72ffe20a: success.

Verdict at 05:42Z: clearly better than 04:09–05:05Z (0/30 -> 6/30 -> 29/36 -> 37/42 -> 40/48 -> 47/48), but durability is NOT proven: the earlier recovery at 03:48Z (24/24) was followed by a 15 min outage, and this clean stretch is only about 3.5 minutes. Proof criterion unchanged: at least 30 minutes without 503/timeout at normal latency, repeated after a quiet interval, plus a stable `healthy` in Coolify. Root latency (1.5–7.6 s) is still slower than `/pricing` and `/api/health/ready`, worth a look once logs are available.

### 30-minute soak 05:45:29–06:15:02Z (89 cycles × 3 URLs: `/`, `/pricing`, `/api/health/ready` = 267 requests, every ~20 s; logged only, no email)

Result: 265×200, **0×503**, 2 hard timeouts (both at 06:14:21, one cycle, two URLs), 3 further answers at the 10 s client limit (05:51:00, 05:54:36, 06:11:37). Latency of the 200s: median 1.0 s, p95 5.7 s, max 10.0 s. Final header read HTTP/2 200, release `a6b859ba` = main. CI on #567 head ee3fc2bb: success. main unchanged.

Verdict at 06:16Z: the long outage pattern (0/30 at 04:09Z, repeated 503 runs) did not recur over 30 minutes; 99.3% of requests succeeded, but the criterion "no 503/timeout and normal latency for 30 minutes" is NOT fully met: one short timeout cycle (06:14:21) and occasional 6–10 s answers remain (p95 5.7 s is above a healthy target of ~2 s). Status: **recovered but degraded and not yet proven stable**; a second soak after a quiet interval, the Coolify `healthy` history, and the host logs are still needed. Cause still not established; do not close the incident.

### Window 06:19:09–06:22:15Z (8 cycles × 5 URLs = 40 requests: `/`, `/pricing`, ready, `/dashboard`, `/login`; logged only, no email)

Result: 36×200 or expected 307, 4 failures: 2 `/login`/root timeouts at 06:19:09 and 06:20:09 (10 s), one `/pricing` answer at 10.0 s (06:20:09). `/dashboard` answers 307 -> `/login?next=%2Fdashboard` on 8/8 (expected for an unauthenticated visitor; the authenticated dashboard cannot be checked without a test account, which is an owner item). `/api/health/ready` 8/8 at 200 (0.44–5.4 s). The last 3 cycles (06:21:42–06:22:15) were fully clean (0.2–2.6 s). Final header HTTP/2 200, release `a6b859ba` = main.

CI on #567 head 0edecfb4 was in progress at 06:19Z (previous head ee3fc2bb: success). Status unchanged: recovered, degraded, not proven stable.

### Window 08:32:41–08:35:24Z, after a new release (logged only, no email)

- **Release changed:** `X-TAKATAK-Release` is now `d8df45db7059afe4b257b29bb9b797d7f353ed0c`, equal to main `d8df45db` (docs-only commits since a6b859ba: #571 instructions, newbuy live-verification note). So the coordinator/owner redeployed between about 06:22Z and 08:32Z; this session did not deploy or restart anything.
- **Probe:** 10 cycles × 4 URLs (`/`, `/pricing`, ready, `/login`) = 40 requests: **40×200, 0×503, 0 timeouts**. Latency: ready 0.28–0.40 s, login 0.47–0.84 s, pricing 0.61–0.92 s, root 0.81–2.6 s (median ~1.3 s). Final header HTTP/2 200 with the new release. This is the first window with every request at 200 and normal latency, versus p95 5.7 s before the redeploy.
- **Branch hygiene:** main merged into the #567 branch (WORKLOG conflict resolved by keeping every line, no history rewrite).
- Verdict: a plausible improvement tied to the redeploy/restart (container health reset or less host pressure), but cause remains NOT established and one clean 3-minute window does not prove stability. Another soak (30 min) and the Coolify `healthy` history are still the proof; the host/container logs are still needed to explain the original flapping.

### 30-minute soak after the redeploy, 08:36:08–09:06:00Z (logged only, no email)

Release `d8df45db` = main. 99 cycles × 4 URLs (`/`, `/pricing`, ready, `/login`) = 396 requests: **396×200, 0×503, 0 timeouts**, no answer near the 10 s limit. Latency of all requests: median 0.64 s, p95 1.84 s, max 3.15 s (before the redeploy: p95 5.7 s, 2 timeouts, 3 answers at 10 s). Final header HTTP/2 200, release `d8df45db7059afe4b257b29bb9b797d7f353ed0c`.

Verdict at 09:07Z: the 30-minute criterion (no 503/timeout, normal latency) is **met for this window**. It is one window; the 03:48Z recovery proved short-lived, so durable stability still needs a later re-soak after a quiet interval and Coolify's `healthy` history. Cause of the original flapping remains unproven (no host/container logs); the post-redeploy improvement is consistent with a container reset or less host pressure.

CI note: #567 merge commit 9c16c955 first failed at the step "Start ephemeral local Supabase" with `failed to bind host port 0.0.0.0:54326/tcp: address already in use` (runner port clash, infrastructure, unrelated to this docs-only change; the lint output is the usual warnings). Failed jobs were re-run once (run 48746302238); result to be read.

### Proof production serves main (09:10Z, logged only, no email)

- `origin/main` = `d8df45db7059afe4b257b29bb9b797d7f353ed0c`.
- Three header reads of `https://takatak.ca/api/health/ready` (09:10:02–09:10:12Z): HTTP/2 200, `X-TAKATAK-Release` and `X-TAKATAK-Revision` both = `d8df45db7059afe4b257b29bb9b797d7f353ed0c`. Production therefore serves main (full 40-hex match). Per docs/DEPLOYMENT.md this header, not a GitHub "skipped" deploy workflow, is the release proof.
- Probe 09:10:21–09:11:24Z, 6 cycles × 4 URLs = 24×200, latency 0.26–2.3 s.
- Audit: re-verified against main `d8df45db`: the only changes since `a6b859ba` are docs (#571, newbuy note); no code changed, so the earlier audit conclusions stand (no safe code lot without Matt's decision). CI for #567 heads 9c16c955 (re-run) and 4cc27bd0 was queued/in progress at 09:10Z.

### Check 09:28–09:30Z (logged only, no email)

main `d8df45db` unchanged (docs-only since a6b859ba). #567: heads 9c16c955, 4cc27bd0 and ff594d0f all CI `success` (the port-clash failure cleared on re-run); mergeable `clean`, still draft. Production header `X-TAKATAK-Release` = `d8df45db7059afe4b257b29bb9b797d7f353ed0c`. Probe 09:28:56–09:30:01Z, 6 cycles × 4 URLs: 24×200, 0.30–2.8 s. Still one soak window only after the redeploy (08:36–09:06Z clean, 396/396); durable stability needs a re-soak after a quiet interval and Coolify `healthy` history.

### Check after a quiet interval, 10:08–10:10Z (logged only, no email)

main `d8df45db` unchanged. Branch diff vs main: only `WORKLOG.md` (+1) and this note (+204), docs only. CI on #567 head cc5b047c: success. Production header `X-TAKATAK-Release` = `d8df45db7059afe4b257b29bb9b797d7f353ed0c` = main. Probe 10:08:54–10:09:58Z, 6 cycles × 4 URLs: 24×200, 0.27–1.6 s. This is about 1 h after the 08:36–09:06Z soak (396/396) with no failure seen at either point and about 1 h 36 min after the 08:32Z first clean window. Evidence of stability is now two clean windows separated by a quiet interval; continuous monitoring (Guardian/uptime) or Coolify `healthy` history is still needed to claim durability, and the cause of the 03:58–04:12Z / 04:37Z flapping is still not established.

### Check 10:34–10:36Z (logged only, no email)

main `d8df45db` unchanged (branch differs from main only by WORKLOG.md and this note). CI on #567 head bf5239b1: success. Production header = `d8df45db7059afe4b257b29bb9b797d7f353ed0c` = main. Probe 10:34:47–10:35:54Z, 6 cycles × 4 URLs: 24×200, 0.34–2.1 s. Third clean window since the ~08:30Z redeploy (08:36–09:06Z soak 396/396; 09:28Z; 10:08Z; 10:34Z), about 2 h after the redeploy with no failure observed. No continuous monitoring or Coolify history available to this session, so durable stability is still an inference; cause of the 03:58–04:37Z flapping still not established.

### Constraints found for the health-check option 1 decision (10:40Z, read-only; no code changed)

If the coordinator chooses option 1 (liveness-only container HEALTHCHECK), the change is not a one-liner:
- `scripts/verify-runtime-readiness.ts` (lines 25–37) asserts that `scripts/container-healthcheck.cjs` contains `data?.checks?.database !== "ok"` and `data?.checks?.supabase !== "ok"`. That is a deliberate contract test ("PASS 9 strict database/Auth readiness combinations and Coolify container contract"), so it would have to be rewritten together with the script, not bypassed.
- `docs/COOLIFY_DIRECT_PRODUCTION.md` (line 36) documents the current design: the web container must not report healthy with an unconfigured database or Supabase admin auth. The intent (do not serve traffic with a broken DB) must be weighed against flapping.
- Editing the script triggers the `Coolify image build` workflow (path filter, builds the image without pushing or deploying), so a PR touching it also needs that workflow green.
- A softer alternative that keeps the contract: keep checking `database`/`supabase`, but make a single failed ready check not mark the container unhealthy (raise `--retries`/`--interval` in the Dockerfile `HEALTHCHECK`), or raise the 2.5 s DB ping timeout in `/api/health/ready`.
- Evidence status: the 03:58–04:37Z flapping coincides with this check's behaviour, but no container health log was available to confirm it, and the site has been clean since the ~08:30Z redeploy. Changing the contract without that log would be a guess, so no branch was prepared.

### Option 1 prepared as a draft PR (10:55Z; not merged, not deployed)

Requested by the coordinator: draft PR [#572](https://github.com/takatakca/takatak-v1/pull/572) from branch `claude/healthcheck-liveness-1781151000` (head 6cd2f1f1, based on main d8df45db). It makes the container HEALTHCHECK liveness-only (`/api/health`, `alive === true`) and rewrites the contract test in `scripts/verify-runtime-readiness.ts` accordingly; `/api/health/ready` is unchanged (still 503 unless database and Supabase are ok) and must stay the Guardian/monitor target. Local checks: contract test PASS, typecheck OK, lint 0 errors, handoff PASS; the script was exercised against a stub server (alive 200 -> exit 0, alive with DB down -> exit 0, 503 -> exit 1, no alive flag -> exit 1). Needs a Coolify redeploy to take effect (owner/coordinator). Trade-off documented in the PR: Coolify "healthy" no longer means "database ready".

### CI result for #572 and production proof (11:09–11:16Z, logged only, no email)

Draft PR #572 head 6cd2f1f1: `build` (Coolify image build) = success and `linux-quality-and-artifact` = success; mergeable state was `unstable` only while checks ran. #567 head 0122e53c: success. Production header `X-TAKATAK-Release` = `d8df45db7059afe4b257b29bb9b797d7f353ed0c` = main (unchanged); probe 11:09:40–11:10:47Z, 6 cycles × 4 URLs: 24×200, 0.29–2.4 s. Pending owner/coordinator: merge #572 (and #567) and Coolify redeploy.

### New fact 13:20Z: scheduler and deploy workflows on main (read-only, logged only, no email)

From the last 30 GitHub Actions runs on `main` (all at `d8df45db`, 09:42Z–11:27Z): `TAKATAK production scheduler` (schedule) = **success** at 10:09:19Z and 11:05:09Z, whereas it had been failing since 2026-12-10T21:25:48Z (the instability window). The scheduler calls production, so this is consistent with the site being reachable again from ~08:30Z. The deploy-related workflows (`TAKATAK Coolify production deploy`, `Build and deploy TAKATAK staging`, `Reconcile TAKATAK staging migrations`, `Validate current TAKATAK production artifact`) are all `skipped` (workflow_run triggers), which is not deployment evidence either way; the release proof remains the `X-TAKATAK-Release` header = main's full SHA. No Guardian run appears in this main-branch slice, so its current result was not read. Owner/coordinator decision unchanged: merge #572/#567 and Coolify redeploy.

### Guardian public smoke, independent corroboration (13:40Z, read-only, logged only, no email)

Latest `TAKATAK GUARDIAN public smoke` runs on main (workflow 418681931), UTC 2026-12-11: 03:35:33 success; **04:35:50 failure, 04:37:13 failure, 05:00:29 failure, 05:01:53 failure**; 05:25:29 success; 05:33:26 (schedule) success; 06:23:14 success. The four failures fall inside the windows where this session's own probes saw the outage (04:37:31–04:39:09Z all 503; 04:59:59–05:01:56Z timeouts), and the successes bracket the recovery (the site was clean from 05:02Z in my probes; Guardian's next run, 05:25Z, passed). This is a second, independent source (GitHub runner, not this session's proxy) confirming that the instability was real and public, and that it ended before 05:25Z. No Guardian run after 06:23Z was in the latest 8; the current state of the site is shown by my probes (24/24 or 16/16 at 200 through 13:38Z) and the `X-TAKATAK-Release` header = main `d8df45db`. CI on #567 head d0219337: success.

### State at 15:21Z and open-PR audit (logged only, no email, nothing merged or deployed)

- main `d8df45db` unchanged; production `X-TAKATAK-Release` = `d8df45db7059afe4b257b29bb9b797d7f353ed0c`.
- #573 (BMBD read-only merchant entitlement scope, head 3da8aabb): CI `linux-quality-and-artifact` success; marked ready for review at 15:21Z (was draft; merge state clean). #572 (6cd2f1f1: `build` + `linux-quality-and-artifact` success) and #567 (fde927d1: success) are ready for review, clean. A "Cursor Approval Agent" check on #567/#572 is `neutral` (informational). None merged or deployed.
- Open-PR audit (23 PRs, read-only): #566, #563, #562, #561, #560, #559, #558 and #551 are `dirty` against current main, and a local `git merge-tree` shows the **only** conflicting file in each is `WORKLOG.md` (additive top-of-file lines after main moved). Their CI was green on their own heads (#566 neutral/skipped/success). #565 is clean and its head moved to e7d6a9fe (updated 05:59Z). #535/#534 clean. #564, #555, #554, #553, #552, #550, #544, #541, #519 report `unknown` (GitHub had not recomputed).
- Safe lot identified but NOT executed (it means pushing merge commits onto other branches): merge `origin/main` into each of the eight `dirty` heads, keep every WORKLOG line, no force-push, then re-read CI. It changes no product code. It is the coordinator's call because it touches their branches and restarts their CI.

### Update 2026-12-12 02:15Z: heads moved by another agent (read-only review, logged only, no email)

- main `d8df45db` unchanged; production `X-TAKATAK-Release` = `d8df45db7059afe4b257b29bb9b797d7f353ed0c`; probe 02:09:17–02:09:41Z 16/16 at 200 (0.26–0.88 s).
- **#567 head is now `618bd4a5`** (was 6bdc5998): one commit from the agent "TAKATAK MARKETING" (2026-12-11 19:07Z) adding `docs/incidents/2026-12-11_takatak-ca_followup.md` (handoff, PR audit, review of #572). CI `success`, clean, not merged.
- **#572 head is now `a9174633`** (was 6cd2f1f1): four commits from the same agent. Instead of reusing `/api/health`, the container check now calls a new **dependency-free `/api/health/live`** route (`{ alive: true }`, no DB/Supabase access), the Dockerfile comment was corrected, `docs/COOLIFY_DIRECT_PRODUCTION.md` documents it, and `scripts/verify-runtime-readiness.ts` gained a subprocess liveness test. This addresses the three review points in the follow-up note (stale Dockerfile comment, dependence on `HEALTH_DETAILS_ENABLED`, test coverage). CI `build` + `linux-quality-and-artifact` success, clean, not merged, not deployed. The new route only exists in production after a merge and Coolify redeploy.
- #573 (BMBD read-only scope, 3da8aabb) unchanged: CI success, clean, ready, not merged.
- Branch hygiene: my local #567 branch was fast-forwarded to `618bd4a5` before this commit, so no history was rewritten.

### Local functional verification of #572 head a9174633 (2026-12-12 02:35Z, read-only, nothing deployed)

Ran the #572 head in a throw-away git worktree with `next dev` on 127.0.0.1:3199 and **no database or Supabase configured**:
- `GET /api/health/live` -> `{"alive":true}` HTTP **200**.
- `GET /api/health/ready` -> `{"ok":false,"checks":{"process":"ok","database":"not_configured","supabase":"not_configured"}}` HTTP **503** (strict readiness unchanged).
- `PORT=3199 node scripts/container-healthcheck.cjs` -> **exit 0** while readiness is 503.
So with this change a dependency outage can no longer mark the container unhealthy, while `/api/health/ready` keeps failing closed for Guardian/monitors. This is the behaviour the 2026-12-11 03:58–04:37Z flapping hypothesis called for. It does not prove that hypothesis (no container health log), and takes effect in production only after merge + Coolify redeploy. The dev server and worktree were stopped/removed; no repository file other than this note changed.
