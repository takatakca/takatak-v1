import { headers } from "next/headers";

import { AuthText } from "@/components/auth/auth-text";
import { HOME_LANGUAGE_HEADER } from "@/lib/website/home-seo";

/**
 * Sign-in page text, written by the server in the site language (French
 * unless ?lang=en or the visitor's earlier choice says English). Without a
 * server language, the browser picks it (both versions are sent).
 */
export async function LocalText({ fr, en }: { fr: string; en: string }) {
  const lang = (await headers()).get(HOME_LANGUAGE_HEADER);
  if (lang === "fr") return <>{fr}</>;
  if (lang === "en") return <>{en}</>;
  return <AuthText fr={fr} en={en} />;
}
