import type { MetadataRoute } from "next";

import { getApplicationOrigin } from "@/lib/config/app-origin";
import { MARKETPLACE_CATEGORIES } from "@/lib/website/marketplace-catalog";
import { MARKETPLACE_PACKAGES } from "@/lib/website/marketplace-catalog";
import { servicePages } from "@/lib/website/service-pages";
import { HOME_PATHS, homeLanguageAlternates } from "@/lib/website/home-seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getApplicationOrigin();

  const paths = [
    "/marketplace",
    "/marketplace/search",
    "/marketplace/post-project",
    "/domain",
    "/hosting",
    "/monitoring",
    "/deals",
    "/pricing",
    "/takbot",
    "/reviews",
    "/audit",
    "/infolettre",
    "/free-tools",
    "/services",
    "/privacy-manager",
    "/privacy",
    "/terms",
    "/search",
    "/about",
    "/contact",
    "/freelancers",
    // Sales pages linked from the homepage, the services page and the menus.
    "/clover",
    "/foodhub",
    "/seo",
    "/transfert",
  ];

  return [
    ...Object.values(HOME_PATHS).map((path) => ({
      url: path === "/" ? baseUrl : baseUrl + path,
      alternates: { languages: homeLanguageAlternates(baseUrl) },
      changeFrequency: "weekly" as const,
      priority: 1,
    })),

    ...paths.map((path) => ({
      url: baseUrl + path,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),

    // Services whose page lives elsewhere (/domain, /hosting) are listed once, above.
    ...servicePages.filter((service) => service.route === `/services/${service.slug}`).map((service) => ({
      url: `${baseUrl}${service.route}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),

    ...MARKETPLACE_CATEGORIES.map(
      (category) => ({
        url: `${baseUrl}/marketplace/category/${category.slug}`,
        lastModified: new Date(),
        changeFrequency:
          "weekly" as const,
        priority: 0.7,
      }),
    ),

    ...MARKETPLACE_PACKAGES.map(
      (item) => ({
        url: `${baseUrl}/marketplace/gigs/${item.id}`,
        lastModified: new Date(),
        changeFrequency:
          "weekly" as const,
        priority: 0.6,
      }),
    ),
  ];
}
