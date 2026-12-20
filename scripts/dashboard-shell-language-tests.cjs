const assert = require("node:assert/strict");
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { parse } = require("next/dist/compiled/node-html-parser");
const { AppRouterContext } = require("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, SearchParamsContext } = require("next/dist/shared/lib/hooks-client-context.shared-runtime");
const { DashboardLanguageProvider } = require("../src/components/layout/dashboard-language");
const { SocialWorkspaceShell } = require("../src/components/social/navigation/social-workspace-shell");
const { WebDomainShell, WEB_DOMAIN_NAV } = require("../src/components/web-hosting/web-domain-shell");
const { NAV_ES } = require("../src/lib/dashboard/nav-es");

const socialData = {
  activeBrandId: null,
  activeBrandName: null,
  activeBrandDisplayLabel: null,
  activeBrandDisplayImageUrl: null,
  brands: [],
  accounts: [],
  providers: [],
  connections: [],
  canManageSocialAccounts: false,
  canManageBrands: false,
  dataUnavailable: false,
};
const choices = { fr: "Français", en: "English", es: "Español" };

function renderShell(route, language, shell) {
  const content = createElement(DashboardLanguageProvider, { language }, shell);
  const search = createElement(SearchParamsContext.Provider, { value: new URLSearchParams() }, content);
  const pathname = createElement(PathnameContext.Provider, { value: route }, search);
  return parse(renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: {} }, pathname)));
}

function checkLanguageForms(root, route, language) {
  const forms = root.querySelectorAll("form").filter(form => form.querySelector('button[name="language"]'));
  assert.ok(forms.length > 0, `Missing language form on ${route}`);
  for (const form of forms) {
    const buttons = form.querySelectorAll('button[name="language"]');
    assert.deepEqual(buttons.map(button => button.getAttribute("value")), Object.keys(choices), route);
    for (const button of buttons) {
      const choice = button.getAttribute("value");
      assert.equal(button.getAttribute("type"), "submit");
      assert.equal(button.getAttribute("lang"), choice);
      assert.equal(button.getAttribute("aria-label"), choices[choice]);
      assert.equal(button.getAttribute("aria-pressed"), String(language === choice));
    }
  }
}

function checkSpanishWebMenus(root) {
  for (const container of ["aside nav", "header"]) {
    const links = root.querySelectorAll(`${container} a`);
    for (const { href, label } of WEB_DOMAIN_NAV) {
      const translated = NAV_ES[label];
      assert.ok(translated, `Missing Spanish translation for ${label}`);
      assert.ok(links.some(link => link.getAttribute("href") === href && link.text.trim() === translated),
        `Missing ${translated} link to ${href} in ${container}`);
    }
  }
}

function checkSpanishSocialMenu(root) {
  const menu = root.querySelector("header nav");
  assert.ok(menu, "Missing Social navigation");
  assert.equal(menu.querySelector('[aria-current="page"]')?.text.trim(), "Estadísticas");
  const links = menu.querySelectorAll("a").map(link => [link.getAttribute("href"), link.text.trim()]);
  assert.deepEqual(links, [
    ["/dashboard/social/reports", "Informes"],
    ["/dashboard/social/inbox", "Bandeja de entrada"],
    ["/dashboard/social/calendar", "Planificación"],
    ["/dashboard/social/smartlinks", "SmartLinks"],
    ["/dashboard/growth/ads-manager", "Anuncios"],
  ]);
}

for (const language of Object.keys(choices)) {
  const webRoute = "/dashboard/web-hosting/backups";
  const socialRoute = "/dashboard/social";
  const web = renderShell(webRoute, language, createElement(WebDomainShell));
  const social = renderShell(socialRoute, language, createElement(SocialWorkspaceShell, { data: socialData }));
  checkLanguageForms(web, webRoute, language);
  checkLanguageForms(social, socialRoute, language);
  if (language === "es") {
    checkSpanishWebMenus(web);
    checkSpanishSocialMenu(social);
  }
  console.log(`ok Web Domain and Social navigation in ${language}`);
}

