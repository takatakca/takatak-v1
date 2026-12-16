"use client";

import { useCallback, useState, type ReactNode } from "react";
import Image from "next/image";
import { ArrowUpRight, Check, ChevronDown, Clock3 } from "lucide-react";

import { Reveal } from "@/components/website/home/Reveal";
import {
  CORE_CATEGORIES,
  SOCIAL_ANNUAL_SAVINGS_PERCENT,
  SOCIAL_X_ADDON_MONTHLY,
  getCoreCategory,
  type CategoryKey,
  type CoreCategory,
} from "@/lib/website/core-categories";
import { Link } from "@/lib/website/nav";
import { SERVICE_MEDIA } from "@/lib/website/home-media";
import { PremiumMediaBand, PremiumProofCta } from "@/components/website/refonte/PremiumSections";
import { pricing } from "@/lib/website/pricing";
import { useHeaderHeight } from "./CategoryNavigator";
import { CategoryVisual } from "./CategoryVisual";
import { DomainSearchDialog } from "./DomainSearchDialog";
import { FloatCard } from "./mockups";
import { ScaledMock } from "./ScaledMock";
import { ServiceLiveDemo } from "./ServiceLiveDemo";
import { CategoryPricing } from "./CategoryPricing";
import { MimtPremiumHero } from "./MimtPremiumHero";
import {
  AvailabilityBadge,
  CategoryIcon,
  CtaButton,
  FromLine,
  IllustrationTag,
  Kicker,
  NavyBackdrop,
  SoonTag,
  accentStyle,
  money,
  useCopy,
} from "./ui";

const SECTIONS = ["live", "included", "how", "see", "pricing", "faq"] as const;

/** Values inserted into FAQ answers, all from the code catalogs. */
function faqVars(key: CategoryKey, lang: "en" | "fr"): Record<string, string | number> {
  if (key === "social") {
    return {
      price: money(lang, SOCIAL_X_ADDON_MONTHLY),
      managed: money(lang, pricing.social[0].amount),
      pct: SOCIAL_ANNUAL_SAVINGS_PERCENT,
    };
  }
  if (key === "ai") {
    return { p1: money(lang, pricing.ai[0].amount), p2: money(lang, pricing.ai[1].amount) };
  }
  return {};
}

/**
 * Sales page for one core category: promise, what's included, how it works,
 * visuals, pricing, FAQ and a call to action to start.
 */
