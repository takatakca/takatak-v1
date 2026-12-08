import { en, type TranslationKey } from "./translations/en";
import { fr } from "./translations/fr";
import { es } from "./translations/es";

export type Language = "en" | "fr";
export const LANGUAGES: readonly Language[] = ["en", "fr"];
export const STORAGE_KEY = "takatak.lang";

/**
 * Language shown in the site chrome (owner's directive, 2026-12-07: FR/EN/ES
 * always visible). Spanish is layered on top of the bilingual site: the
 * header, menu, footer, offer pop-up and help bubble are written in Spanish,
 * and any text not yet translated falls back to English. Page content keeps
 * using `Language` (fr/en), so "es" reads the English content.
 */
export type UiLanguage = Language | "es";
export const UI_LANGUAGES: readonly UiLanguage[] = ["fr", "en", "es"];

export function isUiLanguage(value: unknown): value is UiLanguage {
  return value === "en" || value === "fr" || value === "es";
}

/** The content language behind a chrome language: Spanish reads English content. */
export function contentLanguage(ui: UiLanguage): Language {
  return ui === "es" ? "en" : ui;
}

const dicts: Record<Language, Record<string, string>> = { en, fr };

/** Locale used for CAD formatting and speech recognition. */
export const speechLocale: Record<Language, string> = { en: "en-CA", fr: "fr-CA" };

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "fr";
}

export function detectLanguage(): Language {
  if (typeof window === "undefined") return "fr";
  // A link that says which language to open (?lang=fr or ?lang=en) wins, and is remembered for the next pages.
  try {
    const fromUrl = new URL(window.location.href).searchParams.get("lang");
    if (isLanguage(fromUrl)) {
      storeLanguage(fromUrl);
      return fromUrl;
    }
  } catch {
    /* malformed URL: fall through */
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLanguage(stored)) return stored;
  } catch {
    /* storage may be unavailable */
  }
  // French first (owner's decision, 2026-11-30): English only when asked for.
  return "fr";
}

export function storeLanguage(lang: UiLanguage): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
  // The server reads the same choice (cookie takatak_lang, see home-seo.ts), so
  // the next pages are written in it before JavaScript runs.
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `takatak_lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  } catch {
    /* ignore */
  }
}

export function translate(
  lang: UiLanguage,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const raw = (lang === "es" ? es[key] : dicts[lang]?.[key]) ?? dicts.en[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name: string) =>
    name in vars ? String(vars[name]) : m,
  );
}

/** Pick the right side of a bilingual content pair. */
export function pick<T>(lang: UiLanguage, value: { en: T; fr: T; es?: T }): T {
  if (lang === "es") return value.es ?? value.en;
  return lang === "fr" ? value.fr : value.en;
}

/** The chrome language saved in this browser (?lang=, then storage), or null. */
export function detectUiLanguage(): UiLanguage | null {
  if (typeof window === "undefined") return null;
  try {
    const fromUrl = new URL(window.location.href).searchParams.get("lang");
    if (isUiLanguage(fromUrl)) return fromUrl;
  } catch {
    /* malformed URL */
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isUiLanguage(stored)) return stored;
  } catch {
    /* storage may be unavailable */
  }
  return null;
}

export type { TranslationKey };