"use strict";

// Container liveness check (Docker HEALTHCHECK).
//
// This answers one question only: is the web process alive and serving HTTP?
// It deliberately does NOT depend on Postgres or Supabase. A database/Supabase
// slowdown used to make /api/health/ready return 503, the container was marked
// unhealthy after three failed checks, and Traefik then stopped routing every
// URL (including static pages), turning a partial dependency problem into a
// full public outage (see docs/incidents/2026-12-10_takatak-ca_instability.md).
//
// Dependency readiness is still enforced where it belongs: /api/health/ready
// returns HTTP 503 unless database AND Supabase are "ok", and external monitors
// (Guardian, uptime checks) must keep calling it.
const port = process.env.PORT || "3000";
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 5000);

(async () => {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`health HTTP ${response.status}`);
    const data = await response.json();
    if (data?.alive !== true) throw new Error("process not alive");
    process.exitCode = 0;
  } catch (error) {
    console.error("TAKATAK liveness:", error?.message || "unavailable");
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
})();