export function CategorySalesPage({ categoryKey }: { categoryKey: CategoryKey }) {
  const category = getCoreCategory(categoryKey);
  const { tk, lang } = useCopy();
  const [domainOpen, setDomainOpen] = useState(false);
  const openDomain = useCallback(() => setDomainOpen(true), []);
  const closeDomain = useCallback(() => setDomainOpen(false), []);
  const k = category.key;
  const name = tk(`cat.${k}.name`);
  const vars = faqVars(k, lang);
  const ctaProps = { onDomainSearch: openDomain, page: category.route };
  const media = SERVICE_MEDIA[k];
  useHeaderHeight();

  return (
    <div className="tk-page tk-premium brand-dark" style={accentStyle(category)}>
      {/* 1. Promise */}
      <section aria-labelledby="cat-title" className="relative overflow-hidden">
        <NavyBackdrop grid />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full opacity-50 blur-3xl"
          style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--tk-accent) 45%, transparent), transparent)" }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 sm:pt-14 lg:grid-cols-12 lg:gap-12 lg:pb-24 lg:pt-20">
          <div className="lg:col-span-5">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
              <Link to="/" className="hover:text-white">{tk("cat.common.core")}</Link>
              <span aria-hidden>/</span>
              <span className="tk-accent-text">
                {category.index !== null ? tk("cat.common.number", { n: category.index }) : tk("cat.common.start")}
              </span>
            </nav>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <CategoryIcon category={category} size={52} />
              <div>
                <p className="text-xl font-bold text-white">{name}</p>
                <p className="text-[13px] text-white/55">{tk(`cat.${k}.eyebrow`)}</p>
              </div>
            </div>
            <h1 id="cat-title" className="mt-7 text-balance text-[36px] font-extrabold leading-[1.04] tracking-[-0.035em] text-white sm:text-5xl lg:text-[54px]">
              <span className="tk-gradient-text">{tk(`cat.${k}.headline`)}</span>
            </h1>
            <p className="mt-5 text-base leading-7 text-white/72 sm:text-[17px]">{tk(`cat.${k}.promise`)}</p>
            <ul className="mt-6 grid gap-2.5">
              {(["h1", "h2", "h3"] as const).map((h) => (
                <li key={h} className="flex items-start gap-3 text-[15px] text-white/88">
                  <span aria-hidden className="tk-accent-soft mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full">
                    {category.availability === "planned" ? (
                      <Clock3 size={12} className="tk-accent-text" />
                    ) : (
                      <Check size={12} strokeWidth={3} className="tk-accent-text" />
                    )}
                  </span>
                  {tk(`cat.${k}.${h}`)}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <AvailabilityBadge availability={category.availability} />
              <FromLine category={category} className="text-sm" />
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <CtaButton cta={category.primary} {...ctaProps} />
              <CtaButton cta={category.secondary} variant="ghost" {...ctaProps} />
            </div>
          </div>
          <div className="lg:col-span-7">
            {k === "voip" ? (
              <MimtPremiumHero lang={lang} />
            ) : (
            <CategoryVisual
              category={category}
              idBase={`cat-${k}`}
              preload
              sizes="(min-width: 1280px) 720px, (min-width: 1024px) 56vw, 100vw"
              overlay={
                <div className="tk-drift absolute -bottom-6 left-4 hidden w-[240px] sm:block lg:-left-6">
                  <FloatCard
                    icon={<category.icon size={15} />}
                    title={name}
                    subtitle={tk(`cat.avail.${category.availability}`)}
                    tone={category.availability === "live" ? "ok" : "accent"}
                  />
                </div>
              }
            />
            )}
          </div>
        </div>
      </section>

      {/* In-page navigation */}
      <nav
        aria-label={tk("cat.page.nav")}
        className="sticky z-30 border-y border-white/[0.08] bg-[#060D1F]/95 backdrop-blur-xl"
        style={{ top: "var(--tk-header-h, 64px)" }}
      >
        <ul className="tk-no-scrollbar mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 py-2.5">
          {SECTIONS.map((s) => (
            <li key={s} className="shrink-0">
              <a
                href={`#${s}`}
                className="inline-flex rounded-full border border-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-white/65 transition-colors hover:border-[color-mix(in_oklab,var(--tk-accent)_55%,transparent)] hover:text-white"
              >
                {tk(`cat.page.nav.${s}`)}
              </a>
            </li>
          ))}
          <li className="ml-auto hidden shrink-0 sm:block">
            <CtaButton cta={category.primary} {...ctaProps} className="!px-4 !py-1.5 text-[13px]" />
          </li>
        </ul>
      </nav>

      {/* Refonte 2026-12-15 : photo/vidéo existante pleine largeur, chip produit. */}
      <div className="pb-4 pt-10 sm:pt-14">
        <PremiumMediaBand photo={media.photo} alt={media.alt[lang]} videoKey={media.video} focus={media.focus} zoom={media.zoom} chip={media.chip[lang]} />
      </div>

      {/* 2. See it live: the service plays in a laptop, step by step */}
      <Section id="live" title={tk("cat.page.live")} subtitle={tk("cat.page.liveSub")}>
        <ServiceLiveDemo categoryKey={k} />
      </Section>

      {/* 3. What's included */}
      <Section id="included" title={tk("cat.page.included")} subtitle={tk("cat.page.includedSub")}>
        <p className="tk-swipe-hint" aria-hidden>{lang === "fr" ? "Glissez" : "Swipe"}</p>
        <ul className="tk-swipe-rail" aria-label={tk("cat.page.included")}>
          {category.included.map((item, i) => {
            const Icon = item.icon;
            return (
              <Reveal as="li" key={i} delay={(i % 3) * 80}>
                <article className="tk-glass tk-lift tk-ad-card relative h-full rounded-[22px]">
                  <div className="tk-ad-media">
                    <Image src={media.photo} alt="" fill sizes="(min-width:1024px) 400px, 82vw" className="object-cover" style={{ objectPosition: `${20 + (i % 4) * 20}% ${30 + (i % 3) * 20}%` }} />
                    <span aria-hidden className="tk-accent-soft tk-accent-text absolute left-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-xl backdrop-blur">
                      <Icon size={20} />
                    </span>
                    {item.soon && <span className="absolute right-4 top-4 z-10"><SoonTag /></span>}
                  </div>
                  <div className="tk-ad-body">
                    <h3 className="text-xl font-extrabold tracking-[-0.02em] text-white">{tk(`cat.${k}.inc${i + 1}.t`)}</h3>
                    <p className="mt-2 text-[15px] leading-6 text-white/68">{tk(`cat.${k}.inc${i + 1}.d`)}</p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </ul>
      </Section>

      {/* 4. How it works */}
      <Section id="how" title={tk("cat.page.how")} subtitle={tk("cat.page.howSub")} tinted>
        <p className="tk-swipe-hint" aria-hidden>{lang === "fr" ? "Glissez" : "Swipe"}</p>
        <ol className="tk-swipe-rail relative">
          {Array.from({ length: category.steps }, (_, i) => (
            <Reveal as="li" key={i} delay={i * 90} className="tk-glass relative rounded-[22px] p-6">
              <span className="tk-accent-bg relative z-10 grid h-14 w-14 place-items-center rounded-2xl text-lg font-extrabold text-white shadow-[0_14px_30px_-12px_var(--tk-accent)]">
                {i + 1}
              </span>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">{tk("cat.page.step", { n: i + 1 })}</p>
              <h3 className="mt-1 text-lg font-bold text-white">{tk(`cat.${k}.step${i + 1}.t`)}</h3>
              <p className="mt-2 text-[15px] leading-6 text-white/65">{tk(`cat.${k}.step${i + 1}.d`)}</p>
            </Reveal>
          ))}
        </ol>
      </Section>

      {/* 5. Visuals */}
      <Section id="see" title={tk("cat.page.see")} subtitle={tk("cat.page.seeSub")}>
        <p className="tk-swipe-hint" aria-hidden>{lang === "fr" ? "Glissez" : "Swipe"}</p>
        <div className="tk-swipe-rail">
          {category.views.map((view, i) => (
            <Reveal key={view.id} delay={i * 100}>
              <figure className="group tk-glass tk-lift rounded-[22px] p-2">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] bg-[#081430]">
                  {view.image ? (
                    <div className="tk-zoom absolute inset-0">
                      <Image
                        src={view.image.src}
                        alt={tk(`cat.${k}.alt.${view.id}`)}
                        fill
                        sizes="(min-width: 1024px) 600px, 100vw"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <>
                      {view.mock && <ScaledMock kind={view.mock} />}
                      {view.mock !== "hostingPlan" && <IllustrationTag className="absolute bottom-3 right-3" />}
                    </>
                  )}
                </div>
                <figcaption className="flex items-baseline justify-between gap-3 px-3 pb-2 pt-3.5">
                  <span className="shrink-0 text-sm font-semibold text-white">{tk(`cat.${k}.view.${view.id}`)}</span>
                  <span className="text-right text-[13px] text-white/55">{tk(`cat.${k}.cap.${view.id}`)}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Refonte 2026-12-15 : preuve honnête + CTA avant les prix (prix intacts). */}
      <PremiumProofCta
        eyebrow={{ fr: "Pourquoi TAKATAK", en: "Why TAKATAK" }}
        title={{ fr: "Une équipe d’ici, un seul compte, des prix affichés.", en: "A local team, one account, prices up front." }}
        sub={{ fr: "Configuration gérée par TAKATAK, soutien en français et en anglais, et le prix que vous voyez ici est celui du catalogue — aucun prix inventé pour la page.", en: "Setup managed by TAKATAK, support in French and English, and the price you see here is the catalog price — nothing invented for the page." }}
        photo={media.photo}
        alt={media.alt}
        videoKey={media.video}
        focus={media.focus}
        primary={{ to: "/contact", label: { fr: "Parler à l’équipe", en: "Talk to the team" } }}
        secondary={{ to: "/pricing", label: { fr: "Voir tous les tarifs", en: "See all pricing" } }}
        proof={[
          { fr: "Prix en dollars canadiens", en: "Prices in Canadian dollars" },
          { fr: "Soutien en français et en anglais", en: "Support in French and English" },
          { fr: "Un seul compte TAKATAK", en: "One TAKATAK account" },
        ]}
      />

      {/* 6. Pricing */}
      <Section id="pricing" title={tk("cat.page.pricing")} subtitle={tk("cat.page.pricingSub")} tinted>
        <CategoryPricing category={category} {...ctaProps} />
      </Section>

      {/* 7. FAQ */}
      <Section id="faq" title={tk("cat.page.faq")}>
        <div className="grid max-w-3xl gap-3">
          {Array.from({ length: category.faqs }, (_, i) => (
            <details key={i} className="tk-faq tk-glass group rounded-2xl px-5 py-4 open:bg-white/[0.06]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[15px] font-semibold text-white">
                {tk(`cat.${k}.faq${i + 1}.q`)}
                <ChevronDown size={18} className="tk-faq-chevron shrink-0 text-white/50" aria-hidden />
              </summary>
              <p className="mt-3 text-[15px] leading-7 text-white/68">{tk(`cat.${k}.faq${i + 1}.a`, vars)}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* 8. Start */}
      <section aria-labelledby="cat-cta-title" className="px-4 pb-6 pt-4">
        <Reveal className="relative mx-auto max-w-[1248px]">
          <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[linear-gradient(135deg,#0B1B3D,#08142E_60%)] px-6 py-14 sm:px-12 sm:py-16">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(560px 260px at 85% 0%, color-mix(in oklab, var(--tk-accent) 35%, transparent), transparent 65%), radial-gradient(520px 260px at 0% 110%, rgb(31 139 255 / 0.25), transparent 60%)",
              }}
            />
            <div className="relative flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <Kicker>{name}</Kicker>
                <h2 id="cat-cta-title" className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-[42px]">
                  {tk("cat.page.ctaTitle")}
                </h2>
                <p className="mt-3 text-base leading-7 text-white/68">
                  {tk(category.availability === "planned" ? "cat.price.plannedBody" : "cat.page.ctaBody")}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <CtaButton cta={category.primary} {...ctaProps} className="!px-6 !py-3.5 text-[15px]" />
                <CtaButton cta={category.secondary} variant="ghost" {...ctaProps} className="!py-3.5 text-[15px]" />
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <OtherCategories current={category} />
      <DomainSearchDialog open={domainOpen} onClose={closeDomain} />
    </div>
  );
}

function Section({
  id,
  title,
  subtitle,
  tinted = false,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  tinted?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`relative py-16 sm:py-24 ${tinted ? "bg-[linear-gradient(180deg,rgb(11_27_61/0.55),rgb(11_27_61/0.25))]" : ""}`}
      style={{ scrollMarginTop: "calc(var(--tk-header-h, 64px) + 56px)" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/[0.06]" />
      <div className="mx-auto max-w-7xl px-4">
        <Reveal className="mb-10 max-w-2xl sm:mb-12">
          <h2 id={`${id}-title`} className="text-3xl font-extrabold tracking-[-0.025em] text-white sm:text-[40px]">
            {title}
          </h2>
          {subtitle && <p className="mt-3 text-base leading-7 text-white/62">{subtitle}</p>}
        </Reveal>
        {children}
      </div>
    </section>
  );
}

function OtherCategories({ current }: { current: CoreCategory }) {
  const { tk } = useCopy();
  return (
    <section aria-labelledby="others-title" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4">
        <h2 id="others-title" className="text-2xl font-extrabold tracking-[-0.02em] text-white sm:text-3xl">
          {tk("cat.page.others")}
        </h2>
        <p className="mt-2 text-[15px] text-white/60">{tk("cat.page.othersSub")}</p>
        <ul className="tk-swipe-rail mt-8">
          {CORE_CATEGORIES.filter((c) => c.key !== current.key).map((c) => (
            <li key={c.key}>
              <Link
                to={c.route}
                style={accentStyle(c)}
                className="tk-glass tk-lift group flex h-full items-center gap-4 rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tk-cyan)]"
              >
                <CategoryIcon category={c} size={42} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-white">{tk(`cat.${c.key}.name`)}</span>
                  <FromLine category={c} className="block truncate text-[13px] text-white/65" />
                </span>
                <ArrowUpRight size={16} className="shrink-0 text-white/35 transition-colors group-hover:text-white" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
