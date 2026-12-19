"use client";

import Image from "next/image";

import { ArrowRight, ClipboardList, Cog, FileText, LayoutGrid, PenTool, Smartphone, Sparkles, Users, type LucideIcon } from "lucide-react";

import { Reveal } from "@/components/website/home/Reveal";
import { accentStyle, CategoryIcon, money, NavyBackdrop } from "@/components/website/premium/ui";
import { getCoreCategory, SERVICE_SLUG_TO_CATEGORY } from "@/lib/website/core-categories";
import type { TranslationKey } from "@/lib/website/i18n";
import { Link } from "@/lib/website/nav";
import { cadenceKeys } from "@/lib/website/pricing";
import { servicePages } from "@/lib/website/service-pages";
import { useLanguage } from "@/lib/website/use-language";
import { PremiumProofCta } from "@/components/website/refonte/PremiumSections";
import { SwipeRail } from "@/components/website/marketplace/SwipeRail";

/** Icons for the services that have no category of their own. */
const SERVICE_ICON: Record<string, LucideIcon> = {
  "logo-branding": PenTool,
  "mobile-apps": Smartphone,
  "lead-generation": Users,
  automation: Cog,
  "ai-business-tools": Sparkles,
  "data-admin": ClipboardList,
  "menu-flyer-design": FileText,
  marketplace: LayoutGrid,
};

function ServiceIcon({ slug }: { slug: string }) {
  const key = SERVICE_SLUG_TO_CATEGORY[slug];
  if (key) {
    const category = getCoreCategory(key);
    return (
      <span className="shrink-0" style={accentStyle(category)}>
        <CategoryIcon category={category} size={42} />
      </span>
    );
  }
  const Icon = SERVICE_ICON[slug] ?? LayoutGrid;
  return (
    <span aria-hidden className="relative grid h-[42px] w-[42px] shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#1F8BFF,#29C3FF)] text-white shadow-[0_12px_30px_-12px_rgb(31_139_255/0.8)]">
      <span className="absolute inset-0 rounded-2xl bg-[linear-gradient(180deg,rgb(255_255_255/0.28),transparent_55%)]" />
      <Icon size={19} className="relative" />
    </span>
  );
}

