"use client";

import Link from "next/link";
import { ArrowRight, LifeBuoy } from "lucide-react";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import type { ModulePlaceholderDef } from "@/lib/dashboard/types";

const COPY = {
  badge: { fr: "Fait par l’équipe TAKATAK", en: "Done by the TAKATAK team" },
  notice: {
    fr: "Cet espace n’est pas encore en libre-service. L’équipe TAKATAK s’en occupe pour vous : écrivez-nous et nous le faisons.",
    en: "This space is not self-serve yet. The TAKATAK team handles it for you: write to us and we do it.",
  },
  ask: { fr: "Demander à l’équipe", en: "Ask the team" },
  back: { fr: "Retour au tableau de bord", en: "Back to dashboard" },
} as const;

// Shown for a dashboard space that is not self-serve yet. Clients never see
// internal build notes here: they see what the space is for and a direct way
// to have the TAKATAK team do it for them now.
/** "Français · English" → the part in the account's language; any other text as it is. */
export function inLanguage(text: string, lang: "fr" | "en"): string {
  const parts = text.split(" · ");
  return parts.length === 2 ? parts[lang === "fr" ? 0 : 1].trim() : text;
}

// Its words follow the account's language (Account settings › Preferences).
export function ModulePlaceholder({ def }: { def: ModulePlaceholderDef }) {
  const lang = useDashboardLanguage();
  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{inLanguage(def.title, lang)}</h1>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          {COPY.badge[lang]}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-slate-600">{inLanguage(def.purpose, lang)}</p>

      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
        <div className="flex items-start gap-3">
          <LifeBuoy size={18} className="mt-0.5 shrink-0 text-blue-700" aria-hidden />
          <p className="text-sm font-medium leading-relaxed text-slate-900">{COPY.notice[lang]}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/support"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            {COPY.ask[lang]} <ArrowRight size={15} aria-hidden />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300"
          >
            {COPY.back[lang]}
          </Link>
        </div>
      </div>
    </div>
  );
}
