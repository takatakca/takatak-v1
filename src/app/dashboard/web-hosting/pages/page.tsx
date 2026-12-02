import { FileText } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/saas/empty-state";
import { accountSay } from "@/lib/dashboard/account-language";
import { getPrisma } from "@/lib/db/prisma";
import { readPublishedSitemap } from "@/lib/seo/site-audit";
import { businessBrandIdFilter, loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";

export const dynamic = "force-dynamic";

export default async function HostedPages({ searchParams }: {
  searchParams: Promise<{ site?: string }>;
}) {
  const access = await requireWorkspacePermission("view_reports", "/dashboard/web-hosting/pages");
  const [say, restriction, query] = await Promise.all([accountSay(), loadBrandRestriction(access), searchParams]);
  const sites = await getPrisma()?.analyticsSite.findMany({
    where: {
      clientId: access.activeClientId, ...businessBrandIdFilter(restriction),
      active: true, domainVerifiedAt: { not: null },
    },
    select: { id: true, name: true, domain: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  }).catch(() => null) ?? null;
  const site = sites?.find((entry) => entry.id === query.site);
  const inventory = site ? await readPublishedSitemap(site.domain) : null;

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">{say("Pages hébergées · Hosted pages")}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {say("Adresses publiques déclarées dans le plan de site de vos domaines vérifiés. · Public URLs declared in the sitemap of your verified domains.")}
        </p>
      </header>
      {sites?.length ? (
        <form action="/dashboard/web-hosting/pages" className="flex flex-wrap items-center gap-2">
          <label htmlFor="hosted-pages-site" className="text-sm font-medium text-slate-700">{say("Site · Website")}</label>
          <select id="hosted-pages-site" name="site" defaultValue={site?.id} className="max-w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            {sites.map((entry) => (
              <option value={entry.id} key={entry.id}>{entry.name} ({entry.domain})</option>
            ))}
          </select>
          <button type="submit" className="rounded-md bg-blue-700 px-3 py-2 text-sm font-semibold text-white">
            {say("Lire le plan du site · Read sitemap")}
          </button>
        </form>
      ) : (
        <EmptyState
          icon={FileText}
          title={sites ? say("Aucun site vérifié · No verified sites") : say("Sites indisponibles · Sites unavailable")}
          description={sites
            ? say("Vérifiez un domaine dans Statistiques web pour ouvrir son plan de site. · Verify a domain in Web analytics to open its sitemap.")
            : say("Réessayez dans quelques instants. · Try again in a moment.")}
        />
      )}
      {sites && sites.length === 0 && (
        <Link href="/dashboard/growth/analytics" className="text-sm font-medium text-blue-700 hover:underline">
          {say("Ouvrir Statistiques web · Open Web analytics")}
        </Link>
      )}
      {sites && sites.length > 0 && query.site && !site && (
        <p role="status" className="text-sm text-slate-600">
          {say("Choisissez un site vérifié de cet espace. · Choose a verified site in this workspace.")}
        </p>
      )}
      {site && !inventory && (
        <p role="status" className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
          {say("Le plan de site public est indisponible pour ce domaine. · The public sitemap is unavailable for this domain.")}
        </p>
      )}
      {inventory && (
        <section className="space-y-3" aria-label={say("Plan du site · Sitemap")}>
          <a href={inventory.source} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-700 hover:underline">
            {say("Ouvrir le plan du site · Open sitemap")}
          </a>
          {inventory.partial && (
            <p className="text-sm text-slate-600">
              {say("Une partie du plan de site a pu être lue. · Part of the sitemap could be read.")}
            </p>
          )}
          {inventory.pages.length > 0 ? (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {inventory.pages.map((url) => {
                const page = new URL(url);
                return (
                  <li key={url} className="px-4 py-3">
                    <a href={url} target="_blank" rel="noreferrer" className="break-all text-sm font-medium text-blue-700 hover:underline">
                      {page.host}{page.pathname}{page.search}
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">{say("Aucune adresse publique trouvée dans ce plan de site. · No public URLs found in this sitemap.")}</p>
          )}
        </section>
      )}
    </section>
  );
}
