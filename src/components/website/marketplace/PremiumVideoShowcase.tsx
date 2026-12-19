"use client";

// Référence Matt 2026-12-16 09:12 EST (captures medusagang.ca) :
// principes retenus, sans copier la marque ni ses images — fond noir
// premium propre, téléphone incliné avec vidéo et bouton lecture,
// cartes collection à balayer, grille de vidéos, animations actives.
// Transposé à l'identité TAKATAK (navy/électrique, accent doré discret)
// avec les clips verticaux réels déjà produits (public/media/social).

import { useState } from "react";
import Image from "next/image";
import { Play, Sparkles } from "lucide-react";

import { ClipModal } from "@/components/website/funnel/MediaLoop";
import { Link } from "@/lib/website/nav";
import { useLanguage } from "@/lib/website/use-language";
import { useReducedMotion } from "@/lib/website/use-reduced-motion";
import { SwipeRail } from "./SwipeRail";

const CLIPS = [
  { key: "marketing", photo: "/photos/studio-design.webp", focus: "55% 40%", title: { fr: "Publicité qui se voit", en: "Advertising that gets seen" }, tag: { fr: "Campagnes", en: "Campaigns" } },
  { key: "website", photo: "/photos/commerce-cafe.webp", focus: "45% 50%", title: { fr: "Un site qui vend", en: "A website that sells" }, tag: { fr: "Sites web", en: "Websites" } },
  { key: "social", photo: "/photos/hero-cafe.webp", focus: "50% 78%", title: { fr: "Du contenu chaque semaine", en: "Content every week" }, tag: { fr: "Réseaux sociaux", en: "Social media" } },
  { key: "reviews", photo: "/photos/artisan-atelier.webp", focus: "62% 58%", title: { fr: "Des avis qui rassurent", en: "Reviews that reassure" }, tag: { fr: "Avis Google", en: "Google reviews" } },
  { key: "local", photo: "/photos/artisan-atelier.webp", focus: "40% 40%", title: { fr: "Visible dans votre quartier", en: "Visible in your neighbourhood" }, tag: { fr: "Visibilité locale", en: "Local visibility" } },
  { key: "billing", photo: "/photos/pro-bureau.webp", focus: "40% 55%", title: { fr: "Facturation sans friction", en: "Frictionless billing" }, tag: { fr: "Facturations", en: "Billing" } },
] as const;

const COPY = {
  eyebrow: { fr: "TAKATAK en action", en: "TAKATAK in action" },
  title: { fr: "Le visuel d’abord. Le résultat ensuite.", en: "Visual first. Results next." },
  lead: {
    fr: "Des vidéos courtes, des annonces qui arrêtent le pouce, un site qui a l’air d’une grande marque. Touchez lecture, balayez la collection, réservez ce qui vous parle.",
    en: "Short video, thumb-stopping ads, a website that looks like a major brand. Tap play, swipe the collection, reserve what speaks to you.",
  },
  featured: { fr: "À la une", en: "Featured" },
  featuredTitle: { fr: "TAKATAK — la machine à clients, expliquée en vidéo", en: "TAKATAK — the client machine, explained on video" },
  play: { fr: "Lire la vidéo", en: "Play the video" },
  animations: { fr: "Animations : actives", en: "Animations: on" },
  animationsOff: { fr: "Animations : réduites", en: "Animations: reduced" },
  reserve: { fr: "Réserver un service", en: "Reserve a service" },
} as const;

