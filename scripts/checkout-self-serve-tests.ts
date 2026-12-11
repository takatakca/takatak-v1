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
import { compareCardText, compareDomainFrom, comparePrices, sitePriceExpectations, UPMIND_DOMAIN_PRODUCTS } from "../src/lib/website/upmind-price-check";
import { frenchPlanCardText, planCardBind, UPMIND_PLAN_COPY } from "../src/lib/website/upmind-plan-copy";
import { DAC_PLACEHOLDERS_FR, frenchCadPrice, frenchDacText } from "../src/lib/website/upmind-dac-copy";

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
  const bronze = expectations[1];
  const findings = comparePrices([portfolio, bronze], {
    [portfolio.productId]: [{ months: 1, price: 18.99 }, { months: 12, price: 227.88 }],
    [bronze.productId]: [{ months: 1, price: 227.88 }],
  });
  assert.equal(findings[0].ok, true);
  assert.equal(findings[1].ok, false);
  assert.equal(findings[1].catalogPrice, 227.88);
  const missing = comparePrices([portfolio], { [portfolio.productId]: null });
  assert.equal(missing[0].ok, false);
  assert.equal(missing[0].catalogPrice, null);
});

check("the domain \"from\" price is the lowest yearly price of the billing catalog", () => {
  const yearly = (price: number) => [{ months: 12, price }];
  const [ca, com, net, org] = UPMIND_DOMAIN_PRODUCTS.map((row) => row.id);
  const catalog = { [ca]: yearly(35.82), [com]: yearly(46.94), [net]: yearly(43.51), [org]: yearly(44.33) };
  const ok = compareDomainFrom(catalog, 35.82);
  assert.equal(ok.ok, true);
  assert.equal(ok.lowestTld, "ca");
  assert.equal(compareDomainFrom(catalog, 19.99).ok, false, "a lower site price than any real price is caught");
  assert.equal(compareDomainFrom({ ...catalog, [org]: null }, 35.82).ok, false, "a missing extension is caught");
  assert.equal(pricing.domain.register.amount, 35.82, "the site shows the catalog's lowest price (.ca)");
  const perTld = sitePriceExpectations().filter((row) => row.label.startsWith("Domain ."));
  assert.ok(comparePrices(perTld, catalog).every((row) => row.ok), "every extension has its own site price");
});

check("hosting plan cards speak French to French visitors, with every feature readable", () => {
  const silver = UPMIND_HOSTING_PLANS[2].id;
  const fr = planCardBind(silver, "cad", "fr");
  assert.equal(fr.id, silver);
  assert.equal(fr.currencyCode, "cad");
  assert.equal(fr.title, "Hébergement Silver");
  assert.equal(fr.showDescription, false, "the catalog paragraph was cut after four lines");
  assert.deepEqual(fr.features?.map((f) => f.label), ["Bande passante illimitée", "100 Go SSD NVMe", "1 cœur vCPU · 3 Go de RAM garantie"]);
  assert.equal(fr.ctaText, "Commencer");
  assert.equal(fr.priceSuffix, "/ mois");
  const en = planCardBind(silver, "cad", "en");
  assert.equal(en.title, "Silver Hosting");
  assert.equal(en.features?.[0].label, "Unlimited bandwidth", "no French feature text for English visitors");
  assert.equal(en.ctaText, undefined, "English visitors keep the widget's own words");
  for (const plan of UPMIND_HOSTING_PLANS) {
    const copy = UPMIND_PLAN_COPY[plan.id];
    assert.ok(copy, `${plan.name} has its card words`);
    assert.equal(copy.fr.features.length, copy.en.features.length, `${plan.name}: same features in both languages`);
    assert.equal(copy.fr.features.length, copy.source.split("\n").length - 1, `${plan.name}: one feature per catalog line, minus the hidden first line`);
    for (const label of [...copy.fr.features, ...copy.en.features]) {
      assert.doesNotMatch(label, /word\s*press/i, `${plan.name}: the site does not advertise a CMS it does not sell`);
    }
  }
  const plans = read("src/components/website/hosting/upmind-hosting-plans.tsx");
  assert.match(plans, /planCardBind\(planId, UPMIND_CURRENCY\.toLowerCase\(\), lang === "fr" \? "fr" : "en"\)/);
  assert.match(plans, /if \(lang !== "fr"\) return;\s*return watchWidgetWords\(hostRef\.current, "upm-widget", frenchPlanCardText\);/);
});