/** /services: every service TAKATAK delivers, by family, with its real starting price. */
export function ServicesIndexContent() {
  const { t, tx, lang } = useLanguage();
  const groups = Array.from(new Set(servicePages.map((page) => page.eyebrow.en)));

  return (
    <div className="tk-page tk-premium brand-dark bg-[#060D1F] text-white">
      <section aria-labelledby="services-title" className="relative overflow-hidden">
        <NavyBackdrop grid />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-10 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14 lg:pb-16 lg:pt-20">
          <div>
            <p className="text-sm font-semibold text-sky-300">
              {lang === "fr" ? "Services TAKATAK" : "TAKATAK services"}
            </p>
            <h1 id="services-title" className="tk-gradient-text mt-4 max-w-3xl text-[40px] font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-5xl lg:text-[56px]">
              {lang === "fr" ? "Tous les services, une seule place" : "Every service, one place"}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/80 sm:text-[17px]">
              {lang === "fr"
                ? "Explorez les services pour créer, gérer et faire grandir votre entreprise. Comparez les offres par famille, avec les prix en dollars canadiens, avant taxes."
                : "Explore the services to build, manage and grow your business. Compare offers by category, with prices in Canadian dollars, before taxes."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#services-catalogue" className="tk-btn-primary inline-flex min-h-12 items-center gap-2 rounded-xl px-5 py-3 text-[15px] font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">
                {lang === "fr" ? "Explorer les services" : "Explore services"} <ArrowRight size={15} aria-hidden />
              </a>
              <Link to="/pricing" className="tk-btn-ghost inline-flex min-h-12 items-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold">
                {t("common.viewPricing")} <ArrowRight size={15} aria-hidden />
              </Link>
            </div>
            <Link to="/marketplace" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sky-300 underline-offset-4 hover:underline">
              {lang === "fr" ? "Voir la place de marché" : "View the marketplace"} <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
          <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-white/5 shadow-2xl shadow-sky-950/50">
            <Image
              src="/photos/studio-design.webp"
              alt=""
              width={1600}
              height={900}
              sizes="(min-width: 1024px) 43vw, 100vw"
              className="aspect-[16/10] w-full object-cover object-center"
              priority
            />
          </div>
        </div>
      </section>

      <div id="services-catalogue" className="mx-auto max-w-7xl scroll-mt-28 px-4 pb-20 sm:px-6">
        <nav aria-label={lang === "fr" ? "Familles de services" : "Service categories"} className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5">
          <div className="flex flex-wrap gap-2">
            {groups.map((group) => {
              const first = servicePages.find((page) => page.eyebrow.en === group);
              if (!first) return null;
              return (
                <a
                  key={group}
                  href={`#services-${first.slug}`}
                  className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-3.5 py-2 text-sm font-semibold text-white/90 transition-colors hover:border-sky-300/60 hover:bg-sky-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                >
                  {tx(first.eyebrow)}
                </a>
              );
            })}
          </div>
        </nav>
        {groups.map((group) => {
          const items = servicePages.filter((page) => page.eyebrow.en === group);
          if (!items.length) return null;
          return (
            <section key={group} id={`services-${items[0]!.slug}`} aria-label={tx(items[0]!.eyebrow)} className="mt-12 scroll-mt-28">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">{tx(items[0]!.eyebrow)}</h2>
              <div className="mt-4">
                <SwipeRail dark label={{ fr: "Services, cartes côte à côte", en: "Services, cards side by side" }}>
                {items.map((service, i) => {
                  const amount = service.packages.reduce((min, pack) => (pack.amount < min ? pack.amount : min), service.packages[0]?.amount ?? 0);
                  const cadence = service.packages.find((pack) => pack.amount === amount)?.cadence;
                  return (
                    <Reveal key={service.slug} delay={i * 50} className="flex w-full">
                      <Link to={service.route} className="tk-glass tk-lift group flex w-full flex-col rounded-2xl p-5">
                        <div className="flex items-start gap-3.5">
                          <ServiceIcon slug={service.slug} />
                          <div className="min-w-0">
                            <h3 className="text-[16px] font-bold text-white">{tx(service.title)}</h3>
                            <p className="mt-1.5 text-[14px] leading-6 text-white/65">{tx(service.tagline)}</p>
                          </div>
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                          {amount > 0 ? (
                            <span className="text-[14px] text-white/65">
                              {t("service.startingAt")} <span className="font-bold text-white">{money(lang, amount)}</span>
                              {cadence && <span className="text-[12.5px] text-white/55">{t(cadenceKeys[cadence] as TranslationKey)}</span>}
                            </span>
                          ) : (
                            <span />
                          )}
                          <span className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-semibold text-sky-300">
                            {t("common.explore")} <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden />
                          </span>
                        </div>
                      </Link>
                    </Reveal>
                  );
                })}
                </SwipeRail>
              </div>
            </section>
          );
        })}
      </div>
      <PremiumProofCta
        eyebrow={{ fr: "Pas sûr par où commencer?", en: "Not sure where to start?" }}
        title={{ fr: "Décrivez votre projet, on vous répond avec un plan et un prix.", en: "Describe your project, we reply with a plan and a price." }}
        sub={{ fr: "Un seul compte pour vos services, des prix affichés en dollars canadiens et une équipe à Montréal.", en: "One account for your services, prices shown in Canadian dollars, and a team in Montréal." }}
        photo="/photos/artisan-atelier.webp"
        alt={{ fr: "Un artisan dans son atelier", en: "A craftsman in his workshop" }}
        videoKey="local"
        focus="40% 40%"
        primary={{ to: "/marketplace/post-project", label: { fr: "Démarrer un projet", en: "Start a project" } }}
        secondary={{ to: "/contact", label: { fr: "Nous joindre", en: "Contact us" } }}
        proof={[
          { fr: "Prix affichés avant de commencer", en: "Prices shown before you start" },
          { fr: "Soutien en français et en anglais", en: "Support in French and English" },
        ]}
      />
    </div>
  );
}
