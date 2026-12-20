import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireGrowthAccess } from "@/lib/growth/access";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { listSeoManagedSites, getSeoEvidenceSummary, getSeoOpportunities, getSeoProspects, getSeoDomainVerification, getSeoContentBriefs, getSeoAuditHistorySnapshots } from "@/lib/seo/seotakatak-bridge";
import { createBacklinkProspect, changeBacklinkProspectStatus, changeSeoDomainVerification, createSeoContentBrief, reviewSeoContentBrief } from "./actions";
import { accountSay } from "@/lib/dashboard/account-language";
export const dynamic="force-dynamic";
export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Preuves SEO — TAKATAK · SEO Evidence — TAKATAK"), robots: { index: false, follow: false } };
}

/** Editorial prospect statuses, French first (same words as the status menu). */
const PROSPECT_STATUS_FR: Record<string, string> = { identified: "identifié", researching: "en recherche", contacted: "contacté à la main", declined: "refusé" };

export default async function SeoEvidencePage({params,searchParams}:{params:Promise<{siteId:string}>;searchParams:Promise<{prospect?:string;verification?:string;brief?:string;historyOffset?:string}>}){
  const say = await accountSay();
 const {access}=await requireGrowthAccess("/dashboard/seo/portfolio");
 if(access.mode!=="client_scoped")redirect("/dashboard/select-client?next=%2Fdashboard%2Fseo%2Fportfolio");
 if(!hasEffectivePermission(access,"view_reports"))redirect("/dashboard/seo/portfolio");
 const {siteId}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(siteId))notFound();
 const portfolio=await listSeoManagedSites();
 const site=portfolio.kind==="ready"?portfolio.sites.find(s=>s.id===siteId):null;
 if(!site)notFound();
 const canManage=hasEffectivePermission(access,"manage_integrations");
 const messages=await searchParams;
 const historyOffsetText=messages.historyOffset??"0";
 const historyOffset=/^(0|[1-9][0-9]{0,2})$/.test(historyOffsetText)&&Number(historyOffsetText)<=100?Number(historyOffsetText):0;
 const [report,opportunities,prospects,verification,briefs,auditHistory]=await Promise.all([
  getSeoEvidenceSummary(siteId),getSeoOpportunities(siteId),getSeoProspects(siteId),
  canManage?getSeoDomainVerification(siteId):Promise.resolve(null),getSeoContentBriefs(siteId),getSeoAuditHistorySnapshots(siteId,historyOffset)
 ]);
 const prospectResult=messages.prospect;
 const verificationResult=messages.verification;
 const briefResult=messages.brief;
 return <main className="space-y-5">
  <Link href="/dashboard/seo/portfolio" className="text-sm font-semibold text-blue-700 hover:underline">{say("← Sites en SEO géré · ← Managed SEO sites")}</Link>
  <header className="rounded-2xl bg-gradient-to-r from-[#060D1F] to-[#145CCB] p-6 text-white">
   <p className="text-xs uppercase tracking-wider text-cyan-200">{say("SEOTAKATAK, espace vérifié · SEOTAKATAK, verified workspace scope")}</p>
   <h1 className="mt-2 text-2xl font-bold">{site.domain}</h1>
   <p className="mt-1 text-sm text-blue-100">{site.niche} · {site.market}</p>
  </header>
  {canManage?<section className="space-y-3 rounded-2xl border bg-white p-5">
    <h2 className="text-lg font-bold text-slate-950">{say("Vérifier la propriété du domaine (DNS TXT) · Verify domain ownership (DNS TXT)")}</h2>
    <p className="text-sm text-slate-600">{say("L’inscription seule ne prouve pas la propriété. Seul un gestionnaire client TAKATAK peut lancer ou terminer cette vérification indépendante. Rien n’est publié ni modifié automatiquement sur le site. · Registration alone is not proof of ownership. Only a TAKATAK client manager may start or complete this independent verification. No publishing or site changes occur automatically.")}</p>
    {verificationResult?<p role="status" className={"rounded-xl p-3 text-sm "+(["verified","challenge_created"].includes(verificationResult)?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-900")}>
      {verificationResult==="verified"?say("Propriété du domaine confirmée par le DNS en direct. · Domain ownership confirmed from live DNS."):
       verificationResult==="challenge_created"?say("Un nouvel enregistrement TXT de vérification a été créé. Publiez-le chez votre fournisseur DNS avant de vérifier. · A new TXT challenge has been generated. Publish it at your DNS provider before checking."):
       verificationResult==="unauthorized"?say("Cet espace ne peut pas gérer la vérification du domaine. · This workspace cannot manage domain verification."):
       verificationResult==="unconfigured"?say("SEOTAKATAK n’est pas configuré pour la vérification DNS de propriété. · SEOTAKATAK is not configured for DNS ownership verification."):
       say("La propriété n’est pas encore vérifiée. Assurez-vous que l’enregistrement TXT s’est propagé, ou réessayez plus tard. · Ownership is not verified yet. Confirm the TXT record has propagated, or try again later.")}
    </p>:null}
    {verification?.kind==="ready"?<>
      <p className={"text-sm font-semibold "+(verification.verification.verified?"text-emerald-700":"text-amber-700")}>
        {verification.verification.verified?say("Domaine vérifié · Verified domain"):say("Domaine non vérifié · Unverified domain")}
        {verification.verification.verifiedAt?" · "+verification.verification.verifiedAt:""}
      </p>
      {verification.verification.challenge&&!verification.verification.verified?<div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <p className="text-xs font-semibold uppercase text-blue-900">{say("Créez cet enregistrement DNS TXT · Create this DNS TXT record")}</p>
        <dl className="space-y-2 text-sm">
          <div><dt className="text-xs text-blue-800">{say("Hôte / nom · Host / name")}</dt><dd className="break-all font-mono text-blue-950">{verification.verification.challenge.recordName}</dd></div>
          <div><dt className="text-xs text-blue-800">{say("Valeur de l’enregistrement TXT · TXT record value")}</dt><dd className="break-all font-mono text-blue-950">{verification.verification.challenge.recordValue}</dd></div>
        </dl>
        <p className="text-xs text-blue-900">{say("Les vérifications expirent après sept jours. En créer une nouvelle annule la précédente. La propagation DNS peut prendre du temps. · Challenges expire after seven days. Creating another challenge invalidates the previous one. DNS propagation may take time.")}</p>
      </div>:null}
      <div className="flex flex-wrap gap-2">
        <form action={changeSeoDomainVerification}>
          <input type="hidden" name="siteId" value={site.id}/>
          <input type="hidden" name="action" value="start"/>
          <button type="submit" className="rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-50">{verification.verification.challenge?say("Remplacer la vérification TXT · Replace TXT challenge"):say("Créer la vérification DNS TXT · Generate DNS TXT challenge")}</button>
        </form>
        {verification.verification.challenge&&!verification.verification.verified?<form action={changeSeoDomainVerification}>
          <input type="hidden" name="siteId" value={site.id}/>
          <input type="hidden" name="action" value="check"/>
          <button type="submit" className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">{say("Vérifier l’enregistrement DNS publié · Verify published DNS record")}</button>
        </form>:null}
      </div>
    </>:<p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{say("La vérification de propriété des domaines arrive avec le service SEO et sa migration de base de données approuvée. · Domain ownership checks are unavailable until the SEO service and approved database migration are deployed.")}</p>}
  </section>:null}
  {report.kind!=="ready"?<p role="status" className="rounded-xl border bg-amber-50 p-4 text-sm text-amber-900">{say("Le service de rapports SEOTAKATAK est injoignable pour cet espace. Aucune mesure n’a été inventée. · The SEOTAKATAK reporting service is not available for this workspace. No metrics have been invented.")}</p>:<section className="space-y-4">
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {[
     {name:say("Mots-clés de l’échantillon · Keywords sampled"),value:report.summary.opportunitiesSampled},
     {name:say("Clics de l’échantillon · Clicks in sample"),value:report.summary.clicksInSample},
     {name:say("Prospects de liens de l’échantillon · Backlink prospects sampled"),value:report.summary.prospectsSampled},
     {name:say("Plans de contenu de l’échantillon · Content briefs sampled"),value:report.summary.briefsSampled}
    ].map(item=><div key={item.name} className="rounded-2xl border bg-white p-5"><p className="text-xs text-slate-500">{item.name}</p><p className="mt-2 text-2xl font-bold text-slate-950">{item.value.toLocaleString(say("fr-CA · en-CA"))}</p></div>)}
   </div>
   <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
    <p className="font-semibold">{say("Preuves et limites · Evidence and limitations")}</p>
    <p className="mt-1">{report.summary.note}</p>
    <p className="mt-1">{say(`Source : ${report.summary.source}. Aucun classement actuel, aucun total complet et aucune citation IA ne sont affirmés. Liens entrants vérifiés : fournisseur non branché. · Source: ${report.summary.source}. No current search rankings, complete totals or AI citations are claimed. Verified backlinks: provider not connected.`)}</p>
   </div>
   {opportunities.kind==="ready"&&opportunities.rows.length>0?<section className="overflow-hidden rounded-2xl border bg-white">
    <header className="border-b bg-slate-50 p-4"><h2 className="font-semibold text-slate-900">{say("Meilleures occasions de requêtes — importation actuelle · Top query opportunities — current import")}</h2><p className="mt-1 text-xs text-slate-600">{say("Jusqu’à 50 requêtes importées de Search Console. La priorité est une estimation de TAKATAK ; les positions et les clics viennent de l’importation. · Up to 50 imported Search Console queries. Priority is a TAKATAK heuristic; positions and clicks come from the import.")}</p></header>
    <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs">
      <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">{say("Requête · Query")}</th><th className="p-3 text-right">{say("Clics · Clicks")}</th><th className="p-3 text-right">{say("Impressions")}</th><th className="p-3 text-right">{say("Position")}</th><th className="p-3 text-right">{say("Priorité · Priority")}</th></tr></thead>
      <tbody className="divide-y divide-slate-100">{opportunities.rows.map((item,index)=><tr key={item.keyword+"-"+index}>
        <td className="p-3 font-medium text-slate-900">{item.keyword}</td><td className="p-3 text-right">{item.clicks.toLocaleString(say("fr-CA · en-CA"))}</td><td className="p-3 text-right">{item.impressions.toLocaleString(say("fr-CA · en-CA"))}</td><td className="p-3 text-right">{Number.isFinite(item.position)?item.position.toFixed(1):"—"}</td><td className="p-3 text-right">{item.priority}/100</td>
      </tr>)}</tbody>
    </table></div>
   </section>:<p className="rounded-xl border bg-white p-4 text-sm text-slate-500">{say("Aucune requête importée pour ce site client. Liez une propriété Search Console qui vous appartient et utilisez le bouton d’importation du portfolio. · No imported queries available for this client site yet. Link an owned Search Console property and use the import button in the portfolio.")}</p>}

   <div className="flex flex-wrap items-center gap-3">
    <Link href={"/api/seo/sites/"+site.id+"/opportunities.csv"} className="inline-flex rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800">{say("Télécharger l’échantillon de mots-clés (CSV) → · Download keyword sample (CSV) →")}</Link>
    <Link href={"/api/seo/sites/"+site.id+"/snapshot.json"} className="inline-flex rounded-xl border border-blue-300 px-5 py-3 text-sm font-semibold text-blue-800 hover:bg-blue-50">{say("Exporter les données SEO du site (JSON) → · Export site SEO data (JSON) →")}</Link>
   </div>
   <p className="text-xs text-slate-500">{say("Les instantanés JSON couvrent jusqu’à 200 fiches par collection et indiquent quand la limite peut en omettre. Ils excluent les secrets DNS et les identifiants des réviseurs. Les données du compte TAKATAK ne sont pas exportées. · JSON snapshots cover up to 200 records per collection and indicate when the limit may omit data. They exclude DNS secrets and reviewer profile IDs. This does not export TAKATAK account data.")}</p>
  </section>}

   <section className="space-y-3 rounded-2xl border bg-white p-5">
    <div>
     <h2 className="text-lg font-bold text-slate-950">{say("Historique des audits — instantanés CSV · Audit history — snapshot CSV")}</h2>
     <p className="mt-1 text-sm text-slate-600">{say("Téléchargez un rapport CSV provenant d’un instantané immuable déjà enregistré. Ce lien ne lance aucun nouveau crawl et ne publie aucune donnée. · Download a CSV report from an immutable snapshot already stored. This link does not start a new crawl or publish any data.")}</p>
    </div>
    {auditHistory.kind==="ready"?auditHistory.page.snapshots.length===0?
     <p className="text-sm text-slate-500">{say("Aucun instantané actif n’est enregistré pour ce site. Une politique de rétention approuvée et un audit capturé sont nécessaires avant tout téléchargement. · No active snapshot is stored for this site. An approved retention policy and a captured audit are required before download.")}</p>:
     <div className="space-y-2">
      {auditHistory.page.snapshots.map(snapshot=><div key={snapshot.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
       <div>
        <p className="text-sm font-semibold text-slate-900">{say("Capturé · Captured")}: {snapshot.capturedAt}</p>
        <p className="text-xs text-slate-500">{say("Expire · Expires")}: {snapshot.expiresAt}</p>
       </div>
       <Link href={"/api/seo/sites/"+site.id+"/audit/history/"+snapshot.id+"/export"} className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">{say("Télécharger CSV · Download CSV")}</Link>
      </div>)}
      <div className="flex flex-wrap gap-3 pt-2">
       {auditHistory.page.offset>0?<Link href={"/dashboard/seo/portfolio/"+siteId} className="text-sm font-semibold text-blue-700 hover:underline">{say("Instantanés plus récents · Newer snapshots")}</Link>:null}
       {auditHistory.page.hasMore&&auditHistory.page.nextOffset!==null?<Link href={"/dashboard/seo/portfolio/"+siteId+"?historyOffset="+auditHistory.page.nextOffset} className="text-sm font-semibold text-blue-700 hover:underline">{say("Instantanés précédents · Older snapshots")}</Link>:null}
      </div>
     </div>:
     <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{say("Historique non disponible : le service, la propriété DNS vérifiée, la migration et la politique de rétention doivent être configurés et approuvés. Aucun export n’a été simulé. · History unavailable: the service, verified DNS ownership, migration and retention policy must be configured and approved. No export was simulated.")}</p>}
   </section>

  <section className="space-y-3 rounded-2xl border bg-white p-5">
    <h2 className="text-lg font-bold text-slate-950">{say("Plans de contenu SEO originaux · Original SEO content briefs")}</h2>
    <p className="text-sm text-slate-600">{say("Créez des plans éditoriaux pour la vraie niche et le vrai public du site. Un gestionnaire client peut approuver ou refuser un brouillon après relecture humaine. L’approbation ne publie jamais d’article et ne crée rien dans le CMS. · Create editorial briefs for the site’s actual niche and audience. A client manager can approve or reject a draft after human review. Approval never publishes an article or creates a CMS record.")}</p>
    {briefResult?<p role="status" className={"rounded-xl p-3 text-sm "+(["created","reviewed"].includes(briefResult)?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-900")}>
      {briefResult==="created"?say("Plan de contenu enregistré en brouillon. · Content brief saved as a draft."):briefResult==="reviewed"?say("Décision éditoriale enregistrée. Aucun contenu n’a été publié. · Editorial decision saved. No content was published."):
       briefResult==="invalid"?say("Indiquez un mot-clé valide et un angle éditorial détaillé. · Provide a valid keyword and a detailed editorial angle."):
       briefResult==="unauthorized"?say("Vous ne pouvez pas créer de plans dans cet espace. · You cannot create briefs in this workspace."):
       say("Le service SEO n’a pas confirmé votre plan. Réessayez plus tard. · The SEO service has not confirmed your brief. Please retry later.")}
    </p>:null}
    {briefs.kind==="ready"?<>
      {briefs.rows.length===0?<p className="text-sm text-slate-500">{say("Aucun plan de contenu pour ce site pour l’instant. · No content briefs exist for this website yet.")}</p>:<div className="grid gap-3 md:grid-cols-2">
        {briefs.rows.map(item=><article key={item.id} className="rounded-xl border border-slate-200 p-4">
          <p className="font-semibold text-slate-900">{item.keyword}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{item.angle}</p>
          <p className="mt-2 text-xs font-medium text-slate-500">{item.status==="draft"?say("Brouillon seulement — non publié · Draft only — not published"):item.status==="approved"?say("Approuvé pour la planification éditoriale — non publié · Approved for editorial planning — not published"):say("Refusé — non publié · Rejected — not published")}</p>
          {item.review_note?<p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{say("Review:")}{" "}{item.review_note}</p>:null}
          {canManage&&item.status==="draft"?<form action={reviewSeoContentBrief} className="mt-3 space-y-2 border-t pt-3">
            <input type="hidden" name="siteId" value={siteId}/>
            <input type="hidden" name="briefId" value={item.id}/>
            <label className="block text-xs font-semibold text-slate-700">{say("Décision de la relecture humaine · Human review decision")}
              <select name="status" defaultValue="approved" className="mt-1 w-full rounded-lg border p-2 text-xs">
                <option value="approved">{say("Approuver le plan éditorial · Approve editorial plan")}</option>
                <option value="rejected">{say("Refuser et demander des changements · Reject and request changes")}</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-slate-700">{say("Note de relecture (au moins 10 caractères en cas de refus) · Review note (at least 10 characters if rejecting)")}
              <textarea name="note" maxLength={500} rows={2} className="mt-1 w-full rounded-lg border p-2 text-xs"/>
            </label>
            <p className="text-xs text-amber-800">{say("La décision est définitive. Elle ne publie ni ne diffuse aucun article. · The decision is final. It will not publish or distribute any article.")}</p>
            <button type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">{say("Enregistrer la décision de révision · Save review decision")}</button>
          </form>:null}
        </article>)}
      </div>}
      {canManage?<form action={createSeoContentBrief} className="grid gap-3 border-t pt-4 sm:grid-cols-2">
        <input type="hidden" name="siteId" value={siteId}/>
        <label className="text-xs font-semibold text-slate-700">{say("Sujet ou mot-clé visé · Topic or target keyword")}
          <input name="keyword" required minLength={2} maxLength={160} className="mt-1 w-full rounded-xl border p-3 text-sm" placeholder={say("Meilleurs services locaux à Montréal · Best local services in Montreal")}/>
        </label>
        <label className="text-xs font-semibold text-slate-700 sm:col-span-2">{say("Angle éditorial original · Original editorial angle")}
          <textarea name="angle" required minLength={10} maxLength={500} rows={3} className="mt-1 w-full rounded-xl border p-3 text-sm" placeholder={say("Qui est le lecteur ? Quels faits vécus et quelles sources indépendantes l’article doit-il inclure ? · Who is the reader? What first-hand facts and independent sources should this article include?")}/>
        </label>
        <button type="submit" className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white sm:col-span-2">{say("Enregistrer le plan de contenu en brouillon · Save content brief as draft")}</button>
      </form>:null}
    </>:<p className="text-sm text-amber-700">{say("L’équipe TAKATAK prépare les plans de contenu de ce site sur demande. · Content briefs for this site are prepared by the TAKATAK team on request.")}</p>}
  </section>

  <section className="space-y-3 rounded-2xl border bg-white p-5">
    <div>
      <h2 className="text-lg font-bold text-slate-950">{say("Prospects de liens éditoriaux · Editorial backlink prospects")}</h2>
      {prospectResult?<p role="status" className={"mt-2 rounded-xl p-3 text-sm "+(["created","updated"].includes(prospectResult)?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-900")}>{prospectResult==="created"?say("Occasion éditoriale enregistrée. · Editorial opportunity recorded."):prospectResult==="updated"?say("Statut du prospect enregistré. · Prospect status saved."):prospectResult==="invalid"?say("Vérifiez l’adresse de la publication, la description et le statut choisi. · Check the publication URL, description and selected status."):prospectResult==="unauthorized"?say("Votre rôle dans l’espace ne permet pas de modifier ces prospects. · Your workspace role cannot modify these prospects."):say("Le service de liens entrants n’a pas confirmé votre changement. Réessayez plus tard. · The backlink service did not confirm your change. Retry later.")}</p>:null}
      <p className="mt-1 text-sm text-slate-600">{say("Suivez les publications externes pertinentes et vos démarches éditoriales. Un prospect n’est pas un lien entrant vérifié ; aucun courriel n’est envoyé automatiquement. · Track relevant external publications and editorial outreach. A prospect is not a verified earned backlink; no emails are sent automatically.")}</p>
    </div>
    {prospects.kind==="ready"?<div className="space-y-3">
      {prospects.rows.length===0?<p className="text-sm text-slate-500">{say("Aucun prospect de lien entrant enregistré pour ce site. · No backlink prospects recorded for this website.")}</p>:<div className="grid gap-3 md:grid-cols-2">{prospects.rows.map(item=><div key={item.id} className="rounded-xl border border-slate-200 p-4">
       <p className="font-semibold text-slate-900">{item.publication}</p>
       <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-xs text-blue-700 underline">{item.url}</a>
       <p className="mt-2 text-sm text-slate-600">{item.relevance}</p>
       <p className="mt-2 text-xs text-slate-500">{say(`Statut : ${PROSPECT_STATUS_FR[item.status] ?? item.status}, non vérifié de façon indépendante · Status: ${item.status}, not independently verified`)}</p>
       {canManage?<form action={changeBacklinkProspectStatus} className="mt-3 flex flex-wrap gap-2">
         <input type="hidden" name="siteId" value={siteId}/>
         <input type="hidden" name="prospectId" value={item.id}/>
         <label htmlFor={"prospect-status-"+item.id} className="sr-only">{say("Statut du prospect · Prospect status")}</label>
         <select id={"prospect-status-"+item.id} name="status" defaultValue={item.status} className="rounded-lg border px-2 py-2 text-xs">
           <option value="identified">{say("Identifié · Identified")}</option><option value="researching">{say("En recherche · Researching")}</option>
           <option value="contacted">{say("Contacté à la main · Contacted manually")}</option><option value="declined">{say("Refusé · Declined")}</option>
         </select>
         <button type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">{say("Enregistrer le statut · Save status")}</button>
       </form>:null}
      </div>)}</div>}
    </div>:<p className="text-sm text-amber-700">{say("Le service de prospects de liens entrants est injoignable. Aucun résultat n’est simulé. · Backlink prospect service not available. No results are simulated.")}</p>}
    {canManage&&prospects.kind==="ready"?<form action={createBacklinkProspect} className="grid gap-3 border-t pt-4 sm:grid-cols-2">
      <input type="hidden" name="siteId" value={siteId}/>
      <label className="text-xs font-semibold text-slate-700">{say("Nom de la publication · Publication name")}<input name="publication" required minLength={2} maxLength={150} className="mt-1 w-full rounded-lg border p-3 text-sm" placeholder={say("Éditeur pertinent du secteur · Relevant industry publisher")}/></label>
      <label className="text-xs font-semibold text-slate-700">{say("Page HTTPS publique · Public HTTPS page")}<input name="url" required type="url" maxLength={512} className="mt-1 w-full rounded-lg border p-3 text-sm" placeholder="https://publisher.example/article"/></label>
      <label className="text-xs font-semibold text-slate-700 sm:col-span-2">{say("Pourquoi est-ce pertinent ? · Why is this relevant?")}<textarea name="relevance" required minLength={10} maxLength={500} rows={3} className="mt-1 w-full rounded-lg border p-3 text-sm" placeholder={say("Expliquez la niche et le lien éditorial. · Explain the niche and editorial connection.")}/></label>
      <button type="submit" className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white sm:col-span-2">{say("Ajouter une occasion éditoriale · Add editorial opportunity")}</button>
    </form>:null}
  </section>
 </main>;
}
