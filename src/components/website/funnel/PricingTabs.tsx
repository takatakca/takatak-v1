"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";

import { cadenceSuffix, money, useCopy } from "@/components/website/premium/ui";
import { writeSelection } from "@/lib/website/domain-hosting-selection";
import { fill, homeCopy, homeV2 } from "@/lib/website/home-funnel";
import { pricing, type Cadence } from "@/lib/website/pricing";
import { TAKBOT_PACKS } from "@/lib/takbot/catalog";
import { Link } from "@/lib/website/nav";
import { UPMIND_WEBSITE_PRODUCTS, upmindProductOrderUrl } from "@/lib/website/upmind-config";
import { CampaignCountdown, useActiveCampaign } from "./Campaign";
import { sectionId } from "./HomeSectionNav";
import { Eyebrow, Rise, Section, TwoTone } from "./primitives";

type TabKey = "hosting" | "websites" | "marketing" | "credits";

interface Card {
  key: string;
  name: string;
  amount: number;
  cadence: Cadence;
  /** Shown instead of the amount (a plan priced on request). */
  priceLabel?: string;
  /** The same plan paid monthly ("or X/month"). */
  orMonthly?: number;
  suffix?: string;
  lines: readonly string[];
  featured?: boolean;
  /** A true label: our recommendation, the fullest tier, or a computed best price. */
  badge?: { en: string; fr: string };
  action: { kind: "checkout"; plan: string } | { kind: "link"; to: string };
  label: string;
}

