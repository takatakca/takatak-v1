import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { HERO_CHIPS, normalize, respond, suggest, understand } from "../src/lib/website/concierge";
import { FICHE_ORDER, answer, emptyFiche, fichePayload, question } from "../src/lib/website/sales-fiche";
import { resolveIntent } from "../src/lib/website/service-intent";
import { MARKETPLACE_PACKAGES } from "../src/lib/website/marketplace-packages";
import {
  MARKETPLACE_CATEGORIES, MARKETPLACE_PACKAGES as REAL_PACKAGES, getMarketplacePackage,
  searchMarketplacePackages, shortestDelivery, startingPriceCents,
} from "../src/lib/website/marketplace-catalog";
import { MARKETPLACE_GROUPS, groupPackages, selectGroupPackages } from "../src/lib/website/marketplace-groups";
import { resolveMarketplaceSearch } from "../src/lib/website/marketplace-search";
import { MarketplaceSearchView } from "../src/components/website/marketplace/MarketplaceSearchView";
import { PUBLIC_SERVICE_FR, PUBLIC_SERVICES } from "../src/lib/website/public-services";
import { PACKAGE_TITLE_FR, formatCad, startingPrice } from "../src/lib/website/marketplace-i18n";
import { CATALOG_TEXT_FR, catalogText } from "../src/lib/website/marketplace-catalog-fr";
import { readFileSync } from "node:fs";
import { SEO_FREE_TOOLS } from "../src/lib/seo/free-tools-catalog";

assert.equal(normalize("Hébergement Ça!").trim(), "hebergement ca");
assert.deepEqual(understand("J'ai besoin d'un site web et d'un nom de domaine").services, ["website", "domains"]);
assert.equal(understand("Je suis un restaurant à Laval").business, "restaurant");
assert.ok(understand("Combien pour des avis Google ?").services.includes("reviews"));
assert.ok(understand("combien ça coûte").intents.includes("price"));

// Business only -> the preset for that business, from the catalog.
const resto = respond("j'ai un café", false);
assert.ok(resto.services.includes("website"));
assert.ok(resto.actions.includes("offer_welcome") && resto.actions.includes("finalize"));
// The welcome offer is shown once, unless asked for.
assert.ok(!respond("un site web", true).actions.includes("offer_welcome"));
assert.ok(respond("un rabais ?", true).actions.includes("offer_welcome"));
// A person, on request.
assert.deepEqual(respond("je veux parler à une personne", false).actions, ["human"]);
// Nothing understood -> ask for the goal, no invented answer.
assert.deepEqual(respond("bonjour", false).actions, ["ask_goal"]);
// Suggestions while typing.
assert.equal(suggest("heber")[0], "hosting");
assert.ok(suggest("insta").includes("social"));
assert.deepEqual(suggest("a"), []);

// Sales only: a problem with an existing service goes to support, with no service pushed.
const sup = respond("Mon téléphone ne fonctionne pas", false);
assert.deepEqual(sup.actions, ["support"]);
assert.deepEqual(sup.services, []);
assert.notDeepEqual(respond("Je veux un site web", false).actions, ["support"]);