/** Premium black video showcase: tilted phone, swipe collection, video grid. */
export function PremiumVideoShowcase() {
  const { lang } = useLanguage();
  const reduced = useReducedMotion();
  const [clip, setClip] = useState<string | null>(null);

  return (
    <section
      id="en-action"
      aria-labelledby="premium-video-title"
      className="brand-dark relative isolate scroll-mt-24 overflow-hidden rounded-3xl bg-[#04070F] text-[#F5F8FC] ring-1 ring-white/10"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_80%_0%,rgb(216_179_106/0.14),transparent_60%),radial-gradient(50%_45%_at_10%_100%,rgb(41_195_255/0.16),transparent_60%)]"
      />
      <div className="relative px-5 py-10 sm:px-8 md:py-14 lg:px-12">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.28em] text-[#D8B36A]">
              <Sparkles size={14} aria-hidden /> {COPY.eyebrow[lang]}
            </p>
            <h2 id="premium-video-title" className="mt-4 max-w-xl text-balance text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-5xl">
              {COPY.title[lang]}
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-7 text-white/75">{COPY.lead[lang]}</p>
            <p className="mt-6 text-[12px] font-bold uppercase tracking-[0.22em] text-white/50">
              {COPY.featured[lang]} · {COPY.featuredTitle[lang]}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setClip("marketing")}
                className="tk-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B36A]"
              >
                <Play size={16} className="fill-current" aria-hidden /> {COPY.play[lang]}
              </button>
              <Link
                to="/marketplace/post-project"
                className="tk-btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B36A]"
              >
                {COPY.reserve[lang]}
              </Link>
            </div>
          </div>

          {/* Téléphone incliné, vidéo réelle en boucle, lecture au toucher. */}
          <button
            type="button"
            onClick={() => setClip("marketing")}
            aria-label={COPY.play[lang]}
            className={`group relative mx-auto block w-[240px] shrink-0 rotate-[-4deg] overflow-hidden rounded-[34px] bg-black shadow-[0_40px_100px_-30px_rgb(0_0_0/0.9)] ring-1 ring-[#D8B36A]/40 transition-transform duration-500 hover:rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B36A] sm:w-[270px] ${reduced ? "" : "tk-float-slow"}`}
          >
            <span className="relative block aspect-[9/16]">
              <Image
                src="/photos/studio-design.webp"
                alt={lang === "fr" ? "Une designer au téléphone dans son atelier" : "A designer on the phone in her studio"}
                fill
                sizes="270px"
                className="object-cover"
                style={{ objectPosition: "55% 40%" }}
              />
              {!reduced && (
                <video
                  className="absolute inset-0 h-full w-full object-cover"
                  src={`/media/social/marketing-${lang}.mp4`}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-hidden
                />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" aria-hidden />
              <span className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white ring-1 ring-white/25 backdrop-blur">
                {COPY.featured[lang]}
              </span>
              <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#D8B36A] text-[#0B0D12] shadow-[0_16px_40px_-10px_rgb(216_179_106/0.8)] transition-transform duration-500 group-hover:scale-110">
                <Play size={24} className="ml-1 fill-current" aria-hidden />
              </span>
              <span className="absolute inset-x-4 bottom-4 text-left text-[14px] font-bold leading-5 text-white">
                {COPY.featuredTitle[lang]}
              </span>
            </span>
          </button>
        </div>

        {/* Collection à balayer : cartes côte à côte, jamais empilées. */}
        <div className="mt-12">
          <SwipeRail label={{ fr: "Collection vidéo TAKATAK", en: "TAKATAK video collection" }} dark cardClassName="w-[62%] sm:w-[38%] lg:w-[23.5%]">
            {CLIPS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setClip(item.key)}
                aria-label={`${COPY.play[lang]} — ${item.title[lang]}`}
                className="group relative block w-full overflow-hidden rounded-3xl bg-black text-left ring-1 ring-white/12 transition hover:ring-[#D8B36A]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B36A]"
              >
                <span className="relative block aspect-[3/4]">
                  <Image
                    src={item.photo}
                    alt={item.title[lang]}
                    fill
                    sizes="(min-width: 1024px) 280px, 62vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    style={{ objectPosition: item.focus }}
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" aria-hidden />
                  <span className="absolute left-1/2 top-[42%] grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#0B0D12] shadow-lg transition-transform duration-500 group-hover:scale-110">
                    <Play size={18} className="ml-0.5 fill-current" aria-hidden />
                  </span>
                  <span className="absolute inset-x-4 bottom-4">
                    <span className="block text-[15px] font-bold leading-5 text-white underline decoration-[#D8B36A]/70 decoration-2 underline-offset-4">
                      {item.title[lang]}
                    </span>
                    <span className="mt-1 block text-[12px] font-medium uppercase tracking-[0.16em] text-white/65">{item.tag[lang]}</span>
                  </span>
                </span>
              </button>
            ))}
          </SwipeRail>
        </div>

        <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2 text-[12px] font-semibold text-white/75 ring-1 ring-white/12">
          <span aria-hidden className={`h-2 w-2 rounded-full bg-[#D8B36A] ${reduced ? "" : "tk-blink"}`} />
          {reduced ? COPY.animationsOff[lang] : COPY.animations[lang]}
        </p>
      </div>

      {clip && <ClipModal clip={clip} lang={lang} onClose={() => setClip(null)} />}
    </section>
  );
}