// Home keeps the profile locale, independent source availability, and live tool links.
const { DashboardHomeView } = require("../src/components/dashboard/home/dashboard-home-view");
const { formatChangePct } = require("../src/components/dashboard/home/format");
const { resolveDashboardRange, formatRangeLabel } = require("../src/lib/dashboard/home-range");
const { HOME_FR, homeText } = require("../src/lib/dashboard/nav-fr");
const { HOME_ES } = require("../src/lib/dashboard/home-es");

const period = { from: "2026-02-01", to: "2026-03-03" };
for (const invalid of ["2026-02-30", "2026-05-20", "invalid"]) {
  assert.deepEqual(resolveDashboardRange(invalid, period.to), period);
}
assert.deepEqual(resolveDashboardRange(period.to, period.to), { from: period.to, to: period.to });
assert.equal(formatChangePct(42, 0)?.label, "New");
assert.equal(formatChangePct(42, 0, "fr-CA")?.label, "Nouveau");
assert.equal(formatChangePct(42, 0, "es")?.label, "Nuevo");
assert.equal(formatChangePct(42, null), null);
for (const key of Object.keys(HOME_FR)) assert.ok(HOME_ES[key], "Missing ES home text for " + key);

const metric = { previous: null, series: [], value: 0, available: true };
const home = {
  source: "database",
  sourceLabel: "Live workspace records for the selected date range.",
  range: period,
  welcomeName: "",
  kpis: {
    reach: { ...metric, label: "Total Reach" },
    engagement: { ...metric, label: "Engagement" },
    websiteTraffic: { ...metric, label: "Website Traffic", value: null, available: false, hint: "Website analytics is not connected." },
    conversions: { ...metric, label: "Conversions", href: "/dashboard/leads/inbox", value: null, available: false, hint: "Confirmed conversions are unavailable until a server-confirmed receipt is connected." },
    avgRating: { ...metric, label: "Avg. Rating", value: null, reviewCount: 0, hint: "No reviews yet." },
  },
  integrations: [{
    key: "social", label: "Social Media", href: "/dashboard/social", status: "connected",
    platforms: ["facebook", "instagram", "linkedin", "tiktok", "youtube", "x", "pinterest"],
  }],
  performance: [
    { key: "website", value: 0, available: false },
    { key: "social", value: 0, available: true },
  ],
  topPages: [], topPosts: [], reviews: [],
};
for (const language of Object.keys(choices)) {
  const render = (data) => renderShell("/dashboard", language, createElement(DashboardHomeView, { data, language }));
  const root = render(home);
  assert.ok(root.text.includes(homeText("Welcome back", language)));
  assert.ok(root.text.includes(homeText("Quick Actions", language)));
  assert.ok(root.text.includes(homeText(home.kpis.conversions.hint, language)));
  assert.ok(root.text.includes(homeText("No posts published in this period.", language)));
  const links = root.querySelectorAll("a");
  for (const route of ["social/analytics", "social/posts", "growth/analytics", "leads/inbox", "growth/reviews"]) {
    assert.ok(links.some(link => link.getAttribute("href") === "/dashboard/" + route), route);
  }
  assert.ok(root.querySelector('[title="Pinterest"]'));
  const details = root.querySelectorAll("li a").map(link => link.text.trim());
  assert.deepEqual(details, [homeText("Page views", language) + "—", homeText("Social reach", language) + "0"]);
  const unavailable = render({ ...home, source: "unavailable", sourceLabel: "Data is temporarily unavailable." });
  assert.equal(unavailable.querySelector('[role="status"]').text.trim(), homeText("Data is temporarily unavailable.", language));
  assert.equal(unavailable.querySelectorAll("section").length, 0);
  assert.ok(formatRangeLabel(period, language).includes("2026"));
  console.log("ok dashboard home and date range in " + language);
}
