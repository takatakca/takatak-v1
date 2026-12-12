#!/usr/bin/env node
/**
 * Read-only public probe for takatak.ca.
 * No credentials, no customer data. The only request body is an empty JSON
 * object sent to the request intake without an origin: the server refuses it
 * before reading or storing anything, unless intake is switched off.
 * A blocking failure exits 1. Language drift is reported and does not hide an outage.
 */
import tls from "node:tls";
import { pathToFileURL } from "node:url";

const APEX = "takatak.ca";
const WWW = "www.takatak.ca";
const SHA = /^[0-9a-f]{40}$/;

export function assessLiveness(status, body, transport = null) {
  if (transport) {
    return fail("apex_liveness", "P1", `health transport failed (${transport})`);
  }
  if (status !== 200 || !body || typeof body !== "object") {
    return fail("apex_liveness", "P1", "health endpoint did not return JSON 200");
  }
  const unexpected = Object.keys(body).filter((key) => !["alive", "app", "status"].includes(key));
  if (unexpected.length) {
    return fail("apex_liveness", "P1", `health response exposes ${unexpected.join(", ")}`);
  }
  if (body.status !== "ok" || body.alive !== true) {
    return fail("apex_liveness", "P1", "health is not alive");
  }
  return pass("apex_liveness", "P1", "minimal health JSON");
}

export function assessReady(status, body, release, transport = null) {
  const ready = status === 200
    && body?.ok === true
    && body.checks?.database === "ok"
    && body.checks?.supabase === "ok";
  const sha = String(release || "").trim().toLowerCase();
  return [
    ready
      ? pass("apex_ready", "P1", "database and Supabase ok")
      : fail("apex_ready", "P1", transport ? `readiness transport failed (${transport})` : `readiness HTTP ${status}`),
    SHA.test(sha)
      ? pass("apex_release", "P1", sha)
      : fail(
          "apex_release",
          "P1",
          transport
            ? `release not observed because readiness transport failed (${transport})`
            : "X-TAKATAK-Release is missing or not a full SHA",
        ),
  ];
}

export function assessCertificate(host, observation) {
  const id = host === WWW ? "www_certificate" : "apex_certificate";
  if (!observation || observation.authorized !== true) {
    const reason = observation?.authorizationError || observation?.subjectCN || "untrusted";
    return fail(id, "P1", `certificate rejected (${reason})`);
  }
  const names = (observation.altNames || []).map((name) => name.toLowerCase());
  if (!names.includes(host)) {
    return fail(id, "P1", `certificate names ${names.join(", ") || "(none)"}`);
  }
  if (/traefik default cert/i.test(observation.subjectCN || "")) {
    return fail(id, "P1", "Traefik default certificate");
  }
  return pass(id, "P1", `trusted for ${host}`);
}

export function assessAuthGate(finalUrl, transport = null) {
  if (transport) {
    return fail("dashboard_gate", "P1", `dashboard transport failed (${transport})`);
  }
  let pathname = "";
  try {
    pathname = new URL(finalUrl).pathname;
  } catch {
    return fail("dashboard_gate", "P1", "dashboard response had no URL");
  }
  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return pass("dashboard_gate", "P1", "anonymous dashboard returns to login");
  }
  return fail("dashboard_gate", "P1", `anonymous dashboard stayed on ${pathname}`);
}

export function assessPageStatus(id, status, transport = null) {
  if (status === 200) return pass(id, "P1", "HTTP 200");
  if (!status && transport) return fail(id, "P1", `network failed (${transport})`);
  if (!status) return fail(id, "P1", "no HTTP response before TLS or the network failed");
  return fail(id, "P1", `HTTP ${status}`);
}

export function assessLoginLanguage(html) {
  const source = String(html || "");
  if (/Welcome back/i.test(source)) {
    return fail("login_language", "P2", "login?lang=fr still renders Welcome back", false);
  }
  return pass("login_language", "P2", "French login marker not contradicted", false);
}

