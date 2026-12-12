import { headers } from "next/headers";

import { AuthText } from "@/components/auth/auth-text";
import { HOME_LANGUAGE_HEADER, homeLanguage } from "@/lib/website/home-seo";

/** Bilingual sign-in copy follows the visitor's content language. */
export async function LocalText({ fr, en }: { fr: string; en: string }) {
  const locale = (await headers()).get(HOME_LANGUAGE_HEADER);
  const lang = locale ? homeLanguage(locale) : null;
  if (lang === "fr") return <>{fr}</>;
  if (lang === "en") return <>{en}</>;
  return <AuthText fr={fr} en={en} />;
}
