"use client";

import { Globe } from "lucide-react";
import { useLanguage } from "@/lib/website/use-language";
import type { UiLanguage } from "@/lib/website/i18n";

// FR / EN / ES always visible (owner's directive, 2026-12-07).
const OPTIONS: readonly { value: UiLanguage; label: string; name: string }[] = [
  { value: "fr", label: "FR", name: "Français" },
  { value: "en", label: "EN", name: "English" },
  { value: "es", label: "ES", name: "Español" },
];

export function LanguageSwitcher({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { uiLang, setLang, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t("lang.switch")}
      className={`inline-flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5 ${className}`}
    >
      <Globe size={13} className={`mx-1 shrink-0 text-muted-foreground ${compact ? "hidden sm:block" : ""}`} aria-hidden />
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => setLang(o.value)}
          aria-pressed={uiLang === o.value}
          lang={o.value}
          title={o.name}
          className={`rounded ${compact ? "px-1.5 sm:px-2" : "px-2"} py-1 text-[12px] font-semibold transition-colors ${
            uiLang === o.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}