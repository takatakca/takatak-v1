import assert from "node:assert/strict";
import test from "node:test";

import {
  assessAuthGate,
  assessCertificate,
  assessLeadIntake,
  assessLiveness,
  assessLoginLanguage,
  assessPageStatus,
  assessReady,
  probeCertificate,
  runLiveSmoke,
  summarize,
} from "./guardian-public-smoke.mjs";

const SHA = "6488d57e24885011034ff95b3578646f39d86ce6";

test("production health stays minimal", () => {
  assert.equal(assessLiveness(200, { status: "ok", app: "TAKATAK", alive: true }).ok, true);
  const leaked = assessLiveness(200, { status: "ok", alive: true, checks: { database: "ok" } });
  assert.equal(leaked.ok, false);
  assert.match(leaked.detail, /exposes/);
});

test("readiness requires both dependencies and a full release SHA", () => {
  const ok = assessReady(200, { ok: true, checks: { database: "ok", supabase: "ok" } }, SHA);
  assert.equal(ok.every((check) => check.ok), true);
  const degraded = assessReady(503, { ok: false, checks: { database: "unavailable", supabase: "ok" } }, SHA);
  assert.equal(degraded.find((check) => check.id === "apex_ready").ok, false);
  assert.equal(degraded.find((check) => check.id === "apex_release").ok, true);
  const missing = assessReady(200, { ok: true, checks: { database: "ok", supabase: "ok" } }, "");
  assert.equal(missing.some((check) => check.id === "apex_release" && !check.ok), true);
});

test("www must present a trusted certificate for that exact name", () => {
  const traefik = assessCertificate("www.takatak.ca", {
    authorized: false,
    authorizationError: "self signed certificate",
    subjectCN: "TRAEFIK DEFAULT CERT",
    altNames: ["39bbddf.traefik.default"],
  });
  assert.equal(traefik.ok, false);
  assert.equal(traefik.blocking, true);
  const apexOnly = assessCertificate("www.takatak.ca", {
    authorized: true,
    subjectCN: "takatak.ca",
    altNames: ["takatak.ca"],
  });
  assert.equal(apexOnly.ok, false);
  const trusted = assessCertificate("takatak.ca", {
    authorized: true,
    subjectCN: "takatak.ca",
    altNames: ["takatak.ca"],
  });
  assert.equal(trusted.ok, true);
});

test("anonymous dashboard must land on login", () => {
  assert.equal(assessAuthGate("https://takatak.ca/login?next=%2Fdashboard").ok, true);
  assert.equal(assessAuthGate("https://takatak.ca/dashboard").ok, false);
});

test("English login on a French URL is visible but not an outage", () => {
  const language = assessLoginLanguage("<h1>Welcome back</h1>");
  assert.equal(language.ok, false);
  assert.equal(language.blocking, false);
  const report = summarize([
    { id: "apex_liveness", ok: true, severity: "P1", blocking: true, detail: "ok" },
    language,
  ]);
  assert.equal(report.ok, true);
  assert.deepEqual(report.blocking, []);
});

test("a missing HTTP status stays blocking and readable", () => {
  const missing = assessPageStatus("www_http", 0);
  assert.equal(missing.ok, false);
  assert.match(missing.detail, /TLS/);
});

test("a blocking failure fails the run", () => {
  const report = summarize([
    { id: "www_certificate", ok: false, severity: "P1", blocking: true, detail: "default cert" },
  ]);
  assert.equal(report.ok, false);
  assert.deepEqual(report.blocking, ["www_certificate"]);
});

test("request intake switched off is a blocking failure", () => {
  const off = assessLeadIntake(503, { ok: false, code: "not_enabled" });
  assert.equal(off.ok, false);
  assert.equal(off.blocking, true);
  assert.match(off.detail, /WEBSITE_LEADS_ENABLED/);
  assert.equal(assessLeadIntake(0, null).ok, false);
  assert.equal(assessLeadIntake(500, { ok: false }).ok, false);
});

test("any refusal of the empty probe other than not_enabled means intake is on", () => {
  assert.equal(assessLeadIntake(403, { ok: false, code: "invalid_request" }).ok, true);
  assert.equal(assessLeadIntake(400, { ok: false, code: "invalid_fields" }).ok, true);
  assert.equal(assessLeadIntake(429, { ok: false, code: "rate_limited" }).ok, true);
});

