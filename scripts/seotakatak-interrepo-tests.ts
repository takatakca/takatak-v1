import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import {
  createSeoAuditHistoryClient,
  SEO_AUDIT_HISTORY_TIMEOUT_MS,
  SEO_AUDIT_CSV_TIMEOUT_MS,
} from "../src/lib/seo/seotakatak-bridge";
import type { TenantAccess } from "../src/lib/security/tenant-access";

const seoRoot = process.env.SEO_REPO_ROOT;
const key = process.env.SEO_CI_JWT_SECRET;
assert.ok(seoRoot, "SEO_REPO_ROOT is required");
assert.equal(
  key,
  "only-disposable-seo-ci-jwt-key-000000000000000000",
  "Only the disposable CI signing key is accepted.",
);
assert.equal(SEO_AUDIT_HISTORY_TIMEOUT_MS, 28_000);
assert.equal(SEO_AUDIT_CSV_TIMEOUT_MS, 38_000);

const tenantA = "7d87a2c9-fb84-474a-8ccc-43d6fe47605c";
const tenantB = "8d87a2c9-fb84-474a-8ccc-43d6fe47605d";
const siteA = "7d87a2c9-fb84-474a-8ccc-43d6fe47605e";
const siteB = "7d87a2c9-fb84-474a-8ccc-43d6fe476061";
const expiredId = "10000000-0000-4000-8000-000000000001";
const endpoint = "https://seo-ci.invalid";

let output = "";
const server = spawn(
  process.execPath,
  [join(seoRoot, "scripts/serve-audit-history-test.mjs")],
  {
    cwd: seoRoot,
    env: {
      ...process.env,
      SEO_CI_GATEWAY: "http://127.0.0.1:3000",
      SEO_CI_JWT_SECRET: key,
      PORT: "3001",
    },
    stdio: ["ignore", "pipe", "pipe"],
  },
);
server.stdout.on("data", (chunk: Buffer) => {
  output += chunk.toString();
  process.stdout.write(chunk);
});
server.stderr.on("data", (chunk: Buffer) => {
  output += chunk.toString();
  process.stderr.write(chunk);
});
let serverExit: { code: number | null; signal: NodeJS.Signals | null } | null = null;
server.on("exit", (code, signal) => {
  serverExit = { code, signal };
});

async function waitForServer(): Promise<void> {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (serverExit) {
      throw new Error(
        "SEO HTTP test server exited early: " +
          JSON.stringify(serverExit) +
          " " +
          output,
      );
    }
    try {
      const response = await fetch("http://127.0.0.1:3001/health", {
        signal: AbortSignal.timeout(500),
      });
      if (response.ok && (await response.json()).synthetic === true) return;
    } catch {
      // Startup polling is intentionally local and bounded.
    }
    await delay(100);
  }
  throw new Error("SEO HTTP test server did not become ready: " + output);
}

let assertions = 0;
function check(name: string, condition: unknown): void {
  assert.ok(condition, name);
  assertions += 1;
  console.log("ok " + name);
}

