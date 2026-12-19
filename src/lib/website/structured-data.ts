// Organization + WebPage + WebSite JSON-LD for the public homepage. Only facts that are
// already published on the site (name, domain, support email) are included.

import { brand } from "./brand";
import { HOME_PATHS, HOME_SEO, type HomeSeoLanguage } from "./home-seo";

export function websiteStructuredData(origin: string, lang: HomeSeoLanguage = "fr"): string {
  const base = origin.replace(/\/+$/, "");
  const url = base + HOME_PATHS[lang];
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: "Groupe TAKATAK",
        alternateName: brand.brandName,
        url: base,
        description: HOME_SEO[lang].description,
        email: brand.supportEmail,
        areaServed: "CA",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: brand.supportEmail,
          availableLanguage: ["English", "French"],
        },
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: HOME_SEO[lang].title,
        description: HOME_SEO[lang].description,
        inLanguage: `${lang}-CA`,
        isPartOf: { "@id": `${base}/#website` },
        about: { "@id": `${base}/#organization` },
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        name: brand.brandName,
        url: base,
        inLanguage: Object.keys(HOME_PATHS).map((language) => `${language}-CA`),
        publisher: { "@id": `${base}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${base}/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
  // Escape "<" so the payload can never close the surrounding <script> tag.
  return JSON.stringify(graph).replace(/</g, "\\u003c");
}
