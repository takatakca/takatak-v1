"use client";

// Marketplace unique 2026-12-16 (ordre Matt 08:43–08:44) : tous les
// services regroupés ici, en cartes côte à côte à balayer, parcours
// client A-B-C, réservation directe, bloc Visual Online Ad Display
// CPM/DSP. Fini les sections empilées et les pages services en double
// dans la navigation. Prix = catalogue réel, intacts.

import { ArrowRight } from "lucide-react";

import type { MarketplaceCard } from "@/lib/website/marketplace-cards";
import { Link } from "@/lib/website/nav";
import { useLanguage } from "@/lib/website/use-language";
import { AdDisplaySection } from "./AdDisplaySection";
import { FeaturedServicesStrip } from "./FeaturedServicesStrip";
import { MarketplaceCategoryGrid } from "./MarketplaceCategoryGrid";
import { MarketplaceHero } from "./MarketplaceHero";
import { PopularServicesGrid } from "./PopularServicesGrid";
import { PremiumVideoShowcase } from "./PremiumVideoShowcase";
import { PremiumProofCta } from "@/components/website/refonte/PremiumSections";

const COPY = {
  popular: { fr: "Réservez un service", en: "Reserve a service" },
  popularLead: {
    fr: "Tous les services TAKATAK au même endroit, avec leur vrai prix de départ. Balayez les cartes, touchez Réserver.",
    en: "Every TAKATAK service in one place, with its real starting price. Swipe the cards, tap Reserve.",
  },
  custom: { fr: "Publier un projet sur mesure", en: "Post a custom project" },
  explore: { fr: "Explorer par catégorie", en: "Explore by category" },
  steps: [
    {
      letter: "A",
      title: { fr: "Choisissez", en: "Choose" },
      body: {
        fr: "Balayez les cartes côte à côte : service, délai et prix affichés avant de commencer.",
        en: "Swipe the cards side by side: service, delivery time and price shown before you start.",
      },
    },
    {
      letter: "B",
      title: { fr: "Réservez", en: "Reserve" },
      body: {
        fr: "Touchez Réserver, décrivez votre besoin en quelques mots, on confirme le plan et le prix.",
        en: "Tap Reserve, describe what you need in a few words, we confirm the plan and the price.",
      },
    },
    {
      letter: "C",
      title: { fr: "On livre", en: "We deliver" },
      body: {
        fr: "TAKATAK produit, vous approuvez, on publie. Suivi et révisions dans votre tableau de bord.",
        en: "TAKATAK produces, you approve, we publish. Tracking and revisions in your dashboard.",
      },
    },
  ],
} as const;

/** /marketplace: the single marketplace for every TAKATAK service. `cards` is the real catalog with database prices. */
export function MarketplaceLanding({ cards }: { cards: MarketplaceCard[] }) {
  const { lang } = useLanguage();
  return (
    <>
      <MarketplaceHero cards={cards} />
      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 md:py-16">
        <section id="comment-ca-fonctionne" className="scroll-mt-24" aria-label={lang === "fr" ? "Comment ça fonctionne" : "How it works"}>
          <ol className="grid gap-4 sm:grid-cols-3">
            {COPY.steps.map((step) => (
              <li key={step.letter} className="flex gap-4 rounded-2xl border border-border bg-card p-5">
                <span
                  aria-hidden
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-lg font-extrabold text-white"
                  style={{ background: "linear-gradient(135deg,#1F8BFF,#29C3FF)" }}
                >
                  {step.letter}
                </span>
                <span>
                  <span className="block text-[16px] font-bold text-foreground">{step.title[lang]}</span>
                  <span className="mt-1 block text-[13.5px] leading-6 text-muted-foreground">{step.body[lang]}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-foreground md:text-3xl">{COPY.popular[lang]}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{COPY.popularLead[lang]}</p>
            </div>
            <Link to="/marketplace/post-project" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {COPY.custom[lang]} <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
          <PopularServicesGrid cards={cards} />
        </section>

        <AdDisplaySection />

        <PremiumVideoShowcase />

        <FeaturedServicesStrip cards={cards} />

        <section>
          <h2 className="mb-6 text-2xl font-bold text-foreground md:text-3xl">{COPY.explore[lang]}</h2>
          <MarketplaceCategoryGrid />
        </section>
      </div>
      <PremiumProofCta
        eyebrow={{ fr: "Place de marché TAKATAK", en: "TAKATAK marketplace" }}
        title={{ fr: "Un projet sur mesure? Décrivez-le, on s’en occupe.", en: "A custom project? Describe it, we handle it." }}
        sub={{ fr: "Sites web, contenu, publicité et automatisation livrés par TAKATAK, avec les prix affichés avant de commencer.", en: "Websites, content, advertising and automation delivered by TAKATAK, with prices shown before you start." }}
        photo="/photos/studio-design.webp"
        alt={{ fr: "Une designer au téléphone dans son atelier", en: "A designer on the phone in her studio" }}
        videoKey="marketing"
        focus="55% 40%"
        primary={{ to: "/marketplace/post-project", label: { fr: "Publier un projet", en: "Post a project" } }}
        secondary={{ to: "/freelancers", label: { fr: "Devenir pigiste", en: "Become a freelancer" } }}
        proof={[
          { fr: "Prix affichés en dollars canadiens", en: "Prices shown in Canadian dollars" },
          { fr: "Livraison et révisions incluses", en: "Delivery and revisions included" },
        ]}
      />
    </>
  );
}