/** Real catalog prices on a light page, each card one click from checkout or sign-up. */
export function PricingTabs() {
  const { tk, lang } = useCopy();
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("hosting");
  const t = homeCopy.pricing;
  const locale = lang === "fr" ? "fr-CA" : "en-CA";

  const bestPerCredit = [...TAKBOT_PACKS].sort((a, b) => a.priceCad / a.credits - b.priceCad / b.credits)[0]?.key;
  const campaign = useActiveCampaign();

  const cards: Card[] =
    tab === "hosting"
      ? pricing.hosting.map((h) => ({
          key: h.key,
          name: tk(`tier.hosting.${h.key}`),
          amount: h.amount,
          cadence: h.cadence,
          lines: [tk(`hosting.plan.${h.key}.desc`), ...h.features.map((_, f) => tk(`cat.hosting.tier.${h.key}.f${f + 1}`))],
          featured: h.key === "silver",
          badge: h.key === "silver" ? { en: "Recommended", fr: "Recommandé" } : h.key === "gold" ? { en: "Most complete", fr: "Le plus complet" } : undefined,
          action: { kind: "checkout", plan: h.key },
          label: fill(t.choose[lang], { name: tk(`tier.hosting.${h.key}`) }),
        }))
      : tab === "websites"
        ? pricing.websites.map((w) => ({
            key: w.key,
            name: tk(`tier.websites.${w.key}`),
            amount: w.amount,
            cadence: w.cadence,
            priceLabel: w.key === "custom" ? tk("cat.price.onRequest") : undefined,
            orMonthly: "monthly" in w ? w.monthly : undefined,
            lines: [tk(`cat.website.tier.${w.key}`)],
            featured: w.key === "services",
            badge: w.key === "services" ? { en: "Recommended", fr: "Recommandé" } : w.key === "ecommerce" ? { en: "To sell online", fr: "Pour vendre en ligne" } : undefined,
            // Each plan opens its product in the billing catalog; Custom is priced on request.
            action: { kind: "link", to: w.key === "custom" ? "/contact" : upmindProductOrderUrl(UPMIND_WEBSITE_PRODUCTS[w.key].id) },
            label: w.key === "custom" ? tk("cat.website.tier.custom.cta") : fill(t.start[lang], { name: tk(`tier.websites.${w.key}`) }),
          }))
        : tab === "marketing"
          ? pricing.marketing.map((m) => ({
              key: m.key,
              name: tk(`tier.marketing.${m.key}`),
              amount: m.amount,
              cadence: m.cadence,
              suffix: "suffix" in m ? m.suffix : undefined,
              lines: [],
              featured: m.key === "monthly",
              badge: m.key === "monthly" ? { en: "Recommended", fr: "Recommandé" } : undefined,
              action: { kind: "link", to: "/register?plan=marketing" },
              label: fill(t.start[lang], { name: tk(`tier.marketing.${m.key}`) }),
            }))
          : TAKBOT_PACKS.map((p) => ({
              key: p.key,
              name: p.label,
              amount: p.priceCad,
              cadence: "one-time" as Cadence,
              lines: [
                fill(t.credits[lang], { n: p.credits.toLocaleString(locale) }),
                fill(t.perCredit[lang], { price: money(lang, Math.round((p.priceCad / p.credits) * 1000) / 1000) }),
              ],
              featured: p.key === "growth",
              badge: p.key === "growth" ? { en: "Recommended", fr: "Recommandé" } : p.key === bestPerCredit ? { en: "Best price per credit", fr: "Meilleur prix par crédit" } : undefined,
              action: { kind: "link", to: "/takbot#credits" },
              label: fill(t.start[lang], { name: p.label }),
            }));

  const choose = (card: Card) => {
    if (card.action.kind !== "checkout") return;
    writeSelection({ hostingPlan: card.action.plan });
    router.push("/checkout#checkout-hosting");
  };

  const tabs = Object.keys(t.tabs) as TabKey[];

  return (
    <Section id={sectionId("pricing")} labelledBy="home-pricing-title" className="hp-alt py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Rise className="max-w-2xl">
            <Eyebrow>{homeV2.pricing.eyebrow[lang]}</Eyebrow>
            <TwoTone id="home-pricing-title" lead={homeV2.pricing.lead[lang]} rest={homeV2.pricing.rest[lang]} />
            {campaign && <CampaignCountdown campaign={campaign} lang={lang} className="mt-6" />}
          </Rise>
          <div role="tablist" aria-label={homeV2.pricing.eyebrow[lang]} className="inline-flex w-fit rounded-full bg-[var(--hp-line)] p-1">
            {tabs.map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                id={`home-pricing-tab-${k}`}
                aria-selected={tab === k}
                aria-controls="home-pricing-panel"
                onClick={() => setTab(k)}
                className={`rounded-full px-4 py-2 text-[13.5px] font-semibold transition-all ${
                  tab === k ? "hp-raised hp-ink" : "hp-ink-2 hover:text-[var(--hp-ink)]"
                }`}
              >
                {t.tabs[k][lang]}
              </button>
            ))}
          </div>
        </div>

        <div id="home-pricing-panel" role="tabpanel" aria-labelledby={`home-pricing-tab-${tab}`} key={tab}>
        <ul className={`-mx-4 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:overflow-visible sm:px-0 sm:pb-0 sm:grid-cols-2 ${cards.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          {cards.map((card, i) => {
            const dark = card.featured;
            const btn = `inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-[14px] font-semibold transition-all ${
              dark ? "hp-cta hp-halo" : "hp-btn"
            }`;
            return (
              <Rise as="li" key={card.key} delay={i * 90} className={`hp-build w-[82%] shrink-0 snap-center sm:w-auto ${card.featured ? "scale-[1.03] sm:scale-100" : "scale-[0.97] sm:scale-100"}`}>
                <div
                  className={`hp-glow relative flex h-full flex-col rounded-[26px] p-7 transition-all duration-500 hover:-translate-y-1 ${
                    dark
                      ? "bg-[linear-gradient(160deg,#0B1B3F,#060D1F_65%)] text-white shadow-[0_50px_100px_-40px_rgb(30_107_255/0.95)] ring-1 ring-[#29C3FF]/45 lg:-mt-3 lg:mb-3"
                      : "hp-raised hp-ink"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[15px] font-semibold">{card.name}</p>
                    {card.badge && (
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${dark ? "bg-[var(--hp-cta)] text-white" : "hp-btn"}`}>{card.badge[lang]}</span>
                    )}
                  </div>
                  {card.priceLabel ? (
                    <p className="hp-display mt-6 text-[32px] leading-none">{card.priceLabel}</p>
                  ) : (
                    <p className="mt-6 flex items-baseline gap-1">
                      <span className="hp-display text-[44px] leading-none">{money(lang, card.amount)}</span>
                      <span className={`text-[14px] ${dark ? "text-white/60" : "hp-ink-2"}`}>{cadenceSuffix(tk, card.cadence)}</span>
                    </p>
                  )}
                  {card.orMonthly ? (
                    <p className={`mt-1.5 text-[14px] font-semibold ${dark ? "text-white/75" : "hp-ink-2"}`}>{tk("cat.price.orMonthly", { price: money(lang, card.orMonthly) })}</p>
                  ) : null}
                  {card.suffix && <p className={`mt-1 text-[13px] ${dark ? "text-white/50" : "hp-ink-3"}`}>{card.suffix}</p>}
                  <ul className={`mt-6 grid gap-2.5 border-t pt-6 text-[14px] ${dark ? "border-white/10 text-white/80" : "hp-line hp-ink-2"}`}>
                    {card.lines.map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <Check size={15} className={`mt-0.5 shrink-0 ${dark ? "text-[#29C3FF]" : "hp-accent"}`} strokeWidth={2.5} aria-hidden /> {line}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-8">
                    {card.action.kind === "checkout" ? (
                      <button type="button" onClick={() => choose(card)} className={btn}>
                        {card.label} <ArrowRight size={15} aria-hidden />
                      </button>
                    ) : (
                      <Link to={card.action.to} className={btn}>
                        {card.label} <ArrowRight size={15} aria-hidden />
                      </Link>
                    )}
                  </div>
                </div>
              </Rise>
            );
          })}
        </ul>
        </div>
        <div className="hp-line mt-10 flex flex-col items-center justify-between gap-3 border-t pt-6 text-center sm:flex-row sm:text-left">
          <p className="hp-ink-3 text-[13px]">{tab === "credits" ? t.draftCredits[lang] : tk("cat.price.note")}</p>
          <Link to="/pricing" className="hp-accent inline-flex items-center gap-1.5 text-[14px] font-semibold hover:underline">
            {t.all[lang]} <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      </div>
    </Section>
  );
}
