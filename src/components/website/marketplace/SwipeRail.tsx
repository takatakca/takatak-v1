"use client";

// Marketplace unique 2026-12-16 (ordre Matt 08:43) : les cartes vivent
// côte à côte et se balayent de gauche à droite (snap), jamais empilées
// en colonne sur mobile. Un seul rail partagé par la place de marché et
// /services. La carte suivante dépasse toujours un peu (aperçu), les
// flèches servent le desktop, le clavier garde l'accès natif au scroll.

import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { useLanguage } from "@/lib/website/use-language";

/**
 * Horizontal snap rail. Children are the cards; each one is wrapped in a
 * snap-start slot sized so the next card always peeks in on a phone.
 * `cardClassName` overrides the slot width for smaller cards (categories).
 */
export function SwipeRail({
  label,
  children,
  cardClassName = "w-[82%] sm:w-[46%] lg:w-[31.5%] xl:w-[23.5%]",
  dark = false,
}: {
  label: { fr: string; en: string };
  children: ReactNode[];
  cardClassName?: string;
  dark?: boolean;
}) {
  const { lang } = useLanguage();
  const railRef = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * rail.clientWidth * 0.85, behavior: "smooth" });
  };

  const arrowClass = dark
    ? "border-white/15 bg-white/[0.06] text-white hover:border-[#29C3FF]/60"
    : "border-border bg-card text-foreground hover:border-primary/50";

  return (
    <div className="relative">
      <div
        ref={railRef}
        role="region"
        aria-label={label[lang]}
        tabIndex={0}
        className="tk-no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#29C3FF] md:mx-0 md:scroll-px-0 md:px-0"
      >
        {children.map((child, i) => (
          <div key={i} className={`flex shrink-0 snap-start ${cardClassName}`}>
            {child}
          </div>
        ))}
      </div>
      {children.length > 1 && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className={`text-[12px] font-medium ${dark ? "text-white/55" : "text-muted-foreground"}`}>
            {lang === "fr" ? "Balayez de gauche à droite" : "Swipe left and right"}
          </span>
          <span className="hidden gap-2 md:flex">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label={lang === "fr" ? "Cartes précédentes" : "Previous cards"}
              className={`grid h-9 w-9 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#29C3FF] ${arrowClass}`}
            >
              <ChevronLeft size={17} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label={lang === "fr" ? "Cartes suivantes" : "Next cards"}
              className={`grid h-9 w-9 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#29C3FF] ${arrowClass}`}
            >
              <ChevronRight size={17} aria-hidden />
            </button>
          </span>
        </div>
      )}
    </div>
  );
}