test("the live probe sends only an empty body to the intake", async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    const json = (status, body, headers = {}) => ({
      status,
      url,
      headers: new Headers(headers),
      text: async () => JSON.stringify(body),
    });
    if (url.endsWith("/api/health")) return json(200, { status: "ok", app: "TAKATAK", alive: true });
    if (url.endsWith("/api/health/ready")) {
      return json(200, { ok: true, checks: { database: "ok", supabase: "ok" } }, { "x-takatak-release": SHA });
    }
    if (url.endsWith("/api/public/website-requests")) return json(503, { ok: false, code: "not_enabled" });
    if (url.endsWith("/dashboard")) return { status: 200, url: "https://takatak.ca/login?next=%2Fdashboard", headers: new Headers(), text: async () => "" };
    return { status: 200, url, headers: new Headers(), text: async () => "<h1>Bon retour</h1>" };
  };
  const connect = (_options, onConnect) => {
    const socket = {
      authorized: true,
      authorizationError: null,
      getPeerCertificate: () => ({ subject: { CN: "takatak.ca" }, subjectaltname: "DNS:takatak.ca, DNS:www.takatak.ca" }),
      end() {},
      on() {},
    };
    queueMicrotask(onConnect);
    return socket;
  };
  const report = await runLiveSmoke({ fetchImpl, connect });
  const intakeCall = calls.find((call) => call.url.endsWith("/api/public/website-requests"));
  assert.equal(intakeCall.init.method, "POST");
  assert.equal(intakeCall.init.body, "{}");
  assert.equal(intakeCall.init.headers.origin, undefined);
  assert.equal(report.ok, false);
  assert.deepEqual(report.blocking, ["lead_intake"]);
});

test("certificate probe rejects a transport timeout instead of hanging", async () => {
  const handlers = {};
  let destroyed = false;
  const connect = () => {
    const socket = {
      on(event, handler) {
        handlers[event] = handler;
        if (event === "timeout") queueMicrotask(handler);
      },
      destroy() {
        destroyed = true;
      },
    };
    return socket;
  };

  await assert.rejects(
    probeCertificate("takatak.ca", connect),
    (error) => error?.code === "ETIMEDOUT",
  );
  assert.equal(destroyed, true);
});

test("health transport failure is reported without aborting later checks", async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    const json = (status, body, headers = {}) => ({
      status,
      url,
      headers: new Headers(headers),
      text: async () => JSON.stringify(body),
    });
    if (url.endsWith("/api/health")) {
      const error = new TypeError("fetch failed");
      error.cause = Object.assign(new Error("connect timeout"), { code: "ETIMEDOUT" });
      throw error;
    }
    if (url.endsWith("/api/health/ready")) {
      return json(200, { ok: true, checks: { database: "ok", supabase: "ok" } }, { "x-takatak-release": SHA });
    }
    if (url.endsWith("/api/public/website-requests")) return json(403, { ok: false, code: "invalid_request" });
    if (url.endsWith("/dashboard")) {
      return { status: 200, url: "https://takatak.ca/login?next=%2Fdashboard", headers: new Headers(), text: async () => "" };
    }
    return { status: 200, url, headers: new Headers(), text: async () => "<h1>Bon retour</h1>" };
  };
  const connect = (_options, onConnect) => {
    const socket = {
      authorized: true,
      authorizationError: null,
      getPeerCertificate: () => ({ subject: { CN: "takatak.ca" }, subjectaltname: "DNS:takatak.ca, DNS:www.takatak.ca" }),
      end() {},
      on() {},
    };
    queueMicrotask(onConnect);
    return socket;
  };

  const report = await runLiveSmoke({ fetchImpl, connect });
  assert.equal(report.ok, false);
  assert.deepEqual(report.blocking, ["apex_liveness"]);
  assert.match(report.checks.find((check) => check.id === "apex_liveness").detail, /ETIMEDOUT/);
  assert.equal(report.checks.find((check) => check.id === "apex_ready").ok, true);
  assert.equal(calls.some((call) => call.url.endsWith("/dashboard")), true);
});

