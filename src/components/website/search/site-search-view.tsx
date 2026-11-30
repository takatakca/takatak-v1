"use client";

import Link from "next/link";

import { PackageResultCard } from "@/components/website/marketplace/package-result-card";
import type { MarketplacePackage } from "@/lib/website/marketplace-catalog";
import { PUBLIC_SERVICE_FR, type PublicServiceDefinition } from "@/lib/website/public-services";
import { useLanguage } from "@/lib/website/use-language";

const COPY = {
  title: { fr: "Rechercher sur TAKATAK", en: "Search TAKATAK" },
  results: { fr: "Résultats pour « {q} »", en: "Results for “{q}”" },
  lead: {
    fr: "Cherchez parmi les forfaits de la place de marché, les domaines, l’hébergement et les services TAKATAK.",
    en: "Search marketplace packages, domains, hosting, and public TAKATAK services.",
  },
  placeholder: { fr: "Rechercher sur TAKATAK", en: "Search TAKATAK" },
  search: { fr: "Rechercher", en: "Search" },
  domainAsk: { fr: "Vous cherchez un nom de domaine ?", en: "Looking for a domain?" },
  domainLink: { fr: "Chercher un domaine →", en: "Search domains →" },
  hostingAsk: { fr: "Vous cherchez un hébergement ?", en: "Looking for hosting?" },
  hostingLink: { fr: "Voir les forfaits d’hébergement →", en: "View hosting plans →" },
  packages: { fr: "Forfaits de la place de marché", en: "Marketplace packages" },
  browse: { fr: "Parcourir la place de marché", en: "Browse marketplace" },
  none: { fr: "Aucun forfait ne correspond pour l’instant", en: "No matching package yet" },
  noneLead: { fr: "Publiez un projet sur mesure pour continuer.", en: "Post a custom project to continue." },
  post: { fr: "Publier un projet", en: "Post a project" },
  services: { fr: "Services TAKATAK", en: "TAKATAK services" },
  open: { fr: "Ouvrir →", en: "Open →" },
} as const;

export function SiteSearchView({
  query,
  packages,
  services,
  wantsDomain,
  wantsHosting,
}: {
  query: string;
  packages: MarketplacePackage[];
  services: PublicServiceDefinition[];
  wantsDomain: boolean;
  wantsHosting: boolean;
}) {
  const { lang } = useLanguage();
  const fr = lang === "fr";
  const c = (key: keyof typeof COPY) => COPY[key][lang];

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        <header>
          <h1 className="text-3xl font-bold text-foreground">
            {query ? c("results").replace("{q}", query) : c("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{c("lead")}</p>
          <form method="get" className="mt-5 flex max-w-xl overflow-hidden rounded-lg border border-border">
            <input
              name="q"
              defaultValue={query}
              placeholder={c("placeholder")}
              aria-label={c("placeholder")}
              className="min-w-0 flex-1 px-4 py-3 text-sm outline-none"
            />
            <button type="submit" className="bg-primary px-5 text-sm font-semibold text-primary-foreground">
              {c("search")}
            </button>
          </form>
        </header>

        {wantsDomain ? (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
            {c("domainAsk")}{" "}
            <Link href="/domain" className="font-semibold text-primary">
              {c("domainLink")}
            </Link>
          </div>
        ) : null}

        {wantsHosting ? (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
            {c("hostingAsk")}{" "}
            <Link href="/hosting" className="font-semibold text-primary">
              {c("hostingLink")}
            </Link>
          </div>
        ) : null}

        <section>
          <div className="flex items-end justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {c("packages")} {packages.length > 0 ? `(${packages.length})` : ""}
            </h2>
            <Link href="/marketplace" className="text-xs font-medium text-primary">
              {c("browse")}
            </Link>
          </div>

          {packages.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border bg-card p-8 text-center">
              <h3 className="font-semibold text-foreground">{c("none")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{c("noneLead")}</p>
              <Link
                href="/marketplace/post-project"
                className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              >
                {c("post")}
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((item) => (
                <PackageResultCard key={item.id} pkg={item} />
              ))}
            </div>
          )}
        </section>

        {services.length > 0 ? (
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{c("services")}</h2>
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
              {services.map((service) => {
                const french = fr ? PUBLIC_SERVICE_FR[service.slug] : undefined;
                return (
                  <li key={service.slug}>
                    <Link
                      href={`/services/${service.slug}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-secondary"
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">{french?.title ?? service.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {french?.shortDescription ?? service.shortDescription}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-primary">{c("open")}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
