export type Language = "fr" | "en";

export function resolveLanguage(saved: string | null | undefined, deviceLocale: string | null | undefined): Language {
  if (saved === "fr" || saved === "en") return saved;
  const code = (deviceLocale ?? "").toLowerCase().split(/[-_]/u)[0];
  return code === "en" ? "en" : "fr";
}

export function translate(language: Language, french: string, english: string): string {
  return language === "fr" ? french : english;
}

export function localeFor(language: Language): string {
  return language === "fr" ? "fr-CA" : "en-CA";
}
