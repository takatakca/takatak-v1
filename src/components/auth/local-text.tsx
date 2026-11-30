import { headers } from "next/headers";

import { AuthText } from "@/components/auth/auth-text";
import { HOME_LANGUAGE_HEADER } from "@/lib/website/home-seo";

/**
 * Sign-in page text. When the address chose the language (?lang=fr or
 * ?lang=en), the server writes only that language; otherwise the browser picks
 * the visitor's language (both versions are sent).
 */
export async function LocalText({ fr, en }: { fr: string; en: string }) {
  const lang = (await headers()).get(HOME_LANGUAGE_HEADER);
  if (lang === "fr") return <>{fr}</>;
  if (lang === "en") return <>{en}</>;
  return <AuthText fr={fr} en={en} />;
}
