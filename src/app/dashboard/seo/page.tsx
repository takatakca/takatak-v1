import Link from "next/link";
import { ConnectorGrid } from "@/components/growth/connector-card";
import { GrowthHeader, HonestyNote } from "@/components/growth/growth-header";
import { PageSpeedForm } from "@/components/growth/pagespeed-form";
import { SeoScoreHistory } from "@/components/growth/seo-score-history";
import { SiteAuditForm } from "@/components/growth/site-audit-form";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getPrisma } from "@/lib/db/prisma";
import { requireGrowthAccess } from "@/lib/growth/access";
import { getConnectorStatuses } from "@/lib/growth/status";
import { pageSpeedConfigured } from "@/lib/seo/pagespeed";
import { listSeoScores } from "@/lib/seo/score-store";
import { accountSay } from "@/lib/dashboard/account-language";
import { growthReadsFrench } from "@/lib/growth/language";

export const dynamic = "force-dynamic";

export default async function SeoOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ reaudit?: string | string[] }>;
}) {
  const say = await accountSay();
  const params = await searchParams;
  const rawCount = Array.isArray(params.reaudit) ? params.reaudit[0] : params.reaudit;
  const reauditCount = rawCount !== undefined && /^[0-3]$/.test(rawCount) ? Number(rawCount) : null;
  const { access, showSetupDetails } = await requireGrowthAccess("/dashboard/seo");
  const fr = await growthReadsFrench(access);
  const seoConnectors = getConnectorStatuses().filter((c) => c.category === "seo" || c.key === "search_console" || c.key === "brightlocal");
  let history: Awaited<ReturnType<typeof listSeoScores>> = [];
  if (access.mode === "client_scoped") {
    const prisma = getPrisma();
    if (prisma) {
      try {
        history = await listSeoScores(prisma, access.activeClientId);
      } catch {
        history = [];
      }
    }
  }

  return (
    <div className="space-y-6">
      <GrowthHeader
        fr={fr}
        title="SEO"
        description={say("Lancez un audit en direct de n’importe quel site client, puis ajoutez les mots-clés, les liens entrants et le classement local à mesure que chaque fournisseur SEO est branché. · Run a live on-page audit of any client website, then layer in keyword, backlink and local-rank data as each SEO provider is connected.")}
        badges={[{ label: say("Audit du site en marche · Site audit live"), tone: "success" }]}
      />

      <Card>
        <CardHeader
          title={say("Audit du site · Site audit")}
          subtitle={say("Contrôle la page, robots.txt et le sitemap. Le résumé du score est conservé pour cet espace. Le HTML n’est pas enregistré. · Checks the page, robots.txt and the sitemap. The score summary is kept for this workspace. The HTML is not stored.")}
        />
        <CardBody>
          <SiteAuditForm />
        </CardBody>
      </Card>

      {access.mode === "client_scoped" ? (
        <SeoScoreHistory rows={history} reauditCount={reauditCount} />
      ) : (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          {say("Sélectionnez un espace client pour conserver l’historique des scores et télécharger le PDF. · Select a client workspace to keep the score history and download the PDF.")}
        </p>
      )}

      <Card>
        <CardHeader title={say("Vitesse et Core Web Vitals · Speed & Core Web Vitals")} subtitle={say("Google PageSpeed Insights : les mêmes notes de vitesse que Google utilise pour le classement. · Google PageSpeed Insights: the same speed scores Google uses for ranking.")} />
        <CardBody>
          <PageSpeedForm configured={pageSpeedConfigured()} />
        </CardBody>
      </Card>

      <Link href="/dashboard/seo/portfolio" className="block rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm transition hover:border-blue-400">
        <p className="text-sm font-bold">{say("Sites en SEO géré → · Managed SEO sites →")}</p>
        <p className="mt-1 text-xs text-slate-600">{say("Voyez les sites du portfolio de l’espace TAKATAK actif, fournis par le service SEOTAKATAK une fois branché. · See portfolio sites for the active TAKATAK workspace, powered by the SEOTAKATAK service when connected.")}</p>
      </Link>

      <Link href="/dashboard/seo/free-tools" className="block rounded-2xl border border-blue-200 bg-gradient-to-r from-[#0B1B3D] to-[#1565D8] p-5 text-white shadow-lg transition hover:shadow-xl">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-200">{say("SEOTAKATAK, outils client · SEOTAKATAK, client tools")}</p>
        <p className="mt-1 text-lg font-bold">{say("23 outils gratuits de SEO et de visibilité IA → · 23 free SEO & AI visibility tools →")}</p>
        <p className="mt-1 text-sm text-blue-100">{say("Analyseurs, générateurs de balisage, analyse de mots-clés et visibilité de recherche fondée sur des preuves, le tout dans votre compte TAKATAK. · Use scanners, markup generators, keyword analysis and evidence-based search visibility—all inside your TAKATAK account.")}</p>
      </Link>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/dashboard/seo/keywords" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-indigo-300">
          <p className="text-sm font-semibold text-slate-900">{say("Mots-clés → · Keywords →")}</p>
          <p className="mt-1 text-xs text-slate-600">{say("Suivi du classement, volume de recherche et occasions. · Rank tracking, search volume and opportunities.")}</p>
        </Link>
        <Link href="/dashboard/seo/backlinks" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-indigo-300">
          <p className="text-sm font-semibold text-slate-900">{say("Liens entrants → · Backlinks →")}</p>
          <p className="mt-1 text-xs text-slate-600">{say("Domaines référents, liens gagnés et perdus, surveillance des liens toxiques. · Referring domains, new and lost links, toxic link watch.")}</p>
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">{say("Fournisseurs de données SEO · SEO data providers")}</h2>
        <ConnectorGrid fr={fr} connectors={seoConnectors} showSetupDetails={showSetupDetails} />
        <HonestyNote>
          {say("Les volumes de mots-clés, les classements et les nombres de liens entrants ne sont jamais estimés. Ils apparaissent seulement quand un fournisseur ci-dessus a de vrais identifiants et un appel d’API vérifié. · Keyword volumes, rankings and backlink counts are never estimated. They appear only after a provider above has real credentials and a verified API call.")}
        </HonestyNote>
      </section>
    </div>
  );
}
