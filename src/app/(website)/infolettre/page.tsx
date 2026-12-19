import type { Metadata } from "next";

import { NewsletterSignup } from "@/components/website/funnel/NewsletterSignup";
import { HomeThemeRoot } from "@/lib/website/home-theme";
import { PremiumPageHero } from "@/components/website/refonte/PremiumSections";

export const metadata: Metadata = {
  title: "Infolettre TAKATAK",
  description:
    "L'infolettre de Groupe TAKATAK : les vraies offres en premier, les leçons de la TAKATAK Academy et nos nouveaux services. Désabonnement en un clic.",
  alternates: { canonical: "/infolettre" },
};

// Shareable sign-up page (links from social posts, videos and email signatures).
export default function NewsletterPage() {
  return (
    <div className="tk-page">
      <PremiumPageHero
        level="h2"
        eyebrow={{ fr: "Infolettre TAKATAK", en: "TAKATAK newsletter" }}
        title={{ fr: "Les vraies offres, en premier.", en: "The real offers, first." }}
        sub={{ fr: "Les offres TAKATAK qui existent vraiment, les leçons de la TAKATAK Academy et nos nouveaux services. Désabonnement en un clic.", en: "The TAKATAK offers that really exist, TAKATAK Academy lessons and our new services. Unsubscribe in one click." }}
        photo="/photos/hero-cafe.webp"
        alt={{ fr: "Une femme sourit à son téléphone dans un café", en: "A woman smiling at her phone in a café" }}
        videoKey="domains" focus="55% 40%"
        proof={[{ fr: "Désabonnement en un clic", en: "Unsubscribe in one click" }, { fr: "Aucun pourriel", en: "No spam" }]}
      />
      <HomeThemeRoot>
        <NewsletterSignup sourcePage="/infolettre" titleAs="h1" />
      </HomeThemeRoot>
    </div>
  );
}
