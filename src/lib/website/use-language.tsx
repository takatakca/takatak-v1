"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  detectLanguage,
  isLanguage,
  STORAGE_KEY,
  storeLanguage,
  translate,
  pick,
  type Language,
  type TranslationKey,
} from "@/lib/website/i18n";

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggle: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  tx: <T>(value: { en: T; fr: T }) => T;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children, initialLanguage }: { children: ReactNode; initialLanguage?: Language }) {
  // The language the server wrote the page in (French unless the address or
  // the visitor's earlier choice says English), so the first render matches.
  const [lang, setLangState] = useState<Language>(initialLanguage ?? "fr");

  useEffect(() => {
    if (initialLanguage) return;
    const detected = detectLanguage();
    if (detected !== "en") setLangState(detected);
  }, [initialLanguage]);

  useEffect(() => {
    if (!initialLanguage) return;
    setLangState(initialLanguage);
    try {
      const fromUrl = new URL(window.location.href).searchParams.get("lang");
      // A language in the address (?lang=fr): remember it, so the next pages open in it too.
      if (isLanguage(fromUrl)) {
        storeLanguage(fromUrl);
        return;
      }
      // A choice saved in this browser before the server could read it (no
      // cookie yet): keep honouring it, and let the server know from now on.
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isLanguage(stored)) {
        storeLanguage(stored);
        if (stored !== initialLanguage) setLangState(stored);
      }
    } catch {
      /* malformed URL or storage unavailable: keep the server's language */
    }
  }, [initialLanguage]);

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    storeLanguage(next);
    if (window.location.pathname === "/") {
      // French lives at "/", English at "/?lang=en".
      const url = new URL(window.location.href);
      if (next === "en") url.searchParams.set("lang", "en");
      else url.searchParams.delete("lang");
      window.history.replaceState(null, "", url);
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggle: () => setLang(lang === "en" ? "fr" : "en"),
      t: (key, vars) => translate(lang, key, vars),
      tx: (v) => pick(lang, v),
    }),
    [lang, setLang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (ctx) return ctx;
  // Safe fallback so components never crash outside the provider.
  return {
    lang: "en",
    setLang: () => undefined,
    toggle: () => undefined,
    t: (key, vars) => translate("en", key, vars),
    tx: (v) => v.en,
  };
}