function makeClient(
  tenant: string,
  permissions = ["view_dashboard", "view_reports"],
  mode = "client_scoped",
  options: { fetchImpl?: typeof fetch; historyTimeoutMs?: number; csvTimeoutMs?: number; simulateRedirect?: boolean } = {},
) {
  const { simulateRedirect = false, ...clientOptions } = options;
  const access = {
    mode,
    activeClientId: tenant,
    profileId: "synthetic-v1-profile",
  } as unknown as TenantAccess;
  let requests = 0;
  const client = createSeoAuditHistoryClient({
    getAccessContext: async () => ({ access }),
    hasPermission: (_context, permission) => permissions.includes(permission),
    getEndpoint: () => ({ origin: endpoint, key: key! }),
    fetchImpl: async (input, init) => {
      const value = input instanceof Request ? input.url : String(input);
      const source = new URL(value);
      assert.equal(
        source.origin,
        endpoint,
        "V1 bridge must target the configured HTTPS origin.",
      );
      requests += 1;
      assert.equal(init?.method, "GET", "The V1 bridge must use GET only.");
      assert.equal(init?.redirect, "error", "The V1 bridge must refuse redirects.");
      assert.equal(init?.cache, "no-store", "The V1 bridge must disable caching.");
      // The bridge signs the request exactly as production does; only the
      // transport boundary maps the fake HTTPS origin to the isolated HTTP server.
      const target = new URL(
        source.pathname + source.search,
        "http://127.0.0.1:3001",
      );
      if (simulateRedirect) target.searchParams.set("ci_redirect", "1");
      const response = await fetch(target, init);
      let safeSummary: Record<string, unknown> = {};
      try {
        const body = await response.clone().json() as Record<string, unknown>;
        safeSummary = {
          ok: body.ok,
          error: body.error,
          siteId: body.siteId,
          snapshotCount: Array.isArray(body.snapshots) ? body.snapshots.length : null,
          offset: body.offset,
          limit: body.limit,
          hasMore: body.hasMore,
          nextOffset: body.nextOffset,
        };
      } catch {
        const diagnosticText = await response.clone().text();
        safeSummary = {
          body: "non-json",
          contentType: response.headers.get("content-type"),
          byteLength: Buffer.byteLength(diagnosticText, "utf8"),
          startsWithActualCsvHeader: diagnosticText.startsWith('"site_domain"'),
          containsSyntheticSiteDomain: diagnosticText.includes("example.com"),
          prefix: diagnosticText.slice(0, 48),
        };
      }
      console.log("synthetic SEO HTTP response", {
        status: response.status,
        pathname: source.pathname,
        ...safeSummary,
      });
      return response;
    },
    ...clientOptions,
  });
  return {
    client,
    get requests() {
      return requests;
    },
  };
}

