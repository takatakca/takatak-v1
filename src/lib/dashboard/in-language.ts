/** "Français · English" → the part in the account's language; any other text as it is. */
export function inLanguage(text: string, lang: "fr" | "en"): string {
  const parts = text.split(" · ");
  return parts.length === 2 ? parts[lang === "fr" ? 0 : 1].trim() : text;
}
