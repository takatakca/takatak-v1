"use client";

// Marketplace unique 2026-12-16 (ordre Matt 08:44) : l'offre Visual Online
// Ad Display pour les clients CPM/DSP premium, en langage clair. Aucun
// tarif CPM inventé : les prix vivent dans le catalogue (catégorie
// online_advertising) et la réservation passe par le projet sur mesure.
// Photo/vidéo existantes seulement (MediaLoop + media-manifest).

import { ArrowRight, Gauge, MonitorPlay, Target } from "lucide-react";

import { MediaLoop } from "@/components/website/funnel/MediaLoop";
import { Link } from "@/lib/website/nav";
import { useLanguage } from "@/lib/website/use-language";

const COPY = {
  eyebrow: { fr: "Visual Online Ad Display", en: "Visual Online Ad Display" },
  title: {
    fr: "Vos annonces visuelles, achetées au CPM, pilotées en DSP.",
    en: "Your visual ads, bought on CPM, run through a DSP.",
  },
  lead: {
    fr: "Une seule place pour réserver vos campagnes d'affichage en ligne : créatifs image et vidéo premium, diffusion ciblée, résultats lisibles dans votre tableau de bord TAKATAK.",
    en: "One place to reserve your online display campaigns: premium image and video creative, targeted delivery, and results you can read in your TAKATAK dashboard.",
  },
  points: [
    {
      icon: Gauge,
      title: { fr: "CPM clair", en: "Clear CPM" },
      body: {
        fr: "CPM = le coût pour 1 000 affichages de votre annonce. Vous savez ce que coûte chaque tranche de visibilité avant de réserver.",
        en: "CPM = the cost per 1,000 times your ad is shown. You know what each slice of visibility costs before you reserve.",
      },
    },
    {
      icon: Target,
      title: { fr: "DSP piloté par TAKATAK", en: "DSP run by TAKATAK" },
      body: {
        fr: "La DSP est la plateforme d'achat média qui place vos annonces sur les bons sites et les bonnes audiences. On la configure, on la surveille, vous gardez le contrôle du budget.",
        en: "The DSP is the media-buying platform that places your ads on the right sites and audiences. We set it up and watch it; you keep control of the budget.",
      },
    },
    {
      icon: MonitorPlay,
      title: { fr: "Créatifs premium", en: "Premium creative" },
      body: {
        fr: "Images et vidéos pensées pour l'affichage : formats web, réseaux sociaux et écrans, livrés prêts à diffuser.",
        en: "Image and video made for display: web, social and screen formats, delivered ready to run.",
      },
    },
  ],
  reserve: { fr: "Réserver une campagne", en: "Reserve a campaign" },
  packages: { fr: "Voir les forfaits publicité", en: "See advertising packages" },
  note: {
    fr: "Budget média dans votre compte, frais de gestion affichés avant de commencer, aucun engagement à long terme.",
    en: "Media budget stays in your account, management fees shown before you start, no long-term lock-in.",
  },
} as const;

/** Visual Online Ad Display (CPM/DSP) premium block of the single marketplace. */
export function AdDisplaySection() {
  const { lang } = useLanguage();
  return (
    <section
      id="publicite-cpm-dsp"
      aria-labelledby="ad-display-title"
      className="brand-dark relative isolate scroll-mt-24 overflow-hidden rounded-3xl bg-[#060D1F] text-[#F5F8FC]"
    >
      <MediaLoop
        photo="/photos/pro-bureau.webp"
        alt={lang === "fr" ? "Un professionnel au travail dans un bureau lumineux" : "A professional at work in a bright office"}
        videoKey="marketing"
        focus="55% 40%"
        sizes="(min-width: 1280px) 1216px, 100vw"
        className="absolute inset-0 -z-10"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(6_13_31/0.97)_0%,rgb(6_13_31/0.9)_48%,rgb(11_27_61/0.55)_82%,rgb(11_27_61/0.35)_100%)]"
      />
      <div className="relative px-5 py-10 sm:px-8 md:py-14 lg:px-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#29C3FF]">{COPY.eyebrow[lang]}</p>
        <h2 id="ad-display-title" className="mt-4 max-w-2xl text-balance text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] md:text-4xl">
          <span className="tk-gradient-text">{COPY.title[lang]}</span>
        </h2>
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-white/75">{COPY.lead[lang]}</p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {COPY.points.map((point) => (
            <div key={point.title.en} className="rounded-2xl bg-white/[0.05] p-5 ring-1 ring-white/10 backdrop-blur-sm">
              <point.icon size={20} className="text-[#29C3FF]" aria-hidden />
              <h3 className="mt-3 text-[15px] font-bold text-white">{point.title[lang]}</h3>
              <p className="mt-1.5 text-[13.5px] leading-6 text-white/70">{point.body[lang]}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to="/marketplace/post-project"
            className="tk-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#29C3FF]"
          >
            {COPY.reserve[lang]} <ArrowRight size={16} aria-hidden />
          </Link>
          <Link
            to="/marketplace/category/$slug"
            params={{ slug: "online_advertising" }}
            className="tk-btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#29C3FF]"
          >
            {COPY.packages[lang]}
          </Link>
        </div>
        <p className="mt-5 text-[13px] font-medium text-white/60">{COPY.note[lang]}</p>
      </div>
    </section>
  );
}
