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
