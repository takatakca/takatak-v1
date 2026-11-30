// Self-serve domain and hosting purchase: a visitor reaches the live domain
// search and the hosting plans without a TAKATAK sign-in, a domain typed in
// the site header opens the real search already run, and the prices shown on
// the site are compared with the billing catalog.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  checkoutDomainSearchHref,
  DOMAIN_SEARCH_PARAM,
  sanitizeLabel,
  validateLabel,
} from "../src/lib/website/domain-search-state";
import { pricing } from "../src/lib/website/pricing";
import { UPMIND_HOSTING_PLANS } from "../src/lib/website/upmind-config";
import { planIdForChoice } from "../src/components/website/hosting/upmind-hosting-plans";
import { comparePrices, sitePriceExpectations, UPMIND_DOMAIN_PRODUCTS } from "../src/lib/website/upmind-price-check";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok ${name}`);
}

const read = (path: string) => readFileSync(path, "utf8");

check("visitors reach /checkout without a TAKATAK sign-in", () => {
  const page = read("src/app/(website)/checkout/page.tsx");
  assert.doesNotMatch(page, /redirect\(/, "no forced sign-in before the domain search and the hosting plans");
  assert.match(page, /isAuthenticated=\{session\.isAuthenticated\}/);
  assert.match(page, /session\.isAuthenticated\s*\n?\s*\? await getUpmindSessionCustomer\(\)/, "billing link only for signed-in people");
});

check("only a marketplace package order asks to sign in, and keeps the destination", () => {
  const client = read("src/components/website/checkout/checkout-client.tsx");
  assert.match(client, /\{isAuthenticated \? \(\s*<button[\s\S]*?onClick=\{sendOrder\}/);
  assert.match(client, /href=\{`\/login\?next=\$\{encodeURIComponent\("\/checkout"\)\}`\}/);
  assert.match(client, /Connectez-vous pour envoyer cette commande/);
  assert.match(client, /<DomainSearchDesk clientId=\{upmindClientId\} \/>/);
  assert.match(client, /<UpmindHostingPlans clientId=\{upmindClientId\} \/>/);
});

check("a domain typed in the header opens the live search already run", () => {
  assert.equal(DOMAIN_SEARCH_PARAM, "upm-dac-search");
  assert.equal(checkoutDomainSearchHref("monresto"), "/checkout?upm-dac-search=monresto");
  assert.equal(checkoutDomainSearchHref("https://www.Mon-Resto.ca/menu"), "/checkout?upm-dac-search=mon-resto");
  assert.equal(checkoutDomainSearchHref("   "), "/checkout");
  const overlay = read("src/components/website/domain/DomainSearchOverlay.tsx");
  assert.match(overlay, /navigate\(checkoutDomainSearchHref\(label\)\)/);
  assert.doesNotMatch(overlay, /buildCandidates|formatCAD|setTimeout\(\(\) => \{\s*setSelected/, "no made-up results or prices before the real search");
  assert.match(overlay, /if \(layerReady === false\) \{\s*setPhase\("fallback"\)/, "request form only when the live search cannot load");
  const desk = read("src/components/website/domain/domain-search-desk.tsx");
  assert.match(desk, /get\(DOMAIN_SEARCH_PARAM\)/, "the placeholder art steps aside when a search arrives");
});

check("a name typed with capitals, spaces or accents is cleaned, not refused", () => {
  assert.equal(sanitizeLabel("Mon Resto Café.ca"), "monrestocafe");
  assert.equal(sanitizeLabel("  https://www.Boulangerie-Élan.com/menu "), "boulangerie-elan");
  assert.equal(validateLabel("Mon Resto"), null);
  assert.equal(validateLabel("Mon Resto Café.ca"), null);
  assert.equal(validateLabel("  "), "empty");
  assert.equal(validateLabel("a"), "tooShort");
  assert.equal(validateLabel("!!!"), "invalid");
  assert.equal(validateLabel("-resto"), "invalid");
  assert.equal(validateLabel("x".repeat(64)), "invalid");
});

check("service buttons keep the chosen service through sign-up", () => {
  const categories = read("src/lib/website/core-categories.ts");
  assert.match(categories, /primary: \{ labelKey: "cat\.social\.cta", to: "\/register\?plan=social&next=%2Fdashboard%2Fbilling" \}/);
  assert.match(categories, /primary: \{ labelKey: "cat\.billing\.cta", to: "\/register\?plan=billing" \}/);
  assert.doesNotMatch(categories, /to: "\/register" \}/, "no service button drops the chosen service");
});

check("hosting buttons go straight to the plans", () => {
  assert.match(read("src/lib/website/core-categories.ts"), /primary: \{ labelKey: "cat\.hosting\.cta", to: "\/checkout#checkout-hosting" \}/);
  const legacy = read("src/components/website/pages/hosting-page-content.tsx");
  assert.doesNotMatch(legacy, /to="\/login"/);
});

check("a plan chosen on the site stays chosen on /checkout", () => {
  assert.equal(planIdForChoice("silver"), UPMIND_HOSTING_PLANS[2].id);
  assert.equal(planIdForChoice("Gold"), UPMIND_HOSTING_PLANS[3].id);
  assert.equal(planIdForChoice("platinum"), null);
  assert.equal(planIdForChoice(null), null);
  assert.match(read("src/components/website/funnel/PricingTabs.tsx"), /writeSelection\(\{ hostingPlan: card\.action\.plan \}\);\s*router\.push\("\/checkout#checkout-hosting"\)/);
  assert.match(read("src/components/web-hosting/hosting-overview.tsx"), /router\.push\("\/checkout#checkout-hosting"\)/);
  const plans = read("src/components/website/hosting/upmind-hosting-plans.tsx");
  assert.match(plans, /planIdForChoice\(readSelection\(\)\?\.hostingPlan\)/);
  assert.match(plans, /chosen=\{plan\.id === chosenId\}/);
  assert.match(plans, /"Votre choix"/);
  assert.match(plans, /const widgetLocale = lang === "fr" \? "fr-CA" : "en";/, "French price format for French visitors");
  assert.doesNotMatch(plans, /locale="en"/);
});

check("site hosting prices are the billing prices (monthly, CAD)", () => {
  assert.deepEqual(
    pricing.hosting.map((plan) => [plan.key, plan.amount]),
    [["portfolio", 18.99], ["bronze", 24.95], ["silver", 35.95], ["gold", 40]],
  );
  pricing.hosting.forEach((plan, index) => {
    assert.ok(UPMIND_HOSTING_PLANS[index].name.toLowerCase().startsWith(plan.key), `${plan.key} maps to ${UPMIND_HOSTING_PLANS[index].name}`);
  });
});

check("the price comparison catches a different, missing or matching price", () => {
  const expectations = sitePriceExpectations();
  assert.equal(expectations.length, pricing.hosting.length + UPMIND_DOMAIN_PRODUCTS.length);
  const portfolio = expectations[0];
  const ca = expectations.find((row) => row.label === "Domain .ca")!;
  const findings = comparePrices([portfolio, ca], {
    [portfolio.productId]: [{ months: 1, price: 18.99 }, { months: 12, price: 227.88 }],
    [ca.productId]: [{ months: 12, price: 227.88 }],
  });
  assert.equal(findings[0].ok, true);
  assert.equal(findings[1].ok, false);
  assert.equal(findings[1].catalogPrice, 227.88);
  const missing = comparePrices([ca], { [ca.productId]: null });
  assert.equal(missing[0].ok, false);
  assert.equal(missing[0].catalogPrice, null);
});

check("the daily price workflow runs on a schedule, never on pull requests", () => {
  const workflow = read(".github/workflows/upmind-price-check.yml");
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.doesNotMatch(workflow, /pull_request/);
  assert.match(workflow, /npm run qa:upmind-prices/);
  assert.match(read("scripts/check-upmind-prices.ts"), /Origin: SITE/);
});

console.log(`\n${passed} self-serve checkout checks passed`);
