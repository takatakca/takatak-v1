import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test, type TestContext } from "node:test";
import { findUpmindCustomerId } from "../src/lib/integrations/upmind/upmind-customers";
import { linkUpmindCustomerForProfile } from "../src/lib/web-hosting/upmind-session-customer";

// This test process has no real provider, profile or database connection.
const email = "a.b+orders@example.test";
const exact = { id: "billing-1", email: ` ${email.toUpperCase()} `, brand_id: "shop" };
const page = { total: 1, data: [exact] };

beforeEach(() => {
  process.env.UPMIND_API_BASE_URL = "https://billing.example.test/api";
  process.env.UPMIND_API_KEY = randomUUID();
  process.env.UPMIND_BRAND_ID = "shop";
  delete process.env.NEXT_PUBLIC_UPMIND_BRAND_ID;
});

function provider(t: TestContext, ...pages: unknown[]) {
  const requests: { method?: string; url: URL }[] = [];
  t.mock.method(globalThis, "fetch", async (input: URL, options: RequestInit) => {
    requests.push({ method: options.method, url: input });
    const next = pages.shift();
    return next instanceof Response ? next : Response.json(next ?? null);
  });
  return requests;
}

test("matches only the complete email and brand across all pages, preserving dots and plus tags", async t => {
  const requests = provider(t,
    { status: "ok", total: 4, data: [
      { ...exact, id: "a", email: "ab+orders@example.test" },
      { ...exact, id: "b", email: "a.b@example.test" },
      { ...exact, id: "c", brand_id: "another" },
    ] },
    { status: "ok", total: 4, data: [{ id: 42, email: exact.email, brand: { id: "shop" } }] },
  );
  assert.equal(await findUpmindCustomerId(`  ${email.toUpperCase()} `), "42");
  assert.deepEqual(requests.map(({ url }) => url.searchParams.get("offset")), ["0", "3"]);
  for (const { method, url } of requests) {
    assert.equal(method, "GET");
    assert.equal(url.pathname, "/api/admin/clients");
    assert.equal(url.searchParams.get("search"), email);
    assert.equal(url.searchParams.get("brand_id"), "shop");
    assert.equal(url.searchParams.get("limit"), "25");
  }
});

test("no lookup without a valid address, configured brand or time remaining", async t => {
  const requests = provider(t, page);
  assert.equal(await findUpmindCustomerId("  "), null);
  assert.equal(await findUpmindCustomerId(email, AbortSignal.abort()), null);
  delete process.env.UPMIND_BRAND_ID;
  assert.equal(await findUpmindCustomerId(email), null);
  assert.equal(requests.length, 0);
});

test("rejects ambiguous, malformed and incomplete responses even after a first-page match", async t => {
  const first = { total: 2, data: [exact] };
  const requests = provider(t,
    first, { total: 2, data: [{ ...exact, id: "billing-2" }] },
    first, first,
    first, { total: 2, data: [] },
    first, { total: 1, data: [] },
    first, new Response("", { status: 503 }),
    { data: [exact] },
    { ...page, status: "error" },
    { ...page, total: 101 },
    { total: 1, data: [{ ...exact, brand_id: null }] },
    { total: 1, data: [{ ...exact, brand: { id: "different" } }] },
    { total: 1, data: [{ ...exact, id: "../billing" }] },
  );
  for (let i = 0; i < 11; i++) assert.equal(await findUpmindCustomerId(email), null);
  assert.equal(requests.length, 16);
});

type Profile = {
  id: string;
  email: string | null;
  status: string;
  upmindClientId: string | null;
  masterIdentity: { primaryEmail: string | null; primaryEmailVerified: boolean } | null;
};

function profileDb(t: TestContext, change: Partial<Profile> = {}) {
  process.env.DATABASE_URL = "postgresql://127.0.0.1:1/mock";
  process.env.PGSSL_REJECT_UNAUTHORIZED = "true";
  const profile: Profile = {
    id: "owner",
    email,
    status: "active",
    upmindClientId: null,
    masterIdentity: { primaryEmail: email, primaryEmailVerified: true },
  };
  const matches = (where: Partial<Profile>) =>
    Object.entries(where).every(([key, value]) => profile[key as keyof Profile] === value);
  const db = {
    clientMembership: { findFirst: async () => ({ clientId: profile.id }) },
    clientSubscription: { createMany: async () => ({ count: 0 }) },
    profile: {
      findUnique: async ({ where }: { where: Partial<Profile> }) => matches(where) ? { ...profile } : null,
      findFirst: async ({ where }: { where: Partial<Profile> }) => matches(where) ? { ...profile } : null,
      updateMany: async ({ where, data }: { where: Profile; data: Partial<Profile> }) => {
        Object.assign(profile, change); // Another request finishes before this one.
        if (!matches(where)) return { count: 0 };
        Object.assign(profile, data);
        return { count: 1 };
      },
    },
  };
  const runtime = globalThis as typeof globalThis & { prisma?: unknown; prismaTlsMode?: string };
  runtime.prisma = db;
  runtime.prismaTlsMode = "strict";
  t.after(() => {
    delete runtime.prisma;
    delete runtime.prismaTlsMode;
  });
  return profile;
}

test("stores a verified link once and reuses the existing link", async t => {
  const requests = provider(t, page);
  const profile = profileDb(t);
  assert.equal(await linkUpmindCustomerForProfile(profile.id), exact.id);
  assert.equal(profile.upmindClientId, exact.id);
  assert.equal(await linkUpmindCustomerForProfile(profile.id), exact.id);
  assert.equal(requests.length, 1);
});

test("does not search or link when the profile email is unverified", async t => {
  const requests = provider(t, page);
  const profile = profileDb(t);
  profile.masterIdentity = { primaryEmail: null, primaryEmailVerified: false };

  assert.equal(await linkUpmindCustomerForProfile(profile.id), null);
  assert.equal(profile.upmindClientId, null);
  assert.equal(requests.length, 0);
});

test("does not reuse a billing link when the profile email is null", async t => {
  const requests = provider(t, page);
  const profile = profileDb(t);
  profile.email = null;
  profile.upmindClientId = exact.id;
  profile.masterIdentity = { primaryEmail: null, primaryEmailVerified: false };

  assert.equal(await linkUpmindCustomerForProfile(profile.id), null);
  assert.equal(requests.length, 0);
});

test("does not reuse a billing link when the verified identity email differs", async t => {
  const requests = provider(t, page);
  const profile = profileDb(t);
  profile.upmindClientId = exact.id;
  profile.masterIdentity = {
    primaryEmail: "other@example.test",
    primaryEmailVerified: true,
  };

  assert.equal(await linkUpmindCustomerForProfile(profile.id), null);
  assert.equal(requests.length, 0);
});

for (const [name, change] of Object.entries({
  changedEmail: { email: "other@example.test" },
  disabled: { status: "disabled" },
  differentLink: { upmindClientId: "other" },
  sameLink: { upmindClientId: exact.id },
})) {
  test(`profile race: ${name}`, async t => {
    provider(t, page);
    const profile = profileDb(t, change);
    const linked = await linkUpmindCustomerForProfile(profile.id);
    assert.equal(linked, name === "sameLink" ? exact.id : null);
    assert.equal(profile.upmindClientId, "upmindClientId" in change ? change.upmindClientId : null);
  });
}