test("readiness transport failure is reported and later public checks still run", async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    const json = (status, body, headers = {}) => ({
      status,
      url,
      headers: new Headers(headers),
      text: async () => JSON.stringify(body),
    });
    if (url.endsWith("/api/health")) return json(200, { status: "ok", app: "TAKATAK", alive: true });
    if (url.endsWith("/api/health/ready")) {
      const error = new TypeError("fetch failed");
      error.cause = Object.assign(new Error("connect timeout"), { code: "ETIMEDOUT" });
      throw error;
    }
    if (url.endsWith("/api/public/website-requests")) return json(403, { ok: false, code: "invalid_request" });
    if (url.endsWith("/dashboard")) {
      return { status: 200, url: "https://takatak.ca/login?next=%2Fdashboard", headers: new Headers(), text: async () => "" };
    }
    return { status: 200, url, headers: new Headers(), text: async () => "<h1>Bon retour</h1>" };
  };
  const connect = (_options, onConnect) => {
    const socket = {
      authorized: true,
      authorizationError: null,
      getPeerCertificate: () => ({ subject: { CN: "takatak.ca" }, subjectaltname: "DNS:takatak.ca, DNS:www.takatak.ca" }),
      end() {},
      on() {},
    };
    queueMicrotask(onConnect);
    return socket;
  };

  const report = await runLiveSmoke({ fetchImpl, connect });
  assert.equal(report.ok, false);
  assert.deepEqual(report.blocking, ["apex_ready", "apex_release"]);
  assert.match(report.checks.find((check) => check.id === "apex_ready").detail, /ETIMEDOUT/);
  assert.equal(report.checks.find((check) => check.id === "login_page").ok, true);
  assert.equal(report.checks.find((check) => check.id === "dashboard_gate").ok, true);
  assert.equal(calls.some((call) => call.url.endsWith("/api/public/website-requests")), true);
});


function healthyFixture(url) {
  const headers = new Headers();
  let body = {};
  let status = 200;
  let finalUrl = url;
  if (url.endsWith("/api/health")) body = { status: "ok", app: "TAKATAK", alive: true };
  if (url.endsWith("/api/health/ready")) {
    body = { ok: true, checks: { database: "ok", supabase: "ok" } };
    headers.set("x-takatak-release", SHA);
  }
  if (url.endsWith("/dashboard")) finalUrl = "https://takatak.ca/login?next=%2Fdashboard";
  if (url.endsWith("/api/public/website-requests")) { status = 403; body = { code: "invalid_request" }; }
  return { status, url: finalUrl, headers, text: async () => JSON.stringify(body) };
}
function trustedConnect(_options, onConnect) {
  const socket = {
    authorized: true,
    getPeerCertificate: () => ({ subject: { CN: "takatak.ca" }, subjectaltname: "DNS:takatak.ca, DNS:www.takatak.ca" }),
    end() {}, on() {},
  };
  queueMicrotask(onConnect);
  return socket;
}
for (const [path, expected] of [
  ["/api/health", ["apex_liveness"]],
  ["/api/health/ready", ["apex_ready", "apex_release"]],
  ["/login?lang=fr", ["login_page"]],
  ["/api/public/website-requests", ["lead_intake"]],
]) {
  test("interrupted HTTP body remains blocking: " + path, async () => {
    const calls = [];
    const report = await runLiveSmoke({ connect: trustedConnect, fetchImpl: async (url) => {
      calls.push(url);
      const response = healthyFixture(url);
      if (url.endsWith(path)) response.text = async () => { throw Object.assign(new Error("private detail"), { code: "ECONNRESET" }); };
      return response;
    } });
    assert.equal(report.checks.length, 10);
    assert.deepEqual(report.blocking, expected);
    assert.match(JSON.stringify(report), /ECONNRESET/);
    assert.doesNotMatch(JSON.stringify(report), /private detail/);
    assert.equal(calls.length, 6);
    if (path.includes("login")) assert.equal(report.checks.find(c => c.id === "login_language").ok, false);
  });
}
for (const phase of ["headers", "body"]) {
  test("HTTP deadline aborts stalled " + phase + " and continues", async () => {
    let signal;
    const report = await runLiveSmoke({ connect: trustedConnect, timeoutMs: 20, fetchImpl: async (url, init) => {
      const response = healthyFixture(url);
      if (!url.endsWith("/api/health")) return response;
      signal = init.signal;
      if (phase === "headers") return new Promise(() => {});
      response.text = () => new Promise(() => {});
      return response;
    } });
    assert.equal(signal.aborted, true);
    assert.deepEqual(report.blocking, ["apex_liveness"]);
    assert.match(report.checks.find(c => c.id === "apex_liveness").detail, /ETIMEDOUT/);
    assert.equal(report.checks.length, 10);
  });
}