// The request form: one question at a time, emails checked, phone optional, then confirm.
let f = emptyFiche();
assert.equal(FICHE_ORDER[0], "name");
let r = answer("name", "  Marie   Tremblay ", f);
assert.ok(r.ok && r.next === "company");
if (r.ok) f = r.fiche;
assert.equal(f.name, "Marie Tremblay");
assert.ok(question("company", f, "fr").includes("Marie"));
r = answer("company", "Café Lune", f);
assert.ok(r.ok && r.next === "address");
if (r.ok) f = r.fiche;
r = answer("address", "passer", f);
assert.ok(r.ok && r.fiche.address === "" && r.next === "email", "address is optional");
r = answer("address", "1234, rue Exemple, Montréal", f);
assert.ok(r.ok);
if (r.ok) f = r.fiche;
assert.ok(!answer("email", "pas-un-courriel", f).ok, "bad email asked again");
r = answer("email", "Marie@Exemple.CA", f);
assert.ok(r.ok && r.fiche.email === "marie@exemple.ca");
if (r.ok) f = r.fiche;
assert.ok(!answer("phone", "abc", f).ok);
r = answer("phone", "passer", f);
assert.ok(r.ok && r.next === "confirm" && r.fiche.phone === "");
if (r.ok) f = r.fiche;
const payload = fichePayload(f, { services: ["Site web"], conversation: ["> Je veux un site"], lang: "fr" });
assert.equal(payload.kind, "project_request");
assert.equal(payload.category, "sales-assistant");
assert.ok(payload.title.includes("Site web") && payload.title.length <= 160);
assert.equal(payload.phone, undefined);
assert.ok(payload.message.includes("Adresse: 1234, rue Exemple, Montréal"), "address travels in the message");
assert.ok(!("price" in payload) && !("amount" in payload), "prices are never sent from the browser");

// Hero search: review requests go to the reviews page, maps to local listings.
assert.equal(resolveIntent("Plus d'avis Google pour mon salon").intent, "reviews");
assert.equal(resolveIntent("More Google reviews for my salon").to, "/services/reviews");
assert.equal(resolveIntent("Être trouvé sur Google Maps").intent, "local_visibility");
assert.equal(resolveIntent("Trouver un domaine .ca pour ma boutique").intent, "domain");
assert.equal(resolveIntent("Je veux un site web premium pour mon restaurant").intent, "website");

// Header mega-menu: every package has a French name, prices read "249 $" in French.
for (const p of MARKETPLACE_PACKAGES) assert.ok(PACKAGE_TITLE_FR[p.id], `French title missing for ${p.id}`);
for (const p of REAL_PACKAGES) assert.ok(PACKAGE_TITLE_FR[p.id], `French title missing for ${p.id} (real catalog)`);
// Package pages: every text a visitor reads (descriptions, what each tier
// includes, options, deliverables, questions) has French.
for (const p of REAL_PACKAGES) {
  const visible = [
    p.blurb,
    p.description,
    ...p.tiers.flatMap((t) => t.includes),
    ...p.addons.map((a) => a.label),
    ...p.deliverables,
    ...p.faq.flatMap((f) => [f.q, f.a]),
  ];
  for (const text of visible) assert.ok(CATALOG_TEXT_FR[text], `French missing for "${text}" (${p.id})`);
}
assert.equal(catalogText("Contact form", "fr"), "Formulaire de contact");
assert.equal(catalogText("Contact form", "en"), "Contact form");
assert.equal(catalogText("Not in the catalog", "fr"), "Not in the catalog");
const gigPage = readFileSync("src/components/website/marketplace/gig-detail-client.tsx", "utf8");
for (const field of ["catalogText(pkg.description, lang)", "catalogText(item.q, lang)", "catalogText(item.a, lang)", "catalogText(item.label, lang)", "COPY.unlimitedRevisions[lang]"]) {
  assert.ok(gigPage.includes(field), `package page shows ${field}`);
}
assert.equal(
  gigPage.split("COPY.unlimitedRevisions[lang]").length,
  gigPage.split("fill(COPY.revisions[lang]").length,
  "every revision count says \"Révisions illimitées\" for Premium, never \"Unlimited révisions\"",
);
// Search finds packages in French as in English, accents or not.
const ids = (q: string) => searchMarketplacePackages(q).map((p) => p.id);
assert.ok(ids("création de site web").includes("website-starter"));
assert.ok(ids("creation site web pour mon restaurant").includes("website-restaurant"));
assert.deepEqual(ids("publicité facebook"), ["meta-ads"]);
assert.ok(ids("carte d’affaires").includes("business-card-design"));
assert.ok(ids("logo design").includes("logo-design"), "English still works");
assert.deepEqual(ids("zzz"), []);
// Each group has its own ordered results and all preview destinations resolve to matching detail pages.
const expectedGroups: Record<string, string[]> = {
  trending: ["website-starter", "logo-design", "menu-design", "social-content-pack", "automation-setup", "brand-identity-kit"],
  "graphics-design": ["logo-design", "brand-identity-kit", "business-card-design", "menu-design", "flyer-design"],
  "programming-tech": [
    "website-starter", "website-restaurant", "landing-page", "booking-website",
    "website-redesign", "mobile-app-prototype", "automation-setup", "ecommerce-store",
  ],
  "digital-marketing": [
    "online-ads-setup", "google-ads-campaign", "meta-ads", "tiktok-ads", "retargeting-campaign", "advertising-audit",
    "social-content-pack", "monthly-social-posting", "reels-shorts-plan", "social-strategy", "local-seo",
  ],
  "writing-translation": ["content-writing"],
  "video-animation": ["social-content-pack"],
  business: ["data-entry"],
  "ai-services": ["automation-setup", "ai-assistant"],
  "local-visibility": ["local-seo"],
  "data-admin": ["data-entry"],
};
const resultIds = (params: Record<string, string | string[]>) =>
  resolveMarketplaceSearch(params, []).results.map((p) => p.id);
