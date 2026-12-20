import type { Metadata } from "next";
import { headers } from "next/headers";

import { FinalChapter } from "@/components/website/funnel/FinalChapter";
import { HomeFaq } from "@/components/website/funnel/HomeFaq";
import { HomeSectionNav } from "@/components/website/funnel/HomeSectionNav";
import { AiTeam } from "@/components/website/funnel/AiTeam";
import { DeviceShowcase } from "@/components/website/funnel/DeviceShowcase";
import { KineticMarquee } from "@/components/website/funnel/KineticMarquee";
import { LiveBand } from "@/components/website/funnel/LiveBand";
import { PhoneChapter } from "@/components/website/funnel/PhoneChapter";
import { OrderSheet } from "@/components/website/funnel/OrderSheet";
import { PricingTabs } from "@/components/website/funnel/PricingTabs";
import { PhotoStories } from "@/components/website/funnel/Stories";
import { TakbotSection } from "@/components/website/funnel/TakbotSection";
import { UpsellToast } from "@/components/website/funnel/UpsellToast";
import { PremiumHero } from "@/components/website/premium/PremiumHero";
import { CorporateTrustBand } from "@/components/website/premium/CorporateTrustBand";
import { SpanishHomePage } from "@/components/website/SpanishHomePage";
import { GlowPointer } from "@/components/website/funnel/primitives";
import { HOME_LANGUAGE_HEADER, homeMetadata, homeSeoLanguage } from "@/lib/website/home-seo";
import { getApplicationOrigin } from "@/lib/config/app-origin";
import { HomePlanProvider } from "@/lib/website/home-plan";
import { HomeThemeRoot } from "@/lib/website/home-theme";
import { websiteStructuredData } from "@/lib/website/structured-data";

type HomeProps = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

async function pageLanguage({ searchParams }: HomeProps) {
  const [params, requestHeaders] = await Promise.all([searchParams, headers()]);
  return homeSeoLanguage(params.lang, requestHeaders.get(HOME_LANGUAGE_HEADER));
}

export async function generateMetadata(props: HomeProps): Promise<Metadata> {
  return homeMetadata(await pageLanguage(props), getApplicationOrigin());
}

// Homepage. Hero (owner, Nov 3 2026): plain words on the left, TAKATAK on the
// right (one bar with voice, suggestions and the guided assistant, six starting
// points). Below it (Oct 31 2026), light by default with a dark mode toggle: photo stories, TAKATAK, pricing, FAQ,
//. Owner order (Nov 30 2026): the services gallery, the product suite and the
// newsletter block no longer render on the front page; their components, data and back-end logic stay in the repo (display only).
export default async function HomePage(props: HomeProps) {
  const lang = await pageLanguage(props);
  if (lang === "es") {
    return (
      <div className="tk-page tk-premium brand-dark" data-page-language="es">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: websiteStructuredData(getApplicationOrigin(), lang),
          }}
        />
        <SpanishHomePage />
      </div>
    );
  }
  return (
    <div className="tk-page tk-premium brand-dark">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: websiteStructuredData(getApplicationOrigin(), lang),
        }}
      />
      <HomePlanProvider>
        <PremiumHero />
        <HomeThemeRoot>
          <div id="core" className="relative" style={{ scrollMarginTop: "var(--tk-header-h, 64px)" }}>
            <HomeSectionNav />
            <LiveBand />
            <CorporateTrustBand />
            <section id="home-services" aria-labelledby="home-services-title" style={{ scrollMarginTop: "calc(var(--tk-header-h, 64px) + 56px)" }}>
              <PhotoStories />
            </section>
            <KineticMarquee />
            <TakbotSection />
            <AiTeam />
            <DeviceShowcase />
            <PhoneChapter />
            <PricingTabs />
            <HomeFaq />
          </div>
          <FinalChapter />
          <OrderSheet />
          <UpsellToast />
          <GlowPointer />
        </HomeThemeRoot>
      </HomePlanProvider>
    </div>
  );
}
