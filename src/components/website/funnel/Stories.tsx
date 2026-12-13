"use client";

import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Plus } from "lucide-react";

import { DomainSearchDialog } from "@/components/website/premium/DomainSearchDialog";
import { money } from "@/components/website/premium/ui";
import type { CategoryKey } from "@/lib/website/core-categories";
import { homeV3 } from "@/lib/website/home-funnel";
import { useHomePlan } from "@/lib/website/home-plan";
import { Link } from "@/lib/website/nav";
import { pricing } from "@/lib/website/pricing";
import { useLanguage } from "@/lib/website/use-language";
import { ClipModal, MediaLoop, PlayBadge } from "./MediaLoop";
import { type Origin, originOf, RevealMedia, Rise, useTilt } from "./primitives";
import { MediaChip } from "./ServiceGallery";
import { LISTING_DIRECTORIES, ListingDemo } from "./ListingDemo";

/** A slim intent bar: pick what you want, one button takes you there. No icons, no boxes. */
export function QuickActions() {
  const { lang } = useLanguage();
  const [pick, setPick] = useState<string>(homeV3.quick.items[0].key);
  const [domainOpen, setDomainOpen] = useState(false);
  const item = homeV3.quick.items.find((i) => i.key === pick) ?? homeV3.quick.items[0];
  const start = lang === "fr" ? "Commencer" : "Start";
  return (
    <section aria-labelledby="home-quick-title" className="hp-bg pb-6 pt-14 sm:pt-20">
      <div className="mx-auto max-w-7xl px-4">
        <Rise>
          <h2 id="home-quick-title" className="hp-display hp-ink text-[26px] sm:text-[32px]">
            {homeV3.quick.title[lang]}
          </h2>
          <div className="hp-raised mt-6 flex flex-col gap-2 rounded-[28px] p-2 ring-1 ring-[var(--hp-line)] sm:flex-row sm:items-center sm:rounded-full">
            <div role="radiogroup" aria-label={homeV3.quick.title[lang]} className="tk-no-scrollbar flex flex-1 gap-1 overflow-x-auto">
              {homeV3.quick.items.map((i) => {
                const on = i.key === pick;
                return (
                  <button
                    key={i.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPick(i.key)}
                    className={`hp-focus shrink-0 whitespace-nowrap rounded-full px-4 py-3 text-[14.5px] font-medium transition-colors ${
                      on ? "hp-btn" : "hp-ink-2 hover:bg-[var(--hp-alt)] hover:text-[var(--hp-ink)]"
                    }`}
                  >
                    {i.label[lang]}
                  </button>
                );
              })}
            </div>
            {item.to === "domain" ? (
              <button type="button" onClick={() => setDomainOpen(true)} className="hp-cta hp-halo hp-focus inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold">
                {start} <ArrowRight size={16} aria-hidden />
              </button>
            ) : (
              <Link to={item.to} className="hp-cta hp-halo hp-focus inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold">
                {start} <ArrowRight size={16} aria-hidden />
              </Link>
            )}
          </div>
        </Rise>
      </div>
      <DomainSearchDialog open={domainOpen} onClose={() => setDomainOpen(false)} />
    </section>
  );
}

/** The one line of product UI floating over each story photo. */
function StoryCard({ story }: { story: (typeof homeV3.stories)[number]["key"] }) {
  const { lang } = useLanguage();
  const text =
    story === "online"
      ? `votrecommerce.ca · ${lang === "fr" ? "Disponible" : "Available"} · ${money(lang, pricing.domain.register.amount)}${lang === "fr" ? "/an" : "/yr"}`
      : story === "found"
        ? lang === "fr"
          ? "Nouvel avis Google · ★★★★★"
          : "New Google review · ★★★★★"
        : lang === "fr"
          ? "Campagne Meta · En cours"
          : "Meta campaign · Running";
  return <MediaChip text={text} className="!px-4 !py-2.5 !text-[13.5px]" />;
}

const STORY_CLIP = { online: "website", found: "local", grow: "marketing" } as const;

