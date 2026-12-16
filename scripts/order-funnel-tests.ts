import assert from "node:assert/strict";

import { registerHrefFor } from "../src/lib/website/home-plan";
import { pricing } from "../src/lib/website/pricing";
import { authSwitchHref } from "../src/lib/security/safe-redirect";
import { readFileSync } from "node:fs";
import { MIMT_PLAN_LIST } from "../src/lib/website/mimt-plans";
import {
  ADD_ONS,
  EMPTY_FUNNEL,
  STEPS,
  decodeQuote,
  encodeQuote,
  funnelTotals,
  planKeys,
  recommendedIndex,
  stepOffer,
  type FunnelState,
} from "../src/lib/website/order-funnel";

// Sign-up from a domain or hosting plan must continue to checkout, not the dashboard.
assert.equal(registerHrefFor(["website", "domains", "hosting"]), "/register?plan=website,domains,hosting&next=%2Fcheckout");
assert.equal(registerHrefFor(["hosting"]), "/register?plan=hosting&next=%2Fcheckout");
assert.equal(registerHrefFor(["social"]), "/register?plan=social");
assert.equal(registerHrefFor([]), "/register");

// Switching from sign-in to "Create an account" must keep the destination.
assert.equal(authSwitchHref("/register", "/checkout"), "/register?next=%2Fcheckout");
assert.equal(authSwitchHref("/register", undefined), "/register");
assert.equal(authSwitchHref("/register", "https://evil.example"), "/register");
assert.match(readFileSync("src/app/(website)/login/page.tsx", "utf8"), /authSwitchHref\("\/register",/);

// Every step sells only catalog prices, and the owner's order of steps holds.
assert.deepEqual(STEPS, ["website", "hosting", "social", "marketing", "reviews", "phone", "credits"]);
const website = stepOffer("website");
assert.ok(website.kind === "tiers");
assert.deepEqual(website.tiers.map((t) => t.amount), pricing.websites.filter((w) => w.cadence !== "custom").map((w) => w.amount));
assert.ok(website.tiers.every((t) => t.amount > 0 && t.cadence === "yearly"), "websites are sold yearly; Custom is priced on request, not sold here");
// The monthly option is the billing catalog's 1-month price: the yearly price over 12 months, rounded to the cent.
for (const w of pricing.websites) {
  if ("monthly" in w) assert.equal(w.monthly, Math.round((w.amount / 12) * 100) / 100, `${w.key}: monthly = yearly / 12`);
}
assert.deepEqual(pricing.websites.filter((w) => "monthly" in w).map((w) => w.key), ["portfolio", "services", "ecommerce"]);
const hosting = stepOffer("hosting");
assert.ok(hosting.kind === "tiers" && hosting.tiers.every((t) => t.cadence === "monthly"));
assert.equal(stepOffer("reviews").kind, "quote");
assert.equal(stepOffer("phone").kind, "waitlist", "the business phone is not launched: no TAKATAK cart price");
assert.equal(MIMT_PLAN_LIST.free.monthlyCents, 0, "the MIMT free plan remains free in its source catalog");
assert.equal(MIMT_PLAN_LIST.lock.monthlyCents, 1299, "MIMT Essential price remains unchanged");
assert.equal(MIMT_PLAN_LIST.business.monthlyCents, 3499, "MIMT Business per-line price remains unchanged");

const publicOrderFunnel = readFileSync("src/components/website/funnel/OrderFunnel.tsx", "utf8");
assert.doesNotMatch(publicOrderFunnel, /Your business line, from \$0|MIMT Free at \$0|dès 0 \$|MIMT Gratuit à 0 \$/i);
assert.match(publicOrderFunnel, /MIMT Free/);
assert.match(publicOrderFunnel, /MIMT Gratuit/);
const phoneChapter = readFileSync("src/components/website/funnel/PhoneChapter.tsx", "utf8");
assert.doesNotMatch(phoneChapter, /from \$0/i);

const pricingPage = readFileSync("src/components/website/pages/pricing-page-content.tsx", "utf8");
assert.match(pricingPage, /plannedLabel = uiLang === "fr"/);
assert.match(pricingPage, /"Ver planes"/);
assert.doesNotMatch(pricingPage, /tk\("pricing\.planned"\)/);
assert.equal(ADD_ONS.domain.tier().amount, pricing.domain.register.amount);

// Recommendation: business pick first, else the catalog's featured tier.
assert.ok(website.kind === "tiers");
assert.equal(recommendedIndex("website", website.tiers, "shop"), 2);
assert.equal(website.tiers[2].nameKey, "tier.websites.ecommerce", "a shop gets the E-Commerce website");
assert.equal(website.tiers[recommendedIndex("website", website.tiers, null)].featured, true);

// Totals: first payment vs recurring; quotes and wait lists add no money.
const state: FunnelState = {
  business: "restaurant",
  lines: {
    website: { kind: "price", tier: website.tiers[0] },
    hosting: hosting.kind === "tiers" ? { kind: "price", tier: hosting.tiers[1] } : undefined,
    domain: { kind: "price", tier: ADD_ONS.domain.tier() },
    reviews: { kind: "quote" },
    phone: { kind: "waitlist" },
  },
};
const totals = funnelTotals(state);
assert.equal(totals.count, 5);
assert.equal(totals.quotes, 1);
assert.equal(totals.monthly, pricing.hosting[1].amount);
assert.equal(totals.yearly, Math.round((pricing.websites[0].amount + pricing.domain.register.amount) * 100) / 100);
assert.equal(totals.first, Math.round((pricing.websites[0].amount + pricing.hosting[1].amount + pricing.domain.register.amount) * 100) / 100);
assert.deepEqual(funnelTotals(EMPTY_FUNNEL), { first: 0, monthly: 0, yearly: 0, quotes: 0, count: 0 });
assert.deepEqual(planKeys(state), ["website", "domains", "hosting", "reviews", "voip"]);

// A saved quote round-trips by tier id; prices are re-read from the catalog, never from the link.
const back = decodeQuote(encodeQuote(state));
assert.ok(back);
assert.deepEqual(funnelTotals(back!), totals);
assert.equal(decodeQuote("not-base64!!"), null);
// The link is base64url (no "+" or "/" that a URL would mangle), and survives URLSearchParams.
const q = encodeQuote(state);
assert.ok(!/[+/=]/.test(q));
assert.deepEqual(funnelTotals(decodeQuote(new URLSearchParams(`q=${q}`).get("q")!)!), totals);
// Older standard-base64 links still open.
const legacy = Buffer.from(JSON.stringify({ b: null, l: { reviews: "quote" } })).toString("base64");
assert.equal(decodeQuote(legacy)?.lines.reviews?.kind, "quote");
// Crafted links: unknown keys, "on quote" on a priced step, odd business values are dropped.
const crafted = Buffer.from(JSON.stringify({ b: "<script>", l: { foo: "quote", website: "quote", __proto__: "quote", reviews: "quote" } })).toString("base64url");
const c = decodeQuote(crafted)!;
assert.deepEqual(Object.keys(c.lines), ["reviews"]);
assert.equal(c.business, null);

console.log("order funnel tests: OK");