assert.deepEqual(MARKETPLACE_GROUPS.map((g) => g.slug), Object.keys(expectedGroups));
for (const { slug, packageIds } of MARKETPLACE_GROUPS) {
  const expected = expectedGroups[slug];
  assert.deepEqual(resultIds({ group: slug }), expected, slug);
  assert.ok(packageIds?.every((id) => getMarketplacePackage(id)) ?? true, slug);
  const previews = groupPackages(slug).slice(0, 6);
  assert.deepEqual(previews.map((pkg) => pkg.slug), expected.slice(0, 6));
  for (const item of previews) assert.equal(getMarketplacePackage(item.slug)?.title, item.title);
  for (const category of MARKETPLACE_CATEGORIES) {
    assert.deepEqual(resultIds({ group: slug, category: category.slug }),
      expected.filter((id) => getMarketplacePackage(id)?.category === category.slug));
  }
}
for (const { slug } of MARKETPLACE_CATEGORIES) {
  assert.deepEqual(resultIds({ category: slug }), REAL_PACKAGES.filter((p) => p.category === slug).map((p) => p.id));
}
const overlap = { ...MARKETPLACE_GROUPS[0], packageIds: ["landing-page", "missing", "landing-page"], categories: ["website_design"] };
assert.deepEqual(selectGroupPackages(overlap, REAL_PACKAGES).map((p) => p.id),
  ["landing-page", "website-starter", "website-restaurant", "booking-website", "website-redesign"]);
assert.deepEqual(resultIds({ group: "  " }), ids(""));
assert.deepEqual(resultIds({ group: [" data-admin ", "trending"] }), ["data-entry"]);
assert.deepEqual(resultIds({ group: "unknown" }), []);
assert.deepEqual(resultIds({ group: "data-admin", q: "logo" }), []);
assert.deepEqual(resultIds({ group: "digital-marketing", q: "publicité facebook" }), ["meta-ads"]);
assert.deepEqual(resultIds({ group: "trending", q: "logo design" }), ["logo-design", "brand-identity-kit"]);
assert.deepEqual(resultIds({ group: "programming-tech", sort: "unknown" }), expectedGroups["programming-tech"]);

// Price sorting must use the same catalog overrides as the package page and leave recommended order intact.
const override = [{ planCode: "marketplace.ecommerce-store.Basic", unitAmountMinor: 100, currency: "CAD" }];
for (const sort of ["price_asc", "price_desc", "delivery"]) {
  const { results } = resolveMarketplaceSearch({ group: "programming-tech", sort }, override);
  assert.deepEqual(results.map((p) => p.id).sort(), [...expectedGroups["programming-tech"]].sort());
  const values = results.map(sort === "delivery" ? shortestDelivery : startingPriceCents);
  assert.deepEqual(values, [...values].sort((a, b) => sort === "price_desc" ? b - a : a - b));
  if (sort === "price_asc") assert.equal(results[0].id, "ecommerce-store");
}
assert.deepEqual(resultIds({ group: "programming-tech" }), expectedGroups["programming-tech"]);

