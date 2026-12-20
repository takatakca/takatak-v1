// Public website SEO and HTTPS checks (TK-015, TK-016). Pure, no network.
// Run: npm run qa:website-seo
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

import { httpsRedirectTarget } from "../src/lib/security/https-redirect";
import { websiteStructuredData } from "../src/lib/website/structured-data";
import { HOME_SEO, LANGUAGE_COOKIE, homeLanguage, homeMetadata, homeSeoLanguage, requestedHomeLanguage, serverLanguage, serverUiLanguage } from "../src/lib/website/home-seo";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageProvider, useLanguage } from "../src/lib/website/use-language";
import { servicePages } from "../src/lib/website/service-pages";
import { MARKETPLACE_CATEGORIES, MARKETPLACE_PACKAGES } from "../src/lib/website/marketplace-catalog";
import { getApplicationOrigin } from "../src/lib/config/app-origin";
import { metadata as privacy } from "../src/app/privacy/page";
import { metadata as terms } from "../src/app/terms/page";
import sitemap from "../src/app/sitemap";
import { SpanishHomePage, SPANISH_HOME_INTERNAL_LINKS } from "../src/components/website/SpanishHomePage";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

const WEBSITE = "src/app/(website)";
const LEGAL_PAGES = { "/privacy": privacy, "/terms": terms };
const HOME_ROUTES = { fr: "/", en: "/?lang=en", es: "/?lang=es" } as const;

type RouteDisposition = "index" | "noindex" | "redirect" | "conditional" | "canonical-external";

const WEBSITE_ROUTE_REGISTRY: ReadonlyArray<{ route: string; file: string; disposition: RouteDisposition }> = [
  { route: "/", file: "page.tsx", disposition: "index" },
  { route: "/about", file: "about/page.tsx", disposition: "index" },
  { route: "/audit", file: "audit/page.tsx", disposition: "index" },
  { route: "/blog/[host]", file: "blog/[host]/page.tsx", disposition: "noindex" },
  { route: "/blog", file: "blog/page.tsx", disposition: "noindex" },
  { route: "/checkout", file: "checkout/page.tsx", disposition: "noindex" },
  { route: "/clover", file: "clover/page.tsx", disposition: "index" },
  { route: "/commander", file: "commander/page.tsx", disposition: "noindex" },
  { route: "/contact", file: "contact/page.tsx", disposition: "index" },
  { route: "/deals", file: "deals/page.tsx", disposition: "index" },
  { route: "/domain", file: "domain/page.tsx", disposition: "index" },
  { route: "/ecosystem", file: "ecosystem/page.tsx", disposition: "conditional" },
  { route: "/foodhub", file: "foodhub/page.tsx", disposition: "index" },
  { route: "/free-tools", file: "free-tools/page.tsx", disposition: "index" },
  { route: "/freelancers", file: "freelancers/page.tsx", disposition: "index" },
  { route: "/hosting", file: "hosting/page.tsx", disposition: "index" },
  { route: "/infolettre/confirmer", file: "infolettre/confirmer/page.tsx", disposition: "noindex" },
  { route: "/infolettre/desabonnement", file: "infolettre/desabonnement/page.tsx", disposition: "noindex" },
  { route: "/infolettre", file: "infolettre/page.tsx", disposition: "index" },
  { route: "/login", file: "login/page.tsx", disposition: "noindex" },
  { route: "/marketplace/category/[slug]", file: "marketplace/category/[slug]/page.tsx", disposition: "index" },
  { route: "/marketplace/gigs/[id]", file: "marketplace/gigs/[id]/page.tsx", disposition: "index" },
  { route: "/marketplace", file: "marketplace/page.tsx", disposition: "index" },
  { route: "/marketplace/post-project", file: "marketplace/post-project/page.tsx", disposition: "index" },
  { route: "/marketplace/search", file: "marketplace/search/page.tsx", disposition: "noindex" },
  { route: "/monitoring", file: "monitoring/page.tsx", disposition: "index" },
  { route: "/offres/[code]", file: "offres/[code]/page.tsx", disposition: "noindex" },
  { route: "/otp", file: "otp/page.tsx", disposition: "noindex" },
  { route: "/pricing", file: "pricing/page.tsx", disposition: "index" },
  { route: "/privacy-manager", file: "privacy-manager/page.tsx", disposition: "index" },
  { route: "/register", file: "register/page.tsx", disposition: "noindex" },
  { route: "/register/verify", file: "register/verify/page.tsx", disposition: "redirect" },
  { route: "/reviews", file: "reviews/page.tsx", disposition: "canonical-external" },
  { route: "/search", file: "search/page.tsx", disposition: "noindex" },
  { route: "/seo", file: "seo/page.tsx", disposition: "index" },
  { route: "/services/[slug]", file: "services/[slug]/page.tsx", disposition: "index" },
  { route: "/services", file: "services/page.tsx", disposition: "index" },
  { route: "/signup", file: "signup/page.tsx", disposition: "redirect" },
  { route: "/support", file: "support/page.tsx", disposition: "redirect" },
  { route: "/takbot", file: "takbot/page.tsx", disposition: "index" },
  { route: "/transfert", file: "transfert/page.tsx", disposition: "index" },
];