async function run(): Promise<void> {
  const seoStore = await import(join(seoRoot!, "src/store.mjs"));
  const seoApp = await import(join(seoRoot!, "src/app.mjs"));
  assert.equal(seoStore.POSTGREST_REQUEST_TIMEOUT_MS, 8_000);
  assert.equal(seoApp.AUDIT_HISTORY_DEADLINE_MS, 26_000);
  await waitForServer();

  const clientA = makeClient(tenantA);
  let before = clientA.requests;
  const page0 = await clientA.client.getSeoAuditHistorySnapshots(siteA, 0);
  console.log("synthetic V1 first page result", {
    kind: page0.kind,
    snapshotCount: page0.kind === "ready" ? page0.page.snapshots.length : null,
    offset: page0.kind === "ready" ? page0.page.offset : null,
    requestCount: clientA.requests - before,
  });
  check(
    "Tenant A reads its own history through the signed V1 bridge and real SEO HTTP route",
    page0.kind === "ready" &&
      page0.page.snapshots.length === 25 &&
      clientA.requests - before === 1,
  );
  check(
    "first page has the expected 25-row cursor",
    page0.kind === "ready" &&
      page0.page.hasMore &&
      page0.page.nextOffset === 25,
  );

  const allA = [...(page0.kind === "ready" ? page0.page.snapshots : [])];
  for (const offset of [25, 50, 75, 100]) {
    const page = await clientA.client.getSeoAuditHistorySnapshots(siteA, offset);
    const expectedCount = offset === 100 ? 0 : 25;
    check(
      "Tenant A pagination offset " + offset,
      page.kind === "ready" &&
        page.page.snapshots.length === expectedCount &&
        page.page.offset === offset &&
        page.page.limit === 25 &&
        (offset < 75
          ? page.page.hasMore && page.page.nextOffset === offset + 25
          : !page.page.hasMore && page.page.nextOffset === null),
    );
    if (page.kind === "ready") allA.push(...page.page.snapshots);
  }
  check(
    "100 active A snapshots are unique and expired snapshot is not visible",
    allA.length === 100 &&
      new Set(allA.map((row) => row.id)).size === 100 &&
      !allA.some((row) => row.id === expiredId),
  );

  const clientB = makeClient(tenantB);
  const pageB = await clientB.client.getSeoAuditHistorySnapshots(siteB, 0);
  check(
    "Tenant B sees only its three synthetic snapshots",
    pageB.kind === "ready" &&
      pageB.page.snapshots.length === 3 &&
      pageB.page.snapshots.every((row) => !allA.some((a) => a.id === row.id)),
  );
  const snapshotB = pageB.kind === "ready" ? pageB.page.snapshots[0]?.id : null;
  assert.ok(snapshotB);

  const crossSite = await clientA.client.getSeoAuditHistorySnapshots(siteB, 0);
  check(
    "Tenant A cannot read Tenant B site",
    crossSite.kind === "unavailable" || crossSite.kind === "unauthorized",
  );

  const noReports = makeClient(tenantA, ["view_dashboard"]);
  before = noReports.requests;
  const deniedReports = await noReports.client.getSeoAuditHistorySnapshots(siteA, 0);
  check(
    "view_reports denial happens before any HTTP request",
    deniedReports.kind === "unauthorized" && noReports.requests === before,
  );
  const noDashboard = makeClient(tenantA, ["view_reports"]);
  check(
    "view_dashboard is independently enforced",
    (await noDashboard.client.getSeoAuditHistorySnapshots(siteA, 0)).kind ===
      "unauthorized",
  );
  const wrongMode = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "selection_required",
  );
  check(
    "non-client-scoped access is refused",
    (await wrongMode.client.getSeoAuditHistorySnapshots(siteA, 0)).kind ===
      "unauthorized",
  );

  before = clientA.requests;
  check(
    "malformed site UUID is rejected before HTTP",
    (await clientA.client.getSeoAuditHistorySnapshots("not-a-uuid", 0)).kind ===
      "unavailable" &&
      clientA.requests === before,
  );
  check(
    "offset 101 is rejected before HTTP",
    (await clientA.client.getSeoAuditHistorySnapshots(siteA, 101)).kind ===
      "unavailable" &&
      clientA.requests === before,
  );

  const snapshotA = page0.kind === "ready" ? page0.page.snapshots[0]?.id : null;
  assert.ok(snapshotA);

  const redirectClient = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "client_scoped",
    { simulateRedirect: true },
  );
  const redirectedHistory = await redirectClient.client.getSeoAuditHistorySnapshots(siteA, 0);
  check(
    "HTTP 302 history response is rejected and never followed",
    redirectedHistory.kind === "unavailable" && redirectClient.requests === 1,
  );
  const redirectedCsv = await redirectClient.client.downloadSeoAuditHistoryCsv(siteA, snapshotA);
  check(
    "HTTP 302 CSV response is rejected and never followed",
    redirectedCsv.kind === "unavailable" && redirectClient.requests === 2,
  );
  before = clientA.requests;
  const csv = await clientA.client.downloadSeoAuditHistoryCsv(siteA, snapshotA);
  console.log("synthetic V1 CSV bridge result", {
    kind: csv.kind,
    byteLength: csv.kind === "ready" ? Buffer.byteLength(csv.csv, "utf8") : null,
    startsWithExpectedCsvHeader: csv.kind === "ready" && csv.csv.startsWith("site_domain,source,coverage,independently_fetched,processed_at,"),
    containsSyntheticSiteDomain: csv.kind === "ready" && csv.csv.includes("example.com"),
    requestCount: clientA.requests - before,
  });
  check(
    "Tenant A downloads its own active snapshot as CSV",
    csv.kind === "ready" &&
      csv.csv.startsWith("site_domain,source,coverage,independently_fetched,processed_at,") &&
      csv.csv.includes("example.com") &&
      clientA.requests - before === 1,
  );
  check(
    "CSV does not disclose the synthetic signing key",
    csv.kind === "ready" && !csv.csv.includes(key!),
  );
  check(
    "Tenant A cannot export a snapshot belonging to Tenant B",
    (
      await clientA.client.downloadSeoAuditHistoryCsv(siteA, snapshotB)
    ).kind === "unavailable",
  );
  check(
    "malformed snapshot UUID is rejected",
    (
      await clientA.client.downloadSeoAuditHistoryCsv(siteA, "bad")
    ).kind === "unavailable",
  );

  const exactlyAtLimit = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "client_scoped",
    {
      fetchImpl: async () =>
        new Response(new Uint8Array(2_000_000), {
          status: 200,
          headers: { "content-type": "text/csv; charset=utf-8" },
        }),
    },
  );
  const atLimit = await exactlyAtLimit.client.downloadSeoAuditHistoryCsv(
    siteA,
    snapshotA,
  );
  check(
    "CSV of exactly 2,000,000 bytes is accepted",
    atLimit.kind === "ready" && atLimit.csv.length === 2_000_000,
  );

  const oversizedStream = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "client_scoped",
    {
      fetchImpl: async () =>
        new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(new Uint8Array(2_000_001));
              controller.close();
            },
          }),
          { status: 200, headers: { "content-type": "text/csv" } },
        ),
    },
  );
  check(
    "stream exceeding 2,000,000 bytes is rejected without Content-Length",
    (
      await oversizedStream.client.downloadSeoAuditHistoryCsv(siteA, snapshotA)
    ).kind === "unavailable",
  );

  const declaredOversized = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "client_scoped",
    {
      fetchImpl: async () =>
        new Response("x", {
          status: 200,
          headers: {
            "content-type": "text/csv",
            "content-length": "2000001",
          },
        }),
    },
  );
  check(
    "declared CSV length above the cap is rejected before streaming",
    (
      await declaredOversized.client.downloadSeoAuditHistoryCsv(siteA, snapshotA)
    ).kind === "unavailable",
  );

  const wrongMime = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "client_scoped",
    {
      fetchImpl: async () =>
        new Response("not csv", {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    },
  );
  check(
    "non-CSV content type is rejected",
    (await wrongMime.client.downloadSeoAuditHistoryCsv(siteA, snapshotA)).kind ===
      "unavailable",
  );

  const badUtf8 = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "client_scoped",
    {
      fetchImpl: async () =>
        new Response(new Uint8Array([0xff]), {
          status: 200,
          headers: { "content-type": "text/csv" },
        }),
    },
  );
  check(
    "invalid UTF-8 CSV is rejected",
    (await badUtf8.client.downloadSeoAuditHistoryCsv(siteA, snapshotA)).kind ===
      "unavailable",
  );

  const abortingFetch: typeof fetch = async (_input, init) =>
    new Promise<Response>((_resolve, reject) => {
      const signal = init?.signal;
      if (!signal) {
        reject(new Error("Missing AbortSignal"));
        return;
      }
      if (signal.aborted) {
        reject(new DOMException("aborted", "AbortError"));
        return;
      }
      signal.addEventListener(
        "abort",
        () => reject(new DOMException("aborted", "AbortError")),
        { once: true },
      );
    });

  const shortHistory = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "client_scoped",
    { fetchImpl: abortingFetch, historyTimeoutMs: 25 },
  );
  check(
    "history request observes its timeout cancellation",
    (
      await shortHistory.client.getSeoAuditHistorySnapshots(siteA, 0)
    ).kind === "unavailable",
  );

  const shortCsv = makeClient(
    tenantA,
    ["view_dashboard", "view_reports"],
    "client_scoped",
    { fetchImpl: abortingFetch, csvTimeoutMs: 25 },
  );
  check(
    "CSV request observes its timeout cancellation",
    (
      await shortCsv.client.downloadSeoAuditHistoryCsv(siteA, snapshotA)
    ).kind === "unavailable",
  );

  console.log(
    "SEOTAKATAK ↔ V1 inter-repo HTTP integration PASS: " +
      assertions +
      " assertions; synthetic tenant fixtures only.",
  );
}

async function main(): Promise<void> {
  try {
    await run();
  } finally {
    if (server.exitCode === null) server.kill("SIGTERM");
    if (server.exitCode === null) {
      await Promise.race([
        new Promise<void>((resolve) => server.once("exit", () => resolve())),
        delay(3_000),
      ]);
    }
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
