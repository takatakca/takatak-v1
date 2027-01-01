// #613 — run: node --experimental-strip-types --test scripts/local-listings-quality.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {
  categoryKey,
  citationPriority,
  freshness,
  linkState,
  listingCompleteness,
  matchesListingFilter,
  readListingFilter,
  sameNameListingIds,
} from "../src/lib/local-listings/quality.ts";

const now = new Date("2027-01-01T00:00:00Z");

test("categories are normalized, including accents", () => {
  assert.equal(categoryKey("Café & Bakery"), "cafe_bakery");
  assert.equal(categoryKey("Fast-food"), "restaurant");
  assert.equal(categoryKey("Business services"), "business_services");
  assert.equal(categoryKey("  "), null);
  assert.equal(categoryKey("Zzz"), "other");
});

test("completeness lists the missing fields", () => {
  const { percent, missing } = listingCompleteness({ category: "Restaurant", city: "Montréal", phone: " " });
  assert.equal(percent, 29);
  assert.ok(missing.includes("phone"));
});

test("freshness boundaries and future dates", () => {
  assert.equal(freshness(null, now), "never");
  assert.equal(freshness("2026-12-15", now), "fresh");
  assert.equal(freshness("2026-11-01", now), "aging");
  assert.equal(freshness("2026-01-01", now), "stale");
  assert.equal(freshness("2030-01-01", now), "stale");
});

test("links with credentials or other protocols are refused", () => {
  assert.equal(linkState("https://example.com/a"), "ok");
  assert.equal(linkState("http://example.com"), "insecure");
  assert.equal(linkState("https://user:secret@example.com"), "invalid");
  assert.equal(linkState("javascript:alert(1)"), "invalid");
  assert.equal(linkState(null), "missing");
});

test("citation priority skips archived rows", () => {
  const base = { url: "https://example.com", status: "found_internal", napStatus: "consistent_internal", lastCheckedAt: "2026-12-30" };
  assert.equal(citationPriority(base, now), 0);
  assert.ok(citationPriority({ ...base, status: "missing" }, now) > citationPriority({ ...base, lastCheckedAt: null }, now));
  assert.equal(citationPriority({ ...base, status: "archived", napStatus: "inconsistent" }, now), 0);
});

test("same name and city on one platform is flagged for review only", () => {
  const row = { name: "Chez Léa", city: "Montréal", provider: "p" };
  const ids = sameNameListingIds([{ id: "1", ...row }, { id: "2", ...row, name: "chez lea" }, { id: "3", ...row, city: "Laval" }]);
  assert.deepEqual([...ids].sort(), ["1", "2"]);
});

test("listing filters ignore unknown values", () => {
  assert.equal(readListingFilter("toString"), null);
  assert.equal(readListingFilter(["incomplete"]), null);
  const row = { completeness: 100, categoryKey: "retail", lastCheckedAt: "2026-12-30" };
  assert.equal(matchesListingFilter(row, null, now), true);
  assert.equal(matchesListingFilter(row, "incomplete", now), false);
  assert.equal(matchesListingFilter({ ...row, lastCheckedAt: null }, "to_check", now), true);
});
