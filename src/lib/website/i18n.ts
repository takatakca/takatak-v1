import { en, type TranslationKey } from "./translations/en";
import { fr } from "./translations/fr";

export type Language = "en" | "fr";
export const LANGUAGES: readonly Language[] = ["en", "fr"];
export const STORAGE_KEY = "takatak.lang";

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

export function storeLanguage(lang: Language): void {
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
  lang: Language,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const raw = dicts[lang]?.[key] ?? dicts.en[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name: string) =>
    name in vars ? String(vars[name]) : m,
  );
}

/** Pick the right side of a bilingual content pair. */
export function pick<T>(lang: Language, value: { en: T; fr: T }): T {
  return lang === "fr" ? value.fr : value.en;
}

export type { TranslationKey };