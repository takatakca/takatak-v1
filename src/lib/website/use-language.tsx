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
  contentLanguage,
  detectUiLanguage,
  storeLanguage,
  translate,
  pick,
  type Language,
  type TranslationKey,
  type UiLanguage,
} from "@/lib/website/i18n";

interface LanguageContextValue {
  /** Content language (fr/en). Spanish visitors read the English content. */
  lang: Language;
  /** Language chosen in the FR/EN/ES switch (2026-12-07). */
  uiLang: UiLanguage;
  setLang: (lang: UiLanguage) => void;
  toggle: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  tx: <T>(value: { en: T; fr: T; es?: T }) => T;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children, initialLanguage, replaceHomeAction, lockLanguage = false }: {
  children: ReactNode;
  initialLanguage?: UiLanguage;
  replaceHomeAction?: (href: string) => void;
  /** Inside the dashboard the account language wins: no stored website choice overrides it. */
  lockLanguage?: boolean;
}) {
  const [uiLang, setUiLang] = useState<UiLanguage>(initialLanguage ?? "fr");
  const lang = contentLanguage(uiLang);

  useEffect(() => {
    if (lockLanguage) {
      setUiLang(initialLanguage ?? "fr");
      return;
    }
    // Older visitors may have a stored choice from before the cookie existed.
    const saved = detectUiLanguage();
    setUiLang(saved ?? initialLanguage ?? "fr");
    if (saved) {
      storeLanguage(saved);
      if (saved !== initialLanguage && window.location.pathname === "/") {
        replaceHomeAction?.(window.location.href);
      }
    }
  }, [initialLanguage, replaceHomeAction, lockLanguage]);

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = uiLang;
  }, [uiLang]);

  const setLang = useCallback((next: UiLanguage) => {
    if (lockLanguage) return;
    setUiLang(next);
    storeLanguage(next);
    const url = new URL(window.location.href);
    if (url.pathname === "/" || url.searchParams.has("lang")) {
      // French lives at "/", English at "/?lang=en", Spanish at "/?lang=es".
      if (next === "fr") url.searchParams.delete("lang");
      else url.searchParams.set("lang", next);
      // Refresh the server-rendered metadata and JSON-LD along with the home UI.
      if (url.pathname === "/" && replaceHomeAction) replaceHomeAction(url.href);
      else window.history.replaceState(null, "", url);
    }
  }, [replaceHomeAction, lockLanguage]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      uiLang,
      setLang,
      toggle: () => setLang(lang === "en" ? "fr" : "en"),
      t: (key, vars) => translate(uiLang, key, vars),
      tx: (v) => pick(uiLang, v),
    }),
    [lang, uiLang, setLang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (ctx) return ctx;
  // Safe fallback so components never crash outside the provider.
  return {
    lang: "en",
    uiLang: "en",
    setLang: () => undefined,
    toggle: () => undefined,
    t: (key, vars) => translate("en", key, vars),
    tx: (v) => v.en,
  };
}
