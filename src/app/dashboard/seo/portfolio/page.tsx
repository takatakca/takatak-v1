import Link from "next/link";
import { redirect } from "next/navigation";
import { requireGrowthAccess } from "@/lib/growth/access";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { listSeoManagedSites } from "@/lib/seo/seotakatak-bridge";
import { deleteSeoManagedSite, importSeoSearchConsoleQueries, registerSeoManagedSite } from "./actions";
import { googleServiceAccountConfigured } from "@/lib/integrations/google/client";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic="force-dynamic";
export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Sites SEO — TAKATAK · SEO Sites — TAKATAK"), robots: { index: false, follow: false } };
}

export default async function SeoPortfolioPage({searchParams}:{searchParams:Promise<{result?:string}>}){
  const say = await accountSay();
 const {access}=await requireGrowthAccess("/dashboard/seo/portfolio");
 if(access.mode!=="client_scoped")redirect("/dashboard/select-client?next=%2Fdashboard%2Fseo%2Fportfolio");
 const portfolio=await listSeoManagedSites();
 const canManage=hasEffectivePermission(access,"manage_integrations");
 const status=(await searchParams).result;
 const canImport=canManage&&hasEffectivePermission(access,"view_reports")&&googleServiceAccountConfigured();
 return <main className="space-y-6">
   <Link href="/dashboard/seo" className="text-sm font-semibold text-blue-700 hover:underline">{say("← Tableau SEO · ← SEO dashboard")}</Link>
   <header className="rounded-3xl bg-gradient-to-r from-[#060D1F] to-[#145CCB] p-7 text-white">
    <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">{say("SEOTAKATAK · TAKATAK Auth")}</p>
    <h1 className="mt-2 text-3xl font-extrabold">{say("Sites en SEO géré · Managed SEO Sites")}</h1>
    <p className="mt-2 text-sm text-blue-100">{say("Votre espace client TAKATAK actif est la seule source d’accès aux sites. Aucun compte SEO séparé n’est créé. · Your active TAKATAK client workspace is the only source of site access. No separate SEO account is created.")}</p>
   </header>
   {status?<p role="status" className={"rounded-xl p-3 text-sm "+(["created","deleted"].includes(status)?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-900")}>{status==="created"?say("Site inscrit. · Website registered."):status==="deleted"?say("Le site et ses fiches SEO ont été supprimés pour de bon de cet espace. · Website and its SEO records permanently deleted from this workspace."):status==="invalid"?say("Entrez un domaine, une niche et un marché valides. · Enter a valid domain, niche and market."):status==="unconfigured"?say("SEOTAKATAK n’a pas encore été configuré par l’équipe TAKATAK. · SEOTAKATAK has not been configured by a platform operator."):status==="unauthorized"?say("Votre rôle TAKATAK ne permet pas de gérer les sites SEO. · Your TAKATAK role cannot manage SEO sites."):status==="keywords_imported"?say("Requêtes Google Search Console importées. · Google Search Console queries imported successfully."):status==="google_not_linked"?say("Liez et vérifiez d’abord ce domaine dans Search Console de TAKATAK. · Link and verify this domain in TAKATAK Search Console first."):status==="google_no_data"?say("Search Console n’a renvoyé aucune requête pour la période. · Search Console returned no queries for the period."):status==="google_unavailable"?say("Google Search Console est injoignable ; aucune donnée importée. · Google Search Console is not available; no data imported."):status==="site_not_found"?say("Ce site n’est pas dans votre espace actuel. · This site is not in your current workspace."):say("Service SEO injoignable. Réessayez plus tard. · SEO service unavailable. Try again later.")}</p>:null}
   {portfolio.kind==="unconfigured"?<p className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">{say("L’équipe TAKATAK met en place le SEO géré de vos sites sur demande. Les outils SEO gratuits sont disponibles dès maintenant. · Managed SEO for your sites is set up by the TAKATAK team on request. The free SEO tools are available now.")}</p>:null}
   {portfolio.kind==="unavailable"?<p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{say("Le service SEOTAKATAK n’a pas renvoyé de données vérifiées. Aucune mesure de site n’est affichée. · The SEOTAKATAK service did not return verified data. No site metrics are shown.")}</p>:null}
   {portfolio.kind==="unauthorized"?<p className="rounded-xl border p-4 text-sm text-slate-700">{say("L’accès au portfolio demande un espace client TAKATAK autorisé. · Portfolio access requires an authorized TAKATAK client workspace.")}</p>:null}
   {portfolio.kind==="ready"?<section className="space-y-3">
     <h2 className="text-lg font-bold text-slate-950">{say(`Sites inscrits (${portfolio.sites.length}) · Registered websites (${portfolio.sites.length})`)}</h2>
     {!portfolio.sites.length?<p className="rounded-xl border bg-white p-4 text-sm text-slate-600">{say("Aucun site inscrit dans cet espace client. · No websites registered in this client workspace.")}</p>:null}
     <div className="grid gap-3 md:grid-cols-2">{portfolio.sites.map(site=><div key={site.id} className="rounded-2xl border bg-white p-5 shadow-sm"><p className="font-semibold text-slate-950">{site.domain}</p><p className="mt-1 text-sm text-slate-600">{site.niche} · {site.market} · {site.locale}</p>
     {hasEffectivePermission(access,"view_reports")?<Link href={"/dashboard/seo/portfolio/"+site.id} className="mt-2 inline-block text-xs font-semibold text-blue-700 hover:underline">{say("Voir le résumé des preuves et le CSV → · View evidence summary & CSV →")}</Link>:null}
      {canManage?<details className="mt-4 rounded-xl border border-red-200 p-3 text-xs">
       <summary className="cursor-pointer font-semibold text-red-800">{say("Retirer ce site SEO · Remove this SEO site")}</summary>
       <p className="mt-2 text-red-900">{say("Supprime pour de bon les occasions SEO, les prospects éditoriaux et les brouillons de ce site. Votre compte TAKATAK et votre fiche client ne sont pas supprimés. · Permanently deletes this site’s SEO opportunities, editorial prospects and drafts. Your TAKATAK account and customer record are not deleted.")}</p>
       <form action={deleteSeoManagedSite} className="mt-3 space-y-3">
        <input type="hidden" name="siteId" value={site.id}/>
        <label className="block font-medium text-slate-700">{say("Tapez le domaine exact pour confirmer : · Type the exact domain to confirm:")}
          <input name="confirmDomain" required autoComplete="off" placeholder={site.domain} maxLength={253} className="mt-1 block w-full rounded-lg border border-red-200 p-2 text-sm"/>
        </label>
        <label className="flex items-start gap-2 text-red-900">
          <input type="checkbox" name="approveDeletion" value="yes" required className="mt-0.5"/>
          <span>{say("Je comprends que ces fiches SEO seront supprimées pour de bon. · I understand that these SEO records will be permanently deleted.")}</span>
        </label>
        <button type="submit" className="rounded-lg bg-red-700 px-3 py-2 font-semibold text-white">{say("Supprimer le site SEO pour de bon · Permanently delete SEO site")}</button>
       </form>
      </details>:null}
      {canImport?<form action={importSeoSearchConsoleQueries} className="mt-3">
        <input type="hidden" name="siteId" value={site.id}/>
        <button type="submit" className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50">{say("Importer les vraies requêtes Google Search Console · Import real Google Search Console queries")}</button>
      </form>:<p className="mt-3 text-xs text-slate-500">{say("L’importation des mots-clés Google demande l’autorisation des rapports et un connecteur Search Console configuré. · Google keyword import requires report permission and a configured Search Console connector.")}</p>}
    </div>)}</div>
    </section>:null}
   {canManage&&portfolio.kind==="ready"?<section className="rounded-2xl border bg-white p-6">
    <h2 className="text-lg font-bold text-slate-950">{say("Inscrire un site · Register a site")}</h2>
    <p className="mt-1 text-sm text-slate-600">{say("L’inscription d’un site ne vérifie pas la propriété et n’active pas la publication automatique. La propriété devra être vérifiée avant toute publication. · Site registration does not verify ownership or enable automatic publishing. Ownership verification will be required before publishing.")}</p>
    <form action={registerSeoManagedSite} className="mt-4 grid gap-3 sm:grid-cols-2">
     <label className="text-xs font-semibold text-slate-700">{say("Domaine · Domain")}<input name="domain" required maxLength={253} placeholder="example.ca" className="mt-1 w-full rounded-xl border p-3 text-sm"/></label>
     <label className="text-xs font-semibold text-slate-700">{say("Niche")}<input name="niche" required maxLength={120} placeholder={say("Restaurant local · Local restaurant")} className="mt-1 w-full rounded-xl border p-3 text-sm"/></label>
     <label className="text-xs font-semibold text-slate-700">{say("Marché visé · Target market")}<input name="market" required maxLength={80} placeholder={say("Montréal, Canada · Montreal, Canada")} className="mt-1 w-full rounded-xl border p-3 text-sm"/></label>
     <label className="text-xs font-semibold text-slate-700">{say("Langue et région · Locale")}<select name="locale" defaultValue="en-CA" className="mt-1 w-full rounded-xl border p-3 text-sm"><option value="en-CA">{say("Anglais (Canada) · English (Canada)")}</option><option value="fr-CA">Français (Canada)</option><option value="es">Español</option></select></label>
     <button className="rounded-xl bg-blue-700 p-3 text-sm font-semibold text-white hover:bg-blue-800 sm:col-span-2" type="submit">{say("Ajouter un site à cet espace · Add website to this workspace")}</button>
    </form>
   </section>:null}
   {canManage?<Link href="/dashboard/seo/deletions" className="inline-flex rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">{say("Reçus de suppression SEO → · SEO deletion receipts →")}</Link>:null}
   {hasEffectivePermission(access,"view_reports")?<Link href="/dashboard/seo/exports" className="inline-flex rounded-xl border border-blue-300 px-5 py-3 text-sm font-semibold text-blue-800 hover:bg-blue-50">{say("Exporter les données SEO de l’espace → · Export workspace SEO data →")}</Link>:null}
   <Link href="/dashboard/seo/free-tools" className="inline-flex rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800">{say("Ouvrir les outils gratuits de SEO et d’IA → · Open free SEO & AI tools →")}</Link>
 </main>;
}