/**
 * Every sales path (contact, project, order, transfer, hosting, TAK-TAK request)
 * goes through /api/public/website-requests. When production intake is switched
 * off, each one is refused while every page still answers 200: in November 2026
 * that went unseen for twelve days. Any refusal other than not_enabled means
 * intake is on (the empty probe is turned away before anything is stored).
 */
export function assessLeadIntake(status, body) {
  if (body?.code === "not_enabled") {
    return fail(
      "lead_intake",
      "P1",
      "production refuses every request (503 not_enabled): set WEBSITE_LEADS_ENABLED and WEBSITE_LEADS_CLIENT_ID",
    );
  }
  if (!status || status >= 500) {
    return fail("lead_intake", "P1", `request intake answered HTTP ${status || "none"}`);
  }
  return pass("lead_intake", "P1", `intake on (empty probe refused with HTTP ${status}, nothing stored)`);
}

export function summarize(checks) {
  const flat = checks.flat();
  const blocking = flat.filter((check) => check.blocking && !check.ok).map((check) => check.id);
  return { ok: blocking.length === 0, blocking, checks: flat };
}

function pass(id, severity, detail, blocking = true) {
  return { id, ok: true, severity, blocking, detail };
}

function fail(id, severity, detail, blocking = true) {
  return { id, ok: false, severity, blocking, detail };
}

export async function probeCertificate(host, connect = tls.connect) {
  return new Promise((resolve, reject) => {
    const socket = connect({
      host,
      port: 443,
      servername: host,
      rejectUnauthorized: false,
      timeout: 10_000,
    }, () => {
      const cert = socket.getPeerCertificate();
      const alt = String(cert.subjectaltname || "");
      resolve({
        authorized: socket.authorized,
        authorizationError: socket.authorizationError || null,
        subjectCN: cert.subject?.CN || "",
        altNames: [...alt.matchAll(/DNS:([^,]+)/g)].map((match) => match[1].trim()),
      });
      socket.end();
    });
    const rejectTransport = (error) => {
      socket.destroy?.();
      reject(error);
    };
    socket.on("error", rejectTransport);
    socket.on("timeout", () => {
      const error = new Error(`TLS timeout for ${host}`);
      error.code = "ETIMEDOUT";
      rejectTransport(error);
    });
  });
}

function transportCode(error) {
  const codes = new Set();
  const seen = new Set();
  const visit = (value) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (typeof value.code === "string" && /^[A-Z0-9_]{1,64}$/.test(value.code)) codes.add(value.code);
    if (Array.isArray(value.errors)) value.errors.forEach(visit);
    if (value.cause && value.cause !== value) visit(value.cause);
  };
  visit(error);
  return [...codes].join(", ") || "network_error";
}

// One deadline covers connection, headers and any required body read.
async function fetchObservation(fetchImpl, url, init = {}, timeoutMs = 10000, readBody = false) {
  const controller = new AbortController();
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = Object.assign(new Error("HTTP deadline exceeded"), { code: "ETIMEDOUT" });
      reject(error);
      controller.abort(error);
    }, timeoutMs);
  });
  try {
    const observation = await Promise.race([deadline, (async () => {
      const response = await fetchImpl(url, { ...init, signal: controller.signal });
      const text = readBody ? await response.text() : "";
      if (!readBody && response.body) await response.body.cancel();
      return { response, text, transport: null };
    })()]);
    return observation;
  } catch (error) {
    controller.abort();
    return { response: null, text: "", transport: transportCode(error) };
  } finally {
    clearTimeout(timer);
  }
}

function parseJson(text) {
  try { return JSON.parse(text); } catch { return null; }
}

function unavailableResponse(url) {
  return {
    status: 0,
    url,
    headers: new Headers(),
    text: async () => "",
  };
}

async function certificateObservation(host, connect) {
  try {
    return await probeCertificate(host, connect);
  } catch (error) {
    return {
      authorized: false,
      authorizationError: `network ${transportCode(error)}`,
      subjectCN: "",
      altNames: [],
    };
  }
}

