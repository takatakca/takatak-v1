"use client";

// Refonte pages publiques 2026-12-15 (autorisation Matt 23:05) : briques
// premium partagées, calquées sur la landing (navy #060D1F, electric
// #1F8BFF, cyan #29C3FF). Photos/vidéos EXISTANTES seulement
// (public/photos + MediaLoop + media-manifest) — aucun média inventé,
// aucun prix codé ici, aucune promesse chiffrée non sourcée. Les photos
// stock ne portent ni nom, ni citation, ni note (public/photos/CREDITS.md).

import type { ReactNode } from "react";
import { ArrowRight, Check } from "lucide-react";

import { MediaLoop } from "@/components/website/funnel/MediaLoop";
import { Link } from "@/lib/website/nav";
import { useLanguage } from "@/lib/website/use-language";

export type Bi = { en: string; fr: string; es?: string };
export type PremiumCta = { to: string; label: Bi };

function CtaRow({ primary, secondary }: { primary?: PremiumCta; secondary?: PremiumCta }) {
  const { tx } = useLanguage();
  if (!primary && !secondary) return null;
  return (
    <div className="mt-7 flex flex-wrap gap-3">
      {primary && (
        <Link
          to={primary.to as never}
          className="tk-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#29C3FF]"
        >
          {tx(primary.label)} <ArrowRight size={16} aria-hidden />
        </Link>
      )}
      {secondary && (
        <Link
          to={secondary.to as never}
          className="tk-btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#29C3FF]"
        >
          {tx(secondary.label)}
        </Link>
      )}
    </div>
  );
}

function ProofList({ proof }: { proof?: Bi[] }) {
  const { tx } = useLanguage();
  if (!proof?.length) return null;
  return (
    <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5 border-t border-white/10 pt-5">
      {proof.map((p) => (
        <li key={p.fr} className="flex items-center gap-2 text-[13px] font-medium text-white/80">
          <Check size={14} strokeWidth={3} className="shrink-0 text-[#29C3FF]" aria-hidden />
          {tx(p)}
        </li>
      ))}
    </ul>
  );
}

/**
 * Hero premium plein cadre : photo/vidéo existante en fond, voile navy,
 * eyebrow, titre, offre en une phrase, CTA, preuve honnête.
 * `level="h2"` quand la page a déjà son H1 (bande visuelle, pas de doublon).
 */
export function PremiumPageHero({
  eyebrow,
  title,
  sub,
  photo,
  alt,
  videoKey,
  focus = "50% 50%",
  chip,
  primary,
  secondary,
  proof,
  level = "h1",
  children,
}: {
  eyebrow: Bi;
  title: Bi;
  sub: Bi;
  photo: string;
  alt: Bi;
  videoKey?: string;
  focus?: string;
  chip?: Bi;
  primary?: PremiumCta;
  secondary?: PremiumCta;
  proof?: Bi[];
  level?: "h1" | "h2";
  children?: ReactNode;
}) {
  const { tx } = useLanguage();
  const Heading = level;
  return (
    <section className="brand-dark relative isolate overflow-hidden bg-[#060D1F] text-[#F5F8FC]">
      <MediaLoop
        photo={photo}
        alt={tx(alt)}
        videoKey={videoKey}
        focus={focus}
        sizes="100vw"
        priority={level === "h1"}
        className="absolute inset-0 -z-10"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(6_13_31/0.96)_0%,rgb(6_13_31/0.88)_46%,rgb(11_27_61/0.45)_78%,rgb(11_27_61/0.25)_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(closest-side, rgb(31 139 255 / 0.55), transparent)" }}
      />
      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:pt-20 lg:pb-24">
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#29C3FF]">{tx(eyebrow)}</p>
        <Heading className="mt-5 max-w-3xl text-balance text-[38px] font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-5xl lg:text-[58px]">
          <span className="tk-gradient-text">{tx(title)}</span>
        </Heading>
        <p className="mt-5 max-w-2xl text-base leading-7 text-white/75 sm:text-[17px]">{tx(sub)}</p>
        {children}
        <CtaRow primary={primary} secondary={secondary} />
        <ProofList proof={proof} />
        {chip && (
          <p className="mt-8 inline-flex rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-[13px] font-semibold text-white/85 backdrop-blur">
            {tx(chip)}
          </p>
        )}
      </div>
    </section>
  );
}

/**
 * Bande preuve + CTA, section variée (photo à droite, texte à gauche) —
 * à placer avant le pied de page plutôt qu'un mur de cartes identiques.
 */
export function PremiumProofCta({
  eyebrow,
  title,
  sub,
  photo,
  alt,
  videoKey,
  focus = "50% 50%",
  primary,
  secondary,
  proof,
}: {
  eyebrow: Bi;
  title: Bi;
  sub: Bi;
  photo: string;
  alt: Bi;
  videoKey?: string;
  focus?: string;
  primary?: PremiumCta;
  secondary?: PremiumCta;
  proof?: Bi[];
}) {
  const { tx } = useLanguage();
  return (
    <section className="brand-dark bg-[#060D1F] px-4 py-14 text-[#F5F8FC] sm:py-20">
      <div className="relative mx-auto grid max-w-[1248px] overflow-hidden rounded-[32px] border border-white/10 bg-[linear-gradient(135deg,#0B1B3D,#08142E_62%)] lg:grid-cols-2">
        <div className="relative order-2 min-h-[260px] lg:order-2 lg:min-h-[380px]">
          <MediaLoop photo={photo} alt={tx(alt)} videoKey={videoKey} focus={focus} sizes="(min-width:1024px) 50vw, 100vw" className="absolute inset-0" />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgb(8_20_46/0.55),transparent_55%)]" />
        </div>
        <div className="relative order-1 px-6 py-12 sm:px-12 lg:py-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#29C3FF]">{tx(eyebrow)}</p>
          <h2 className="mt-4 text-balance text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-[40px] sm:leading-[1.08]">
            {tx(title)}
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/70">{tx(sub)}</p>
          <CtaRow primary={primary} secondary={secondary} />
          <ProofList proof={proof} />
        </div>
      </div>
    </section>
  );
}

/** Bandeau photo/vidéo pleine largeur avec chip produit (gabarit catégorie). */
export function PremiumMediaBand({
  photo,
  alt,
  videoKey,
  focus = "50% 50%",
  zoom = 1,
  chip,
}: {
  photo: string;
  alt: string;
  videoKey?: string;
  focus?: string;
  zoom?: number;
  chip?: string;
}) {
  return (
    <section aria-hidden={chip ? undefined : true} className="relative">
      <div className="relative mx-auto max-w-7xl px-4">
        <div className="group relative aspect-[16/10] overflow-hidden rounded-[28px] border border-white/10 sm:aspect-[21/9]">
          <MediaLoop photo={photo} alt={alt} videoKey={videoKey} focus={focus} zoom={zoom} sizes="(min-width:1280px) 1248px, 100vw" className="absolute inset-0" />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgb(6_13_31/0.55),transparent_45%)]" />
          {chip && (
            <p className="absolute bottom-5 left-5 inline-flex rounded-full border border-white/20 bg-[#060D1F]/70 px-4 py-2 text-[13px] font-semibold text-white backdrop-blur">
              {chip}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