// The GET form retains a valid group. Removing it keeps the other filters, even on an empty result.
const renderSearch = (group: string) => renderToStaticMarkup(createElement(MarketplaceSearchView, {
  ...resolveMarketplaceSearch({ q: "logo design", category: "logo_design", sort: "price_asc", group }, []),
  categories: MARKETPLACE_CATEGORIES,
}));
const grouped = renderSearch("data-admin");
assert.match(grouped, /Data &amp; Administration/);
assert.match(grouped, /<input type="hidden" name="group" value="data-admin"/);
assert.match(grouped, /href="\/marketplace\/search\?q=logo\+design&amp;category=logo_design&amp;sort=price_asc">Remove group/);
assert.doesNotMatch(renderSearch(""), /name="group"|Remove group/);
const invalid = renderSearch("unknown");
assert.match(invalid, /Unknown group/);
assert.match(invalid, /Remove group/);
assert.doesNotMatch(invalid, /name="group"/);
console.log("Marketplace groups: ordered results, preview links, category intersections, pricing, sorting and GET form OK");

// /search: every public service has French, and the page follows the site language.
for (const service of PUBLIC_SERVICES) assert.ok(PUBLIC_SERVICE_FR[service.slug], `French missing for service ${service.slug}`);
const searchView = readFileSync("src/components/website/search/site-search-view.tsx", "utf8");
assert.ok(searchView.includes("const { lang } = useLanguage();") && searchView.includes("Rechercher sur TAKATAK"));
assert.ok(readFileSync("src/app/(website)/search/page.tsx", "utf8").includes("<SiteSearchView"));
assert.equal(formatCad(24900, "fr"), "249\u00a0$");
assert.equal(formatCad(124900, "en"), "$1,249");
assert.ok(startingPrice({ tiers: [{ priceCents: 50000 }, { priceCents: 24900 }] } as never, "fr").startsWith("dès 249"));

// The homepage and /seo say "15 free tools work today": keep the copy true.
assert.equal(SEO_FREE_TOOLS.filter((t) => t.mode !== "provider").length, 15, "update the '15 outils gratuits' copy (SuiteBento, SeoProductPage)");

// The six hero chips under TAK-TAK's bar: each one gets a real answer in both languages, never "tell me what you want".
assert.equal(HERO_CHIPS.length, 6);
for (const chip of HERO_CHIPS) {
  assert.ok(chip.label.es.trim() && chip.ask.es.trim(), "each action has Spanish copy");
  assert.notEqual(chip.label.es, chip.label.en, chip.key);
  for (const l of ["fr", "en"] as const) {
    const r = respond(chip.ask[l], false);
    assert.ok(!r.actions.includes("ask_goal"), `chip ${chip.key} (${l}) has no answer`);
    assert.ok(r.services.length > 0 || (r.links?.length ?? 0) > 0, `chip ${chip.key} (${l}) shows nothing`);
  }
}
assert.deepEqual(respond(HERO_CHIPS[0].ask.fr, false).services, ["domains"]);
assert.ok(respond(HERO_CHIPS[2].ask.en, false).services.includes("hosting"));
assert.deepEqual(respond(HERO_CHIPS[3].ask.fr, false).services.sort(), ["local", "marketing"]);
// A logo is marketplace work: the reply points to its real page, no core-plan order and no welcome code.
const logo = respond("J'ai besoin d'un logo", false);
assert.equal(logo.links?.[0]?.to, "/marketplace/gigs/logo-design");
assert.ok(!logo.actions.includes("finalize") && !logo.actions.includes("offer_welcome"));
// A logo next to a core service keeps the core answer.
const both = respond("un site web et un logo", false);
assert.ok(both.services.includes("website") && both.links?.[0]?.to === "/marketplace/gigs/logo-design");
assert.equal(respond("un site web", false).links, undefined);

console.log("concierge tests: OK");
