"use client";

import { useLanguage } from "@/lib/website/use-language";

/**
 * Text in the visitor's language on the public sign-in and sign-up pages,
 * which are server components: `<AuthText fr="…" en="…" />`.
 */
export function AuthText({ fr, en }: { fr: string; en: string }) {
  const { lang } = useLanguage();
  return <>{lang === "fr" ? fr : en}</>;
}