check("the widget's own words are translated, prices and plan names are left alone", () => {
  assert.equal(frenchPlanCardText("From"), "À partir de");
  assert.equal(frenchPlanCardText(" Get started "), "Commencer");
  assert.equal(frenchPlanCardText("/ month"), "/ mois");
  assert.equal(
    frenchPlanCardText("For a 1-month term. Pay 35,95 $ today, then every month on renewal."),
    "Pour une période de 1 mois. Payez 35,95 $ aujourd’hui, puis chaque mois au renouvellement.",
  );
  assert.equal(
    frenchPlanCardText("For a 12-month term. Pay 200,00 $ today, then 40,00 $/mo on renewal."),
    "Pour une période de 12 mois. Payez 200,00 $ aujourd’hui, puis 40,00 $/mois au renouvellement.",
  );
  assert.equal(
    frenchPlanCardText("For a 1-year term. Pay 99,00 $ today, then every year on renewal."),
    "Pour une période de 1 an. Payez 99,00 $ aujourd’hui, puis chaque année au renouvellement.",
  );
  assert.equal(frenchPlanCardText("Was 40,00 $/mo"), "Prix régulier 40,00 $/mois");
  assert.equal(frenchPlanCardText("Silver Hosting"), null);
  assert.equal(frenchPlanCardText("35,95 $"), null);
  assert.equal(frenchPlanCardText("Bande passante illimitée"), null);
});

check("the domain search speaks French to French visitors, same prices", () => {
  assert.equal(frenchDacText("Available"), "Disponible");
  assert.equal(frenchDacText("Taken"), "Déjà pris");
  assert.equal(frenchDacText("Register domain"), "Enregistrer ce domaine");
  assert.equal(frenchDacText("Transfer domain"), "Transférer ce domaine");
  assert.equal(frenchDacText(" / Year "), "/ an");
  assert.equal(frenchDacText("/ 2 years"), "/ 2 ans");
  assert.equal(frenchDacText("Load more"), "Voir plus de domaines");
  assert.equal(frenchDacText("Search"), "Rechercher");
  assert.equal(frenchCadPrice("CA$227.88"), "227,88\u00a0$");
  assert.equal(frenchCadPrice("CA$1,234.50"), "1\u00a0234,50\u00a0$");
  assert.equal(frenchCadPrice("CA$37.00"), "37,00\u00a0$");
  assert.equal(frenchCadPrice("US$37.00"), null, "only Canadian dollars are rewritten");
  assert.equal(frenchDacText("(Renews at CA$40.00)"), "(Renouvellement : 40,00\u00a0$)");
  assert.equal(frenchDacText("monrestoessai"), null, "the searched name is left alone");
  assert.equal(frenchDacText(".ca"), null);
  assert.equal(DAC_PLACEHOLDERS_FR["Search..."], "Votre nom de domaine, ex. monresto");
  const dac = read("src/components/website/domain/upmind-dac.tsx");
  assert.match(dac, /if \(lang !== "fr"\) return;\s*return watchWidgetWords\(hostRef\.current, "upm-dac", frenchDacText, DAC_PLACEHOLDERS_FR\);/);
  assert.match(dac, /<Fragment key=\{lang\}>\s*<upm-dac/, "a new search when the language changes");
  const words = read("src/lib/website/upmind-shadow-words.ts");
  assert.match(words, /const next = `\$\{\/\^\\s\*\/\.exec\(text\)/, "spacing around a word is kept");
});

check("a domain search that fails is tried again once by itself", () => {
  const dac = read("src/components/website/domain/upmind-dac.tsx");
  assert.match(dac, /useEffect\(\(\) => retryFailedSearchOnce\(hostRef\.current\), \[lang\]\);/);
  assert.match(dac, /const SEARCH_FAILED = \/An error occurred while fetching the domain availability\\\.\|La disponibilité du domaine n’a pas pu être vérifiée\//);
  assert.match(dac, /if \(retried \|\| !SEARCH_FAILED\.test\(root\.textContent \?\? ""\)\) return;/, "only after the error message");
  assert.match(dac, /retried = true;\s*retryTimer = window\.setTimeout\(\(\) => button\.click\(\), RETRY_DELAY_MS\);/, "once, never in a loop");
  assert.ok(frenchDacText("An error occurred while fetching the domain availability.")?.startsWith("La disponibilité du domaine n’a pas pu être vérifiée"), "the French message is the one watched");
});

check("the daily check flags a plan card text changed in the billing catalog", () => {
  const texts = Object.fromEntries(UPMIND_HOSTING_PLANS.map((plan) => [plan.id, UPMIND_PLAN_COPY[plan.id].source]));
  assert.ok(compareCardText(texts).every((row) => row.ok));
  const spaced = { ...texts, [UPMIND_HOSTING_PLANS[0].id]: `  ${texts[UPMIND_HOSTING_PLANS[0].id].replace(/\n/g, " \n ")} ` };
  assert.ok(compareCardText(spaced).every((row) => row.ok), "spacing alone is not a change");
  const changed = compareCardText({ ...texts, [UPMIND_HOSTING_PLANS[2].id]: "✔ 80 GB SSD" });
  assert.deepEqual(changed.filter((row) => !row.ok).map((row) => row.label), ["Silver Hosting"]);
  assert.equal(compareCardText({ ...texts, [UPMIND_HOSTING_PLANS[3].id]: null })[3].ok, false);
  assert.match(read("scripts/check-upmind-prices.ts"), /compareCardText\(cardTexts\)/);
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
