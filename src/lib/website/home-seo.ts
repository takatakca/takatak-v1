import type { Metadata } from "next";
import { browserDashboardLocale, isDashboardLocale } from "../dashboard/ui-language";
import type { UiLanguage } from "./i18n";

export type HomeLanguage = "en" | "fr";
// Metadata follows the visible interface even when some content falls back to English.
export type HomeSeoLanguage = UiLanguage;
export const HOME_LANGUAGE_HEADER = "x-takatak-home-language";

/** The site language: French unless English is asked for (owner's decision, 2026-11-30). */
export function homeLanguage(value: unknown): HomeLanguage {
  // Spanish (2026-12-07) is a chrome layer over the English content.
  return value === "en" || value === "es" ? "en" : "fr";
}

/** Cookie that remembers the language a visitor chose, so the server writes it. */
export const LANGUAGE_COOKIE = "takatak_lang";

/**
 * The language the address asks for (?lang=fr or ?lang=en), or null.
 */
export function requestedHomeLanguage(value: string | null): HomeLanguage | null {
  if (value === "es") return "en"; // Spanish chrome over English content (2026-12-07)
  return value === "fr" || value === "en" ? value : null;
}

export const HOME_SEO = {
  en: {
    title: "TAKATAK — Websites, Hosting & Digital Marketing in Montréal",
    description: "Grow your business with TAKATAK in Montréal: websites, domains, secure hosting, digital marketing, social media and AI tools in one bilingual dashboard.",
  },
  fr: {
    title: "TAKATAK — Sites web, hébergement et marketing à Montréal",
    description: "Développez votre entreprise avec TAKATAK à Montréal : sites web, domaines, hébergement, marketing numérique, réseaux sociaux et outils IA dans un seul espace.",
  },
  es: {
    title: "TAKATAK — Sitios web, alojamiento y marketing en Montreal",
    description: "Impulse su negocio en Montreal con TAKATAK. Gestione su sitio web, dominio, alojamiento, marketing digital, redes sociales y herramientas de IA en un solo lugar.",
  },
} as const satisfies Record<HomeSeoLanguage, { title: string; description: string }>;

/** Keep the UI preference distinct from the fallback language of bilingual content. */
export function serverUiLanguage(
  query: string | null,
  cookie?: string | null,
  acceptLanguage: string | null = null,
): UiLanguage {
  if (isDashboardLocale(query)) return query;
  if (isDashboardLocale(cookie)) return cookie;
  return browserDashboardLocale(acceptLanguage, "fr");
}

export function serverLanguage(query: string | null, cookie: string | null | undefined): HomeLanguage {
  return homeLanguage(serverUiLanguage(query, cookie));
}

export const HOME_PATHS = { fr: "/", en: "/?lang=en", es: "/?lang=es" } as const satisfies Record<HomeSeoLanguage, string>;

/** Match the proxy's first query value, then its cookie/browser selection. */
export function homeSeoLanguage(query: string | string[] | undefined, resolved: string | null): HomeSeoLanguage {
  const value = Array.isArray(query) ? query[0] : query;
  return serverUiLanguage(value ?? null, resolved);
}

export function homeLanguageAlternates(origin: string) {
  const base = origin.replace(/\/+$/, "");
  return {
    "fr-CA": base + HOME_PATHS.fr,
    "en-CA": base + HOME_PATHS.en,
    "es-CA": base + HOME_PATHS.es,
    "x-default": base + HOME_PATHS.fr,
  };
}

export function homeMetadata(lang: HomeSeoLanguage, origin: string): Metadata {
  const copy = HOME_SEO[lang];
  const canonical = HOME_PATHS[lang];
  return {
    title: { absolute: copy.title },
    description: copy.description,
    alternates: { canonical, languages: homeLanguageAlternates(origin) },
    openGraph: {
      type: "website", siteName: "TAKATAK", ...copy, url: canonical,
      locale: `${lang}_CA`,
      alternateLocale: Object.keys(HOME_PATHS).filter((other) => other !== lang).map((other) => `${other}_CA`),
    },
    twitter: { card: "summary_large_image", ...copy },
  };
}
