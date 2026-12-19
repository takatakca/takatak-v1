"use client";

import { ArrowRight, BadgeCheck, Building2, Landmark, ShieldCheck } from "lucide-react";

import { Link } from "@/lib/website/nav";
import { useLanguage } from "@/lib/website/use-language";

type Bi = { en: string; fr: string };

/**
 * Corporate credibility band (Matt, 2026-12-16): what "corporate" means for
 * TAKATAK without deforming the premium navy/electric look — who we are,
 * real proof from the group's own live platforms, governance and compliance
 * in plain sight, and a clear contact path. No invented client logos, no
 * invented numbers, prices untouched. Cards sit side by side and swipe
 * left-right on mobile (snap), grid on desktop — never stacked containers.
 */
const PROOF: readonly { kicker: Bi; title: Bi; body: Bi; to: string }[] = [
  {
    kicker: { en: "Live platforms", fr: "Plateformes en ligne" },
    title: { en: "Built and operated in Montréal", fr: "Bâties et opérées à Montréal" },
    body: {
      en: "FoodHub, MIMT, BesoinAvocat and ON2GO run on the same TAKATAK foundation we sell: one dashboard, real data, live proof.",
      fr: "FoodHub, MIMT, BesoinAvocat et ON2GO roulent sur la même fondation TAKATAK que nous vendons : un seul tableau de bord, vraies données, preuve en ligne.",
    },
    to: "/ecosystem",
  },
  {
    kicker: { en: "Instant audit", fr: "Audit instantané" },
    title: { en: "Your Google reviews, live", fr: "Vos avis Google, en direct" },
    body: {
      en: "Type your company name and see the result right away — no form, no waiting a week for an answer.",
      fr: "Écrivez le nom de votre entreprise et voyez le résultat tout de suite — pas de formulaire, pas une semaine d’attente.",
    },
    to: "/audit",
  },
  {
    kicker: { en: "Visual advertising", fr: "Publicité visuelle" },
    title: { en: "CPM / DSP, explained clearly", fr: "CPM / DSP, expliqué clairement" },
    body: {
      en: "Visual Online Ad Display bought by the thousand impressions (CPM) through a demand-side platform (DSP), reported in your dashboard.",
      fr: "De la publicité visuelle achetée au mille affichages (CPM) via une plateforme d’achat média (DSP), rapportée dans votre tableau de bord.",
    },
    to: "/marketplace",
  },
  {
    kicker: { en: "Transparent pricing", fr: "Prix transparents" },
    title: { en: "The price before you buy", fr: "Le prix avant d’acheter" },
    body: {
      en: "Starting prices are public, in Canadian dollars before taxes. Custom work gets a quote first, in writing.",
      fr: "Les prix de départ sont publics, en dollars canadiens avant taxes. Le travail sur mesure reçoit d’abord une soumission écrite.",
    },
    to: "/pricing",
  },
];

export function CorporateTrustBand() {
  const { lang } = useLanguage();
  const c = (v: Bi) => v[lang];

  return (
    <section
      aria-labelledby="corporate-title"
      className="relative overflow-hidden bg-[#060D1F] text-white"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_15%_0%,rgba(41,195,255,0.16),transparent_60%),radial-gradient(50%_45%_at_90%_100%,rgba(31,139,255,0.14),transparent_60%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:py-16 lg:py-20">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/75 ring-1 ring-white/10">
          <Building2 size={13} className="text-sky-300" aria-hidden />
          {lang === "fr" ? "Groupe TAKATAK · Montréal, Québec" : "Groupe TAKATAK · Montréal, Québec"}
        </p>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <h2
              id="corporate-title"
              className="text-[32px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-4xl lg:text-[44px]"
            >
              {lang === "fr"
                ? "Une entreprise d’ici. Des preuves, pas des slogans."
                : "A company from here. Proof, not slogans."}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/72">
              {lang === "fr"
                ? "TAKATAK bâtit, héberge et fait grandir la présence en ligne des entreprises avec ses propres logiciels. Ce que nous vendons, nous l’opérons d’abord pour nos propres marques — et vous le voyez en direct."
                : "TAKATAK builds, hosts and grows businesses online with its own software. What we sell, we operate first for our own brands — and you can see it live."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/audit"
              className="tk-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold"
            >
              {lang === "fr" ? "Audit avis en direct" : "Live review audit"}
              <ArrowRight size={15} aria-hidden />
            </Link>
            <Link
              to="/contact"
              className="tk-btn-ghost inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold"
            >
              {lang === "fr" ? "Parler à l’équipe" : "Talk to the team"}
            </Link>
          </div>
        </div>

        <div
          role="region"
          aria-label={lang === "fr" ? "Preuves TAKATAK, balayez de gauche à droite" : "TAKATAK proof, swipe left to right"}
          className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0"
        >
          {PROOF.map((p) => (
            <Link
              key={p.title.en}
              to={p.to}
              className="tk-glass tk-lift group flex w-[82%] shrink-0 snap-start flex-col rounded-3xl p-6 sm:w-[46%] lg:w-auto"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-300">
                {c(p.kicker)}
              </span>
              <span className="mt-3 text-[19px] font-bold leading-snug text-white">{c(p.title)}</span>
              <span className="mt-2 flex-1 text-[14px] leading-6 text-white/65">{c(p.body)}</span>
              <span className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-sky-300">
                {lang === "fr" ? "Voir en direct" : "See it live"}
                <ArrowRight size={14} aria-hidden className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-4 rounded-3xl bg-white/[0.04] p-6 ring-1 ring-white/10 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span
              aria-hidden
              className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#1F8BFF,#29C3FF)] text-white"
            >
              <ShieldCheck size={19} />
            </span>
            <div>
              <h3 className="text-[16px] font-bold text-white">
                {lang === "fr" ? "Gouvernance et conformité, en pleine vue" : "Governance and compliance, in plain sight"}
              </h3>
              <p className="mt-1 max-w-2xl text-[14px] leading-6 text-white/65">
                {lang === "fr"
                  ? "Protection des renseignements personnels selon la Loi 25 du Québec. Responsable : Pierre Lévesque. Français d’abord, anglais aussi, prix en dollars canadiens avant taxes."
                  : "Personal-information protection under Québec’s Law 25. Privacy officer: Pierre Lévesque. French first, English alongside, prices in Canadian dollars before taxes."}
              </p>
            </div>
          </div>
          <nav
            aria-label={lang === "fr" ? "Conformité et contact" : "Compliance and contact"}
            className="flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] font-semibold"
          >
            <Link to="/privacy" className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200">
              <BadgeCheck size={14} aria-hidden />
              {lang === "fr" ? "Confidentialité" : "Privacy"}
            </Link>
            <Link to="/terms" className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200">
              <Landmark size={14} aria-hidden />
              {lang === "fr" ? "Conditions" : "Terms"}
            </Link>
            <Link to="/about" className="text-sky-300 hover:text-sky-200">
              {lang === "fr" ? "À propos du groupe" : "About the group"}
            </Link>
            <Link to="/contact" className="text-sky-300 hover:text-sky-200">
              Contact
            </Link>
          </nav>
        </div>

        <p className="mt-5 text-[12px] leading-5 text-white/45">
          {lang === "fr"
            ? "Groupe TAKATAK est le nom public. Entité légale : Quadro Holdings Ltée (NEQ 1176760537), Montréal, Québec."
            : "Groupe TAKATAK is the public name. Legal entity: Quadro Holdings Ltée (NEQ 1176760537), Montréal, Québec."}
        </p>
      </div>
    </section>
  );
}