export async function runLiveSmoke({ origin = `https://${APEX}`, fetchImpl = fetch, connect = tls.connect, timeoutMs = 10000 } = {}) {
  const base = origin.replace(/\/$/, "");
  const healthUrl = `${base}/api/health`;
  const readyUrl = `${base}/api/health/ready`;
  const loginUrl = `${base}/login?lang=fr`;
  const dashboardUrl = `${base}/dashboard`;
  const healthObservation = await fetchObservation(fetchImpl, healthUrl, { redirect: "follow" }, timeoutMs, true);
  const readyObservation = await fetchObservation(fetchImpl, readyUrl, { redirect: "follow" }, timeoutMs, true);
  const loginObservation = await fetchObservation(fetchImpl, loginUrl, { redirect: "follow" }, timeoutMs, true);
  const dashboardObservation = await fetchObservation(fetchImpl, dashboardUrl, { redirect: "follow" }, timeoutMs);
  const health = healthObservation.response || unavailableResponse(healthUrl);
  const ready = readyObservation.response || unavailableResponse(readyUrl);
  const login = loginObservation.response || unavailableResponse(loginUrl);
  const dashboard = dashboardObservation.response || unavailableResponse(dashboardUrl);
  const loginHtml = loginObservation.text;
  const [apexCert, wwwCert] = await Promise.all([
    certificateObservation(APEX, connect),
    certificateObservation(WWW, connect),
  ]);
  const wwwObservation = await fetchObservation(fetchImpl, `https://${WWW}/`, { redirect: "manual" }, timeoutMs);
  const wwwStatus = wwwObservation.response?.status || 0;
  const intakeObservation = await fetchObservation(fetchImpl, `${base}/api/public/website-requests`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: "{}", redirect: "manual",
  }, timeoutMs, true);
  const intakeStatus = intakeObservation.response?.status || 0;
  const intakeBody = parseJson(intakeObservation.text);
  const readyChecks = assessReady(
    ready.status,
    parseJson(readyObservation.text),
    ready.headers.get("x-takatak-release"),
    readyObservation.transport,
  );
  return summarize([
    assessLiveness(health.status, parseJson(healthObservation.text), healthObservation.transport),
    ...readyChecks,
    assessCertificate(APEX, apexCert),
    assessCertificate(WWW, wwwCert),
    assessPageStatus("login_page", login.status, loginObservation.transport),
    assessAuthGate(dashboard.url, dashboardObservation.transport),
    assessPageStatus("www_http", wwwStatus, wwwObservation.transport),
    intakeObservation.transport ? fail("lead_intake", "P1", `intake transport failed (${intakeObservation.transport})`) : assessLeadIntake(intakeStatus, intakeBody),
    loginObservation.transport ? fail("login_language", "P2", `language not observed (${loginObservation.transport})`, false) : assessLoginLanguage(loginHtml),
  ]);
}

function writeSummary(report) {
  const lines = [
    "# TAKATAK GUARDIAN — sonde publique",
    "",
    `Résultat : ${report.ok ? "aucune défaillance bloquante" : "défaillance bloquante"}`,
    "",
    "| Contrôle | Gravité | Résultat | Détail |",
    "| --- | --- | --- | --- |",
    ...report.checks.map((check) => `| ${check.id} | ${check.severity} | ${check.ok ? "ok" : "échec"} | ${check.detail} |`),
    "",
  ];
  const markdown = lines.join("\n");
  if (process.env.GITHUB_STEP_SUMMARY) {
    return import("node:fs").then((fs) => fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown));
  }
  return Promise.resolve();
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  if (!process.argv.includes("--live")) {
    console.error("Refusing to call production without --live. Unit tests cover the decisions.");
    process.exit(2);
  }
  const report = await runLiveSmoke();
  report.checkedAt = new Date().toISOString();
  console.log(JSON.stringify(report, null, 2));
  await writeSummary(report);
  process.exit(report.ok ? 0 : 1);
}
