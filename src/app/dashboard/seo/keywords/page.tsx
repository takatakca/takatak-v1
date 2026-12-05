import { ProviderGatedModule } from "@/components/growth/provider-gated-module";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { listGoogleLinkedSites } from "@/lib/analytics/service";
import { fetchSearchQueries, googleServiceAccountConfigured } from "@/lib/integrations/google/client";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { requireGrowthAccess } from "@/lib/growth/access";
import { getConnectorStatusMap } from "@/lib/growth/status";
import { accountSay } from "@/lib/dashboard/account-language";
import { growthReadsFrench } from "@/lib/growth/language";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";

export const dynamic = "force-dynamic";

export default async function SeoKeywordsPage() {
  const say = await accountSay();
  const { access, showSetupDetails } = await requireGrowthAccess("/dashboard/seo/keywords");
  const fr = await growthReadsFrench(access);
  const num = (n: number) => n.toLocaleString(fr ? "fr-CA" : "en-CA");
  let live: Array<{ siteName: string; property: string; result: Awaited<ReturnType<typeof fetchSearchQueries>> }> = [];
  if (access.mode === "client_scoped" && hasEffectivePermission(access, "view_reports") && googleServiceAccountConfigured()) {
    try {
      const sites = (await listGoogleLinkedSites(access.activeClientId, await loadBrandRestriction(access))).filter((x) => x.searchConsoleProperty).slice(0, 3);
      live = await Promise.all(
        sites.map(async (x) => ({ siteName: x.name, property: x.searchConsoleProperty!, result: await fetchSearchQueries(x.searchConsoleProperty!, 28) })),
      );
    } catch {
      console.error("[seo] search console unavailable");
    }
  }
  const map = getConnectorStatusMap();
  const connectors = ["search_console", "semrush", "dataforseo", "brightlocal"].flatMap((k) => map.get(k) ?? []);
  return (
    <div className="space-y-6">
      {live.map((entry) => (
        <Card key={entry.property}>
          <CardHeader title={`${fr ? "Recherches Google" : "Google searches"} — ${entry.siteName}`} subtitle={`Search Console · ${entry.property} · ${fr ? "28 derniers jours" : "last 28 days"}`} />
          <CardBody className="p-0">
            {entry.result.ok && entry.result.data.length ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">{say("Requête · Query")}</th>
                    <th className="px-4 py-2 text-right font-medium">{say("Clics · Clicks")}</th>
                    <th className="px-4 py-2 text-right font-medium">{say("Impressions")}</th>
                    <th className="px-4 py-2 text-right font-medium">CTR</th>
                    <th className="px-4 py-2 text-right font-medium">{say("Position moyenne · Avg. position")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entry.result.data.map((q) => (
                    <tr key={q.query}>
                      <td className="px-4 py-2 text-slate-800">{q.query}</td>
                      <td className="px-4 py-2 text-right font-semibold text-slate-900">{num(q.clicks)}</td>
                      <td className="px-4 py-2 text-right text-slate-600">{num(q.impressions)}</td>
                      <td className="px-4 py-2 text-right text-slate-600">{fr ? `${(q.ctr * 100).toFixed(1).replace(".", ",")} %` : `${(q.ctr * 100).toFixed(1)}%`}</td>
                      <td className="px-4 py-2 text-right text-slate-600">{fr ? String(q.position).replace(".", ",") : q.position}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="px-5 py-4 text-sm text-slate-500">
                {entry.result.ok
                  ? say("Pas encore de données de recherche pour cette période. · No search data yet for this period.")
                  : fr
                    ? "Les données de Search Console sont indisponibles pour le moment."
                    : `Search Console data is unavailable (${entry.result.reason.replace(/_/g, " ")}).`}
              </p>
            )}
          </CardBody>
        </Card>
      ))}
      <ProviderGatedModule
      fr={fr}
      title={say("Mots-clés · Keywords")}
      description={say("Suivez la position de chaque client dans Google, trouvez les mots-clés que gagnent les concurrents et mesurez les positions dans la carte locale. · Track where each client ranks on Google, find the keywords competitors win, and measure local map-pack positions.")}
      emptyTitle={say("Aucun mot-clé suivi pour l’instant · No tracked keywords yet")}
      emptyBody={say("Branchez Google Search Console pour les vraies requêtes du client, puis Semrush ou DataForSEO pour les volumes, la difficulté et le suivi quotidien des positions. · Connect Google Search Console for the client's own query data, then Semrush or DataForSEO for volumes, difficulty and daily rank tracking.")}
      features={[
        { name: "Suivi des positions · Rank tracking", detail: "Positions Google chaque jour pour chaque mot-clé, sur ordinateur et mobile. · Daily Google positions per keyword, desktop and mobile." },
        { name: "Classement local en grille · Local grid ranking", detail: "Position dans la carte locale sur une grille autour de l’entreprise. · Map-pack rank across a geo grid around the business." },
        { name: "Volume et difficulté · Search volume & difficulty", detail: "Volume mensuel, coût par clic et concurrence pour chaque mot-clé. · Monthly volume, CPC and competition for each keyword." },
        { name: "Écart avec les concurrents · Competitor gap", detail: "Les mots-clés où les concurrents se classent, mais pas le client. · Keywords competitors rank for that the client does not." },
        { name: "Requêtes Search Console · Search Console queries", detail: "Vraies impressions, clics et taux de clics venant de Google. · Real impressions, clicks and CTR from Google." },
        { name: "Plans de contenu IA · AI content briefs", detail: "Transformez un mot-clé en plan de page avec des crédits IA. · Turn a keyword into a page outline with AI credits." },
      ]}
      connectors={connectors}
      showSetupDetails={showSetupDetails}
    />
    </div>
  );
}