/** The story picture: tilts in 3D under the mouse, and plays the service's clip when clicked. */
function StoryMedia({ story, lang }: { story: (typeof homeV3.stories)[number]; lang: "en" | "fr" }) {
  const [playing, setPlaying] = useState<Origin | false>(false);
  const tilt = useTilt<HTMLButtonElement>(4);
  const clip = STORY_CLIP[story.key];
  return (
    <>
      <button
        type="button"
        {...tilt}
        onClick={(e) => setPlaying(originOf(e.currentTarget))}
        aria-label={`${lang === "fr" ? "Voir la vidéo" : "Watch the video"} · ${story.eyebrow[lang]}`}
        className={`group hp-focus relative block w-full rounded-[28px] shadow-[0_40px_80px_-40px_rgb(6_13_31/0.55)] ${tilt.className}`}
      >
        <RevealMedia radius={28} className="aspect-[4/3] sm:aspect-[16/11]">
          <MediaLoop photo={story.photo} alt={story.alt[lang]} videoKey={clip} sizes="(min-width: 1024px) 720px, 100vw" className="absolute inset-0" />
        </RevealMedia>
        <PlayBadge label={lang === "fr" ? "Voir la vidéo" : "Watch the video"} />
      </button>
      {playing !== false && <ClipModal clip={clip} lang={lang} origin={playing} onClose={() => setPlaying(false)} />}
    </>
  );
}

/** Three photo stories: real people running real businesses, each tied to services you can add. */
export function PhotoStories() {
  const { lang, uiLang } = useLanguage();
  const plan = useHomePlan();
  return (
    <div className="hp-bg hp-live py-8 sm:py-12">
      <h2 id="home-services-title" className="sr-only">
        {uiLang === "es" ? "Servicios" : "Services"}
      </h2>
      <div className="mx-auto grid max-w-7xl gap-16 px-4 sm:gap-24">
        {homeV3.stories.map((s, i) => {
          const keys = s.keys as readonly CategoryKey[];
          const all = keys.every((k) => plan.has(k));
          const reverse = i % 2 === 1;
          return (
            <article key={s.key} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-16">
              <Rise className={`relative lg:col-span-7 ${reverse ? "lg:order-2" : ""}`}>
                {s.key === "found" ? (
                  <ListingDemo />
                ) : (
                  <>
                    <StoryMedia story={s} lang={lang} />
                    <div className={`absolute -bottom-5 ${reverse ? "right-4 sm:right-8" : "left-4 sm:left-8"}`}>
                      <StoryCard story={s.key} />
                    </div>
                  </>
                )}
              </Rise>
              <Rise delay={120} className={`mt-4 lg:col-span-5 lg:mt-0 ${reverse ? "lg:order-1" : ""}`}>
                <p className="hp-ink-2 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em]">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--hp-cta)]" />
                  {s.eyebrow[lang]}
                </p>
                <h3 className="hp-display hp-ink mt-3 text-balance text-[32px] sm:text-[42px]">{s.title[lang]}</h3>
                <p className="hp-ink-2 mt-5 text-[17px] leading-8">{s.body[lang]}</p>
                {s.key === "found" && (
                  <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={lang === "fr" ? "Annuaires" : "Directories"}>
                    {LISTING_DIRECTORIES.map((d) => (
                      <li key={d.key} className="hp-card hp-ink rounded-full px-3 py-1 text-[12.5px] font-semibold ring-1 ring-[var(--hp-line)]">
                        {d.name}
                      </li>
                    ))}
                    <li className="hp-ink-3 px-2 py-1 text-[12.5px]">{lang === "fr" ? "et plus" : "and more"}</li>
                  </ul>
                )}
                {s.key === "found" && (
                  <a
                    href="https://qmaps.ca/add-business"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hp-accent hp-focus mt-4 inline-flex items-center gap-1.5 text-[14.5px] font-semibold underline-offset-4 hover:underline"
                  >
                    {lang === "fr" ? "Ajoutez votre commerce sur QMAPS, sans frais" : "Add your business to QMAPS at no cost"} <ArrowUpRight size={15} aria-hidden />
                  </a>
                )}
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    aria-pressed={all}
                    onClick={() => plan.set(all ? plan.keys.filter((k) => !keys.includes(k)) : Array.from(new Set([...plan.keys, ...keys])))}
                    className={`hp-focus inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold ${all ? "hp-ghost" : "hp-cta hp-halo"}`}
                  >
                    {all ? <Check size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
                    {all ? homeV3.added[lang] : homeV3.addAll[lang]}
                  </button>
                  <Link to={s.route} className="hp-ink hp-focus inline-flex items-center gap-1.5 rounded-full px-3 py-3.5 text-[15px] font-semibold underline-offset-4 hover:underline">
                    {s.more[lang]} <ArrowRight size={15} aria-hidden />
                  </Link>
                </div>
              </Rise>
            </article>
          );
        })}
      </div>
    </div>
  );
}
