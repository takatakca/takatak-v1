"use client";

// MIMT premium hero — ordre Matt 2026-12-16 09:13 EST : la section
// téléphone ne doit plus avoir l'air « poubelle ». Principes de la
// référence montrée par Matt (téléphone incliné, vidéo, cartes qui
// swipent, animations) sans copier son identité : navy/electric TAKATAK,
// média existant seulement (photo + boucle vidéo « voip » du manifeste),
// aucun prix codé ici, aucune promesse non sourcée.

import { Bot, Headset, PhoneCall, Play, Voicemail } from "lucide-react";

import { MediaLoop } from "@/components/website/funnel/MediaLoop";
import { SERVICE_MEDIA } from "@/lib/website/home-media";

export function MimtPremiumHero({ lang }: { lang: "en" | "fr" }) {
  const media = SERVICE_MEDIA.voip;
  const fr = lang === "fr";
  const chips = [
    { icon: PhoneCall, label: fr ? "Appel entrant · Ventes" : "Incoming call · Sales" },
    { icon: Bot, label: fr ? "Réceptionniste IA" : "AI receptionist" },
    { icon: Voicemail, label: fr ? "Boîte vocale transcrite" : "Voicemail transcribed" },
    { icon: Headset, label: fr ? "Standard automatique" : "Auto-attendant" },
  ];
  return (
    <div className="relative mx-auto w-full max-w-[560px] px-6 py-4 sm:px-10" aria-label={fr ? "MIMT en action sur téléphone" : "MIMT in action on a phone"}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(closest-side, rgb(31 139 255 / 0.45), transparent)" }}
      />
      {/* Téléphone incliné, vidéo en boucle dedans */}
      <div className="tk-drift relative mx-auto aspect-[9/16] w-[min(78vw,340px)] -rotate-[5deg] overflow-hidden rounded-[42px] border border-white/25 bg-[#060D1F] shadow-[0_50px_110px_-30px_rgb(31_139_255/0.65)] ring-1 ring-white/10">
        <MediaLoop photo={media.photo} alt={media.alt[lang]} videoKey={media.video} focus={media.focus} sizes="340px" priority className="absolute inset-0" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_13_31/0.55),transparent_38%,transparent_55%,rgb(6_13_31/0.88))]" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-4 text-[11px] font-bold uppercase tracking-[0.22em] text-white/90">
          <span>MIMT</span>
          <span className="rounded-full border border-white/25 bg-[#060D1F]/55 px-2.5 py-1 backdrop-blur">{fr ? "En direct" : "Live"}</span>
        </div>
        <div aria-hidden className="absolute left-1/2 top-1/2 grid h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-[#060D1F] shadow-[0_18px_45px_-10px_rgb(0_0_0/0.7)]">
          <Play size={28} fill="currentColor" />
        </div>
        <div className="absolute inset-x-4 bottom-4 rounded-[22px] border border-white/15 bg-[#060D1F]/72 p-4 backdrop-blur-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#29C3FF]">{fr ? "Votre numéro d'affaires" : "Your business number"}</p>
          <p className="mt-1 text-lg font-extrabold leading-tight text-white">
            {fr ? "Chaque appel répondu. Chaque texto suivi." : "Every call answered. Every text followed up."}
          </p>
          <p className="mt-1 text-[13px] leading-5 text-white/70">
            {fr ? "Sur votre cellulaire et dans votre navigateur, même compte." : "On your cell phone and in your browser, same account."}
          </p>
        </div>
      </div>
      {/* Pastilles flottantes */}
      <ul className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden>
        {chips.map((c, i) => {
          const Icon = c.icon;
          const pos = [
            "left-0 top-[16%]",
            "right-0 top-[30%]",
            "left-0 bottom-[24%]",
            "right-0 bottom-[10%]",
          ][i];
          return (
            <li key={c.label} className={`tk-drift absolute ${pos} flex items-center gap-2 rounded-full border border-white/15 bg-[#0B1B3D]/85 py-2 pl-2.5 pr-4 text-[13px] font-semibold text-white shadow-xl backdrop-blur`} style={{ animationDelay: `${i * 0.7}s` }}>
              <span className="tk-accent-soft tk-accent-text grid h-7 w-7 place-items-center rounded-full"><Icon size={14} /></span>
              {c.label}
            </li>
          );
        })}
      </ul>
      <p className="mt-5 text-center text-[12px] font-semibold uppercase tracking-[0.24em] text-white/45">
        {fr ? "Animations actives · Glissez les forfaits" : "Animations on · Swipe the plans"}
      </p>
    </div>
  );
}
