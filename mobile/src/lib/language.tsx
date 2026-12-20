import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getLocales } from "expo-localization";
import * as SecureStore from "expo-secure-store";
import { resolveLanguage, translate } from "./i18n";
import type { Language } from "./i18n";

const LANGUAGE_KEY = "tk.language.v1";
const DEVICE_LOCALE = getLocales()[0]?.languageTag ?? getLocales()[0]?.languageCode ?? "fr";

type LanguageState = {
  language: Language;
  ready: boolean;
  setLanguage: (language: Language) => Promise<void>;
  t: (french: string, english: string) => string;
};

const LanguageContext = createContext<LanguageState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageValue] = useState<Language>(() => resolveLanguage(null, DEVICE_LOCALE));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await SecureStore.getItemAsync(LANGUAGE_KEY).catch(() => null);
      if (!mounted) return;
      setLanguageValue(resolveLanguage(saved, DEVICE_LOCALE));
      setReady(true);
    })();
    return () => { mounted = false; };
  }, []);

  const setLanguage = useCallback(async (next: Language) => {
    setLanguageValue(next);
    await SecureStore.setItemAsync(LANGUAGE_KEY, next).catch(() => undefined);
  }, []);

  const t = useCallback((french: string, english: string) => translate(language, french, english), [language]);
  const value = useMemo(() => ({ language, ready, setLanguage, t }), [language, ready, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("LanguageProvider missing");
  return value;
}