function websitePageFiles(dir = WEBSITE, prefix = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return websitePageFiles(`${dir}/${entry.name}`, relative);
    return entry.isFile() && entry.name === "page.tsx" ? [relative] : [];
  });
}

// Indexable static pages are derived from the exhaustive website route registry.
const STATIC_PAGES: Record<string, string> = Object.fromEntries(
  WEBSITE_ROUTE_REGISTRY
    .filter((entry) => entry.disposition === "index" && !entry.route.includes("["))
    .map((entry) => [entry.route, entry.file]),
);
const DYNAMIC_PAGES: Record<string, string> = {
  "/services/${service.slug}": "services/[slug]/page.tsx",
  "/marketplace/category/${category.slug}": "marketplace/category/[slug]/page.tsx",
  "/marketplace/gigs/${pkg.id}": "marketplace/gigs/[id]/page.tsx",
};

function headers(values: Record<string, string>) {
  return new Headers(values);
}

console.log("Website SEO / HTTPS checks");

check("plain-HTTP visits to takatak.ca are sent to HTTPS with path and query", () => {
  const target = httpsRedirectTarget({
    headers: headers({ host: "takatak.ca", "x-forwarded-proto": "http" }),
    pathname: "/pricing",
    search: "?plan=pro",
    production: true,
  });
  assert.equal(target, "https://takatak.ca/pricing?plan=pro");
  assert.equal(
    httpsRedirectTarget({
      headers: headers({ host: "WWW.TAKATAK.CA:80", "x-forwarded-proto": "HTTP" }),
      pathname: "/",
      search: "",
      production: true,
    }),
    "https://www.takatak.ca/",
  );
});

check("HTTPS, local, unknown hosts, probes and certificate checks never redirect", () => {
  const base = { pathname: "/", search: "", production: true };
  assert.equal(httpsRedirectTarget({ ...base, headers: headers({ host: "takatak.ca", "x-forwarded-proto": "https" }) }), null);
  assert.equal(httpsRedirectTarget({ ...base, headers: headers({ host: "takatak.ca" }) }), null);
  assert.equal(httpsRedirectTarget({ ...base, headers: headers({ host: "localhost:3000", "x-forwarded-proto": "http" }) }), null);
  assert.equal(httpsRedirectTarget({ ...base, headers: headers({ host: "evil.example", "x-forwarded-proto": "http" }) }), null);
  assert.equal(
    httpsRedirectTarget({ ...base, production: false, headers: headers({ host: "takatak.ca", "x-forwarded-proto": "http" }) }),
    null,
  );
  for (const pathname of ["/api/health", "/api/health/db", "/.well-known/acme-challenge/x"]) {
    assert.equal(
      httpsRedirectTarget({ ...base, pathname, headers: headers({ host: "takatak.ca", "x-forwarded-proto": "http" }) }),
      null,
      pathname,
    );
  }
});

