"use client";

import { ArrowRight } from "lucide-react";

import type { MarketplaceCard } from "@/lib/website/marketplace-cards";
import { Link } from "@/lib/website/nav";
import { useLanguage } from "@/lib/website/use-language";
import { FeaturedServicesStrip } from "./FeaturedServicesStrip";
import { HowItWorks } from "./HowItWorks";
import { MarketplaceCategoryGrid } from "./MarketplaceCategoryGrid";
import { MarketplaceHero } from "./MarketplaceHero";
import { PopularServicesGrid } from "./PopularServicesGrid";
import { TrustBlock } from "./TrustBlock";
import { WorkflowsBlock } from "./WorkflowsBlock";
import { PremiumProofCta } from "@/components/website/refonte/PremiumSections";

const COPY = {
  popular: { fr: "Services populaires", en: "Popular services" },
  popularLead: { fr: "Une sélection de forfaits TAKATAK, avec leur vrai prix de départ.", en: "A selection of TAKATAK packages, with their real starting price." },
  custom: { fr: "Publier un projet sur mesure", en: "Post a custom project" },
  explore: { fr: "Explorer par catégorie", en: "Explore by category" },
} as const;

/** /marketplace landing, in the visitor's language. `cards` is the real catalog with database prices. */
export function MarketplaceLanding({ cards }: { cards: MarketplaceCard[] }) {
  const { lang } = useLanguage();
  return (
    <>
      <MarketplaceHero cards={cards} />
      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 md:py-16">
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

        <FeaturedServicesStrip cards={cards} />
        <div id="comment-ca-fonctionne" className="scroll-mt-24">
          <HowItWorks />
        </div>

        <section>
          <h2 className="mb-6 text-2xl font-bold text-foreground md:text-3xl">{COPY.explore[lang]}</h2>
          <MarketplaceCategoryGrid />
        </section>

        <WorkflowsBlock />
        <TrustBlock />
      </div>
      <PremiumProofCta
        eyebrow={{ fr: "Place de marché TAKATAK", en: "TAKATAK marketplace" }}
        title={{ fr: "Un projet sur mesure? Décrivez-le, on s’en occupe.", en: "A custom project? Describe it, we handle it." }}
        sub={{ fr: "Logos, sites web, contenu et automatisation livrés par TAKATAK, avec les prix affichés avant de commencer.", en: "Logos, websites, content and automation delivered by TAKATAK, with prices shown before you start." }}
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