check("proxy applies the HTTPS redirect first, with a permanent 308", () => {
  const proxy = readFileSync("src/proxy.ts", "utf8");
  const redirectAt = proxy.indexOf("httpsRedirectTarget({");
  assert.ok(redirectAt > 0);
  assert.ok(redirectAt < proxy.indexOf("getSupabaseEnv()"));
  assert.match(proxy, /NextResponse\.redirect\(secureUrl, 308\)/);
});

check("all website page routes have an explicit indexing disposition", () => {
  const actualFiles = websitePageFiles().sort();
  const registeredFiles = WEBSITE_ROUTE_REGISTRY.map((entry) => entry.file).sort();
  assert.equal(new Set(registeredFiles).size, registeredFiles.length, "registry files are unique");
  assert.deepEqual(registeredFiles, actualFiles, "every (website) page.tsx is classified exactly once");

  const sitemapPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  for (const entry of WEBSITE_ROUTE_REGISTRY) {
    const source = readFileSync(`${WEBSITE}/${entry.file}`, "utf8");
    if (entry.disposition === "noindex") {
      assert.match(source, /robots\s*:\s*\{[\s\S]{0,180}?index\s*:\s*false/, `${entry.route} explicitly noindex`);
      if (!entry.route.includes("[")) assert.equal(sitemapPaths.has(entry.route), false, `${entry.route} stays out of sitemap`);
    } else if (entry.disposition === "redirect") {
      assert.match(source, /\bredirect\(/, `${entry.route} is an explicit redirect`);
      assert.equal(sitemapPaths.has(entry.route), false, `${entry.route} redirect stays out of sitemap`);
    } else if (entry.disposition === "canonical-external") {
      assert.match(source, /canonical:\s*"https:\/\/review\.takatak\.ca\//);
      assert.equal(sitemapPaths.has(entry.route), false, `${entry.route} external canonical stays out of sitemap`);
    } else if (entry.disposition === "conditional") {
      assert.match(source, /robots:\s*hasOwnedBrands \? undefined : \{ index: false, follow: true \}/);
      assert.equal(sitemapPaths.has(entry.route), false, `${entry.route} remains out until registry activation`);
    }
  }

  const blogHost = readFileSync(`${WEBSITE}/blog/[host]/page.tsx`, "utf8");
  assert.match(blogHost, /if \(!blog\) notFound\(\);/, "missing blog hosts return a real 404");
  assert.equal(STATIC_PAGES["/blog"], undefined, "empty blog landing page stays noindex until real posts exist");
  assert.equal(sitemapPaths.has("/blog"), false, "empty blog landing page stays out of sitemap");
  assert.equal(STATIC_PAGES["/search"], undefined);
  assert.equal(STATIC_PAGES["/marketplace/search"], undefined);
});

check("homepage title fits search results (≤ 65 characters)", () => {
  for (const copy of Object.values(HOME_SEO)) {
    assert.ok(copy.title.length >= 50 && copy.title.length <= 65, `${copy.title.length} characters`);
    assert.ok(copy.description.length >= 140 && copy.description.length <= 165, `${copy.description.length} characters`);
  }
  const layout = readFileSync(`${WEBSITE}/layout.tsx`, "utf8");
  // The site's default title and description are the French ones (French first).
  assert.match(layout, /default: HOME_SEO\.fr\.title,/);
  assert.match(layout, /description: HOME_SEO\.fr\.description,/);
});

check("every indexable page declares its canonical URL", () => {
  for (const [route, file] of Object.entries(STATIC_PAGES)) {
    if (route === "/") {
      assert.equal(homeMetadata("fr", "https://takatak.ca").alternates?.canonical, "/");
      assert.equal(homeMetadata("en", "https://takatak.ca").alternates?.canonical, "/?lang=en");
      assert.equal(homeMetadata("es", "https://takatak.ca").alternates?.canonical, "/?lang=es");
      continue;
    }
    const source = readFileSync(`${WEBSITE}/${file}`, "utf8");
    assert.ok(source.includes(`canonical: "${route}"`), `${route} in ${file}`);
  }
  for (const [route, file] of Object.entries(DYNAMIC_PAGES)) {
    const source = readFileSync(`${WEBSITE}/${file}`, "utf8");
    assert.ok(source.includes(`canonical: \`${route}\``), `${route} in ${file}`);
  }
});

check("legal pages are indexable at their canonical address and aliases still redirect", () => {
  for (const [path, metadata] of Object.entries(LEGAL_PAGES)) {
    assert.equal(metadata.metadataBase.origin, getApplicationOrigin());
    assert.equal(metadata.alternates.canonical, path);
    assert.deepEqual(metadata.robots, { index: true, follow: true });
  }
  assert.match(readFileSync("src/app/privacy-policy/page.tsx", "utf8"), /redirect\("\/privacy"\)/);
  assert.match(readFileSync("src/app/terms-of-service/page.tsx", "utf8"), /redirect\("\/terms"\)/);
});

check("the sitemap includes every canonical page exactly once, with reciprocal home alternates", () => {
  const origin = getApplicationOrigin();
  const expected = [
    ...Object.keys(STATIC_PAGES), ...Object.keys(LEGAL_PAGES), "/?lang=en", "/?lang=es",
    ...servicePages.filter((s) => s.route === `/services/${s.slug}`).map((s) => s.route),
    ...MARKETPLACE_CATEGORIES.map((c) => `/marketplace/category/${c.slug}`),
    ...MARKETPLACE_PACKAGES.map((p) => `/marketplace/gigs/${p.id}`),
  ].map((path) => new URL(path, origin).href);
  const entries = sitemap();
  assert.deepEqual(entries.map((entry) => new URL(entry.url).href).sort(), expected.sort());
  const sitemapSource = readFileSync("src/app/sitemap.ts", "utf8");
  assert.doesNotMatch(sitemapSource, /new Date\(/, "sitemap must not claim the build time as content modification time");
  assert.ok(entries.every((entry) => entry.lastModified === undefined), "omit lastModified until a real content timestamp exists");
  const homes = entries.filter((entry) => new URL(entry.url).pathname === "/");
  assert.equal(homes.length, 3);
  for (const entry of homes) {
    assert.deepEqual(entry.alternates?.languages, {
      "fr-CA": origin + "/", "en-CA": origin + "/?lang=en", "es-CA": origin + "/?lang=es", "x-default": origin + "/",
    });
  }
  console.log(`    ${entries.length} canonical URLs, ${homes.length} home URLs with 4 hreflang links each`);
});

// Search Console, 2026-11-09: "Duplicate, Google chose different canonical than user".
// /services/domains and /services/hosting showed the /domain and /hosting pages a second time.
check("each page has one address: service aliases redirect permanently and stay out of the sitemap", () => {
  const config = readFileSync("next.config.ts", "utf8");
  const entries = sitemap().map((entry) => entry.url);
  assert.equal(new Set(entries).size, entries.length, "no address is listed twice");
  const paths = entries.map((url) => new URL(url).pathname);
  const moved = servicePages.filter((service) => service.route !== `/services/${service.slug}`);
  assert.deepEqual(moved.map((service) => service.route).sort(), ["/domain", "/hosting"]);
  for (const service of moved) {
    const alias = `/services/${service.slug}`;
    assert.ok(config.includes(`{ source: "${alias}", destination: "${service.route}", permanent: true }`), `${alias} redirects`);
    assert.ok(service.route in STATIC_PAGES, `${service.route} is an indexable page`);
    assert.ok(!paths.includes(alias), `${alias} is not in the sitemap`);
  }
});

check("page titles do not repeat the brand added by the title template", () => {
  for (const file of [...Object.values(STATIC_PAGES), ...Object.values(DYNAMIC_PAGES)]) {
    if (file === "page.tsx") continue;
    const source = readFileSync(`${WEBSITE}/${file}`, "utf8");
    assert.doesNotMatch(source, /title:\s*[`"][^`"]*— TAKATAK/, file);
  }
});

check("a shared og:image is generated for the public website", () => {
  const file = `${WEBSITE}/opengraph-image.tsx`;
  assert.ok(existsSync(file));
  const source = readFileSync(file, "utf8");
  assert.match(source, /export const size = \{ width: 1200, height: 630 \}/);
  assert.match(source, /export const alt = /);
});

check("homepage JSON-LD describes the organization and site, and cannot break out of its script tag", () => {
  const json = websiteStructuredData("https://takatak.ca/");
  assert.equal(json.includes("<"), false);
  const data = JSON.parse(json);
  const types = data["@graph"].map((node: { "@type": string }) => node["@type"]);
  assert.deepEqual([...types].sort(), ["Organization", "WebPage", "WebSite"]);
  assert.equal(data["@graph"][0].url, "https://takatak.ca");
  const site = data["@graph"].find((node: { "@type": string }) => node["@type"] === "WebSite");
  assert.match(site.potentialAction.target.urlTemplate, /^https:\/\/takatak\.ca\/search\?q=/);
  const home = readFileSync(`${WEBSITE}/page.tsx`, "utf8");
  assert.match(home, /type="application\/ld\+json"/);
  assert.match(home, /websiteStructuredData\(getApplicationOrigin\(\), lang\)/);
});

check("language URLs have reciprocal alternates, canonical and localized sharing metadata", () => {
  assert.match(HOME_SEO.es.title, /Sitios web, alojamiento y marketing/);
  assert.match(HOME_SEO.es.description, /Impulse su negocio/);
  for (const lang of ["en", "fr", "es"] as const) {
    const metadata = homeMetadata(lang, "https://takatak.ca/");
    assert.deepEqual(metadata.alternates?.languages, {
      "fr-CA": "https://takatak.ca/", "en-CA": "https://takatak.ca/?lang=en",
      "es-CA": "https://takatak.ca/?lang=es", "x-default": "https://takatak.ca/",
    });
    assert.deepEqual(metadata.title, { absolute: HOME_SEO[lang].title });
    assert.equal(metadata.description, HOME_SEO[lang].description);
    assert.equal(metadata.openGraph?.url, HOME_ROUTES[lang]);
    assert.equal(metadata.openGraph?.locale, `${lang}_CA`);
    assert.deepEqual(metadata.openGraph?.alternateLocale, ["fr", "en", "es"].filter((l) => l !== lang).map((l) => `${l}_CA`));
    assert.equal(metadata.openGraph?.title, HOME_SEO[lang].title);
    assert.equal(metadata.twitter?.title, HOME_SEO[lang].title);
    assert.equal(metadata.openGraph?.description, metadata.description);
    assert.equal(metadata.twitter?.description, metadata.description);
    const data = JSON.parse(websiteStructuredData("https://takatak.ca/", lang));
    const page = data["@graph"].find((node: { "@type": string }) => node["@type"] === "WebPage");
    const site = data["@graph"].find((node: { "@type": string }) => node["@type"] === "WebSite");
    const organization = data["@graph"].find((node: { "@type": string }) => node["@type"] === "Organization");
    assert.deepEqual(site.inLanguage.sort(), ["en-CA", "es-CA", "fr-CA"]);
    assert.deepEqual(organization.contactPoint.availableLanguage, ["English", "French"]);
    assert.equal(organization.description, metadata.description);
    assert.equal(page.name, HOME_SEO[lang].title);
    assert.equal(page.inLanguage, `${lang}-CA`);
    assert.equal(page.description, metadata.description);
    assert.equal(page.url, "https://takatak.ca" + HOME_ROUTES[lang]);
    assert.equal(page["@id"], page.url + "#webpage");
    assert.equal(page.about["@id"], "https://takatak.ca/#organization");
  }
});

check("Spanish homepage renders real visible Spanish copy with same-origin internal navigation", () => {
  const homeSource = readFileSync(`${WEBSITE}/page.tsx`, "utf8");
  assert.match(homeSource, /lang === "es"/);
  assert.match(homeSource, /<SpanishHomePage \/>/);

  const markup = renderToStaticMarkup(createElement(SpanishHomePage));
  assert.match(markup, /data-home-language="es"/);
  assert.match(markup, /Todo lo que su negocio necesita para crecer en línea\./);
  assert.match(markup, /Arme su plan a su ritmo\./);
  assert.match(markup, /Herramientas de IA dentro de su cuenta\./);
  assert.match(markup, /Preguntas frecuentes\./);
  assert.equal(markup.includes("TAK-TAK"), false, "legacy TAK-TAK branding leaked into the Spanish homepage");
  assert.match(markup, /TAKATAK/);
  for (const englishFallback of ["Build your plan", "Start today", "Frequently asked questions", "Your whole business"]) {
    assert.equal(markup.includes(englishFallback), false, `English fallback leaked into Spanish homepage: ${englishFallback}`);
  }
  for (const href of SPANISH_HOME_INTERNAL_LINKS) {
    assert.ok(href.startsWith("/") && !href.startsWith("//"), `same-origin relative link: ${href}`);
    assert.ok(markup.includes(`href="${href}"`), `Spanish homepage renders ${href}`);
  }
  assert.match(markup, /href="\/\?lang=en"/);
  assert.match(markup, /<a(?=[^>]*href="\/\?lang=es")(?=[^>]*aria-current="page")[^>]*>Español<\/a>/);
});

check("SEO follows the proxy's language while bilingual components keep their English fallback", () => {
  assert.equal(homeSeoLanguage("es", "fr"), "es");
  assert.equal(homeSeoLanguage(["es", "fr"], "en"), "es");
  assert.equal(homeSeoLanguage("invalid", "es"), "es");
  assert.equal(homeSeoLanguage(undefined, serverUiLanguage(null, null, "es-MX")), "es");
  assert.equal(homeSeoLanguage(undefined, "en"), "en");
  assert.equal(homeSeoLanguage(undefined, null), "fr");
  assert.equal(homeLanguage(["fr", "en"]), "fr");
  assert.equal(homeLanguage("<script>"), "fr");
  // Auth and other bilingual content continue to fall back to English.
  assert.equal(homeLanguage("es"), "en");
  assert.equal(requestedHomeLanguage("es"), "en");
  assert.equal(serverLanguage(null, "es"), "en");
  assert.equal(homeLanguage(null), "fr", "French first");
  assert.equal(homeLanguage("en"), "en");
});

check("the address and saved language take precedence over browser preferences", () => {
  assert.equal(requestedHomeLanguage("fr"), "fr");
  assert.equal(requestedHomeLanguage("en"), "en");
  assert.equal(requestedHomeLanguage(null), null);
  assert.equal(requestedHomeLanguage("FR"), null);
  assert.equal(requestedHomeLanguage("<script>"), null);
  assert.equal(serverLanguage(null, null), "fr", "no choice: French");
  assert.equal(serverLanguage("en", null), "en", "?lang=en");
  assert.equal(serverLanguage(null, "en"), "en", "the visitor chose English before");
  assert.equal(serverLanguage("fr", "en"), "fr", "the address wins over the remembered choice");
  assert.equal(serverLanguage("<script>", "<script>"), "fr");
  const proxy = readFileSync("src/proxy.ts", "utf8");
  assert.equal(serverUiLanguage(null, null, "es-MX, en-CA;q=0.8"), "es");
  assert.equal(serverUiLanguage(null, null, "es;q=0, en;q=0.8, fr;q=0.4"), "en");
  assert.equal(serverUiLanguage("unknown", "es", "fr"), "es");
  assert.equal(serverUiLanguage("fr", "es", "en"), "fr");
  assert.equal(serverUiLanguage("es", "fr", "en"), "es");
  assert.equal(serverUiLanguage(null, null, "de, it;q=0.5"), "fr");
  assert.match(proxy, /headers\.set\(HOME_LANGUAGE_HEADER, locale\)/);
  assert.match(proxy, /return !pathname\.startsWith\("\/api\/"\) && pathname !== "\/api" && !pathname\.startsWith\("\/dashboard"\);/, "every site page, not the API or the dashboard");
  assert.doesNotMatch(proxy, /LANGUAGE_FROM_ADDRESS/);
  assert.match(readFileSync(`${WEBSITE}/layout.tsx`, "utf8"), /initialLanguage=\{serverUiLanguage\(homeLocale\)\}/);
  // Without a server language the provider starts in French.
  function Probe() {
    const { lang } = useLanguage();
    return createElement("p", null, lang);
  }
  assert.equal(renderToStaticMarkup(createElement(LanguageProvider, { children: createElement(Probe) })), "<p>fr</p>");
  function SpanishProbe() {
    const { uiLang, lang, t } = useLanguage();
    return createElement("p", { lang: uiLang }, t("nav.getStarted"), " / ", lang);
  }
  const spanish = renderToStaticMarkup(createElement(LanguageProvider, {
    initialLanguage: serverUiLanguage(null, "es"),
    children: createElement(SpanishProbe),
  }));
  assert.equal(spanish, '<p lang="es">Empezar / en</p>');
  // The server reads the visitor's explicit language choice from the cookie.
  const i18n = readFileSync("src/lib/website/i18n.ts", "utf8");
  assert.match(i18n, /document\.cookie = `takatak_lang=\$\{lang\}; Path=\/; Max-Age=31536000; SameSite=Lax\$\{secure\}`/);
  assert.equal(LANGUAGE_COOKIE, "takatak_lang");
  assert.doesNotMatch(i18n, /navigator\.language/);
});

check("search results show French descriptions, like the pages (French first)", () => {
  const page = (file: string) => readFileSync(`${WEBSITE}/${file}`, "utf8");
  assert.match(page("services/[slug]/page.tsx"), /description: service\.tagline\.fr,/);
  assert.match(page("marketplace/category/[slug]/page.tsx"), /description: `Parcourez les forfaits \$\{categoryName\(category\.slug, category\.name, "fr"\)/);
  assert.match(page("marketplace/gigs/[id]/page.tsx"), /description: catalogText\(pkg\.description, "fr"\),/);
  for (const [file, words] of [
    ["domain/page.tsx", "Enregistrez votre .ca"],
    ["hosting/page.tsx", "Hébergement géré avec SSL gratuit"],
    ["monitoring/page.tsx", "Vérification de la disponibilité"],
    ["pricing/page.tsx", "Tarifs clairs en dollars canadiens"],
    ["privacy-manager/page.tsx", "Consultez les données que TAKATAK recueille"],
    ["services/page.tsx", "Tous les services TAKATAK"],
  ] as const) {
    assert.ok(page(file).includes(words), `${file}: French description`);
  }
  assert.match(readFileSync("src/lib/takbot/copy.ts", "utf8"), /description: "TAKATAK, le bot IA maître de TAKATAK/);
});

check("video clip modal moves, traps and restores keyboard focus", () => {
  const source = readFileSync("src/components/website/funnel/MediaLoop.tsx", "utf8");
  assert.match(source, /const previous = document\.activeElement instanceof HTMLElement/);
  assert.match(source, /closeButtonRef\.current\?\.focus\(\)/, "initial focus goes to the close control");
  assert.match(source, /e\.key !== "Tab"/, "Tab is trapped inside the modal");
  assert.match(source, /dialog\.querySelectorAll<HTMLElement>\(focusableSelector\)/);
  assert.match(source, /previous\?\.focus\(\)/, "focus returns to the opener on close");
});

check("French and English content render correctly before JavaScript runs", () => {
  function Probe() {
    const { lang, tx } = useLanguage();
    return createElement("p", { lang }, tx({ en: "Your business", fr: "Votre entreprise" }));
  }
  for (const lang of ["en", "fr"] as const) {
    const html = renderToStaticMarkup(createElement(LanguageProvider, { initialLanguage: lang, children: createElement(Probe) }));
    assert.equal(html, lang === "fr" ? '<p lang="fr">Votre entreprise</p>' : '<p lang="en">Your business</p>');
  }
});

console.log(`\n${passed} website SEO checks passed.`);
