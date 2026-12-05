"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { SEO_CATEGORIES, SEO_FREE_TOOLS, type SeoTool, type SeoToolCategory } from "@/lib/seo/free-tools-catalog";
import { scanFreeSeoTool, inspectGoogleIndexForWorkspace, type LiveSeoResult, type GoogleIndexToolResult } from "./actions";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import { SEO_CATEGORY_FR, SEO_TOOL_FR } from "@/lib/seo/free-tools-fr";
import { frenchAuditText } from "@/lib/seo/site-audit-fr";

type Group = SeoToolCategory | "All";
function origin(input:string) {
  try {const u=new URL(/^https?:\/\//i.test(input)?input:"https://"+input);return ["http:","https:"].includes(u.protocol)&&u.hostname.includes(".")&&!u.username&&!u.password?u.origin:null;}catch{return null;}
}
function generate(id:string,url:string,title:string,description:string,blockAi:boolean,kind:string) {
  const site=origin(url);
  if(id==="robots-generator")return site?"User-agent: *\nAllow: /\n\nSitemap: "+site+"/sitemap.xml\n"+(blockAi?"\n# Optional AI crawler controls\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: ClaudeBot\nDisallow: /\n\nUser-agent: PerplexityBot\nDisallow: /\n":""):"Enter a valid public domain first.";
  if(id==="llms-generator")return site?"# "+(title||new URL(site).hostname)+"\n\n> "+(description||"Add an accurate overview of your website")+"\n\n## Main pages\n\n- [Home]("+site+"/)\n- [About]("+site+"/about)\n\nReview links for accuracy before publishing.":"Enter a valid public domain first.";
  if(id==="schema-generator")return site?JSON.stringify({"@context":"https://schema.org","@type":kind,"name":title||new URL(site).hostname,"url":site+"/",...(description?{description}:{})},null,2):"Enter a valid public domain first.";
  return "";
}
function density(value:string){
 const words=(value.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu)??[]).slice(0,12000);
 const counts=new Map<string,number>();
 for(let n=1;n<=4;n++)for(let i=0;i+n<=words.length;i++){
   const phrase=words.slice(i,i+n).join(" ");if(phrase.length<3)continue;
   counts.set(phrase,(counts.get(phrase)??0)+1);
 }
 return {total:words.length,top:[...counts].filter(([,count])=>count>=2).sort((a,b)=>b[1]-a[1]).slice(0,16)};
}
function pretty(key:string){return key.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase());}
// Scan results in French: fact names, fixed values and the scan messages.
const FACT_FR:Record<string,string>={title:"Titre",titleLength:"Longueur du titre",description:"Description",descriptionLength:"Longueur de la description",language:"Langue",robotsMeta:"Balise meta robots",jsonLdBlocks:"Blocs JSON-LD",ogTitle:"Titre Open Graph",ogDescription:"Description Open Graph",ogImage:"Image Open Graph",twitterCard:"Carte Twitter",canonical:"Adresse canonique",canonicalStatus:"Statut canonique",h1:"Titres H1",h1Count:"Nombre de H1",totalWords:"Nombre de mots",approximateSampleWords:"Mots de l’échantillon (approx.)",technicalSeoScore:"Note SEO technique",checksPassed:"Vérifications réussies",checksNeedingAttention:"Points à revoir",note:"Note",format:"Format",sampledUrls:"Adresses échantillonnées",crossDomainCount:"Adresses d’autres domaines",crossDomainExamples:"Exemples d’autres domaines",truncatedSample:"Échantillon tronqué",sitemaps:"Plans du site",directives:"Directives",lines:"Lignes",status:"Statut"};
const VALUE_FR:Record<string,string>={"Missing":"Absente","Matches this page":"Correspond à cette page","Points to another page":"Pointe vers une autre page","Points to another domain":"Pointe vers un autre domaine","Invalid canonical URL":"Adresse canonique invalide","Unrecognized XML":"XML non reconnu","Technical readiness only; AI assistant indexing and citation ranking are not measured.":"Préparation technique seulement ; l’indexation et les citations par les assistants IA ne sont pas mesurées."};
const ERROR_FR:Record<string,string>={"Sign in to an authorized TAKATAK client workspace.":"Connectez-vous à un espace client TAKATAK autorisé.","This tool does not support live scanning.":"Cet outil ne fait pas d’analyse en direct.","Enter a valid public website URL.":"Entrez l’adresse publique valide d’un site.","Enter a public http/https URL.":"Entrez une adresse publique http ou https.","Could not fetch this public URL (or it failed safety checks).":"Impossible de lire cette adresse publique (ou elle n’a pas passé les contrôles de sécurité).","An authorized TAKATAK client workspace with reporting access is required.":"Un espace client TAKATAK autorisé, avec l’accès aux rapports, est requis.","Enter a valid URL.":"Entrez une adresse valide.","This URL is not linked to a verified Search Console property in your current TAKATAK workspace.":"Cette adresse n’est liée à aucune propriété Search Console vérifiée dans votre espace TAKATAK actuel.","Search Console could not be reached for this workspace.":"Search Console est injoignable pour cet espace."};
export function SeoFreeToolsClient(){
  const fr = useDashboardLanguage() === "fr";
 const [group,setGroup]=useState<Group>("All");
 const [id,setId]=useState("geo-audit");
 const [url,setUrl]=useState("");
 const [title,setTitle]=useState("");
 const [description,setDescription]=useState("");
 const [content,setContent]=useState("");
 const [blockAi,setBlockAi]=useState(false);
 const [kind,setKind]=useState("Organization");
 const [report,setReport]=useState<LiveSeoResult|null>(null);
 const [googleReport,setGoogleReport]=useState<GoogleIndexToolResult|null>(null);
 const [busy,setBusy]=useState(false);
 const [copyLabel,setCopyLabel]=useState<"copy"|"copied"|"unavailable">("copy");
 // Tool names, categories and descriptions in the account's language (French from the public catalog).
 const name=(t:SeoTool)=>fr?SEO_TOOL_FR[t.id]?.title??t.title:t.title;
 const about=(t:SeoTool)=>fr?SEO_TOOL_FR[t.id]?.description??t.description:t.description;
 const cat=(c:SeoToolCategory)=>fr?SEO_CATEGORY_FR[c]??c:c;
 const COPY_LABEL={copy:fr?"Copier":"Copy",copied:fr?"Copié":"Copied",unavailable:fr?"Copie impossible":"Copy unavailable"};
 const tool=SEO_FREE_TOOLS.find(t=>t.id===id)??SEO_FREE_TOOLS[0];
 const matches=SEO_FREE_TOOLS.filter(t=>group==="All"||t.category===group);
 const draft=useMemo(()=>generate(id,url,title,description,blockAi,kind),[id,url,title,description,blockAi,kind]);
 const frequencies=useMemo(()=>density(content),[content]);
 const choose=(selected:SeoTool)=>{setId(selected.id);setReport(null);setGoogleReport(null);setCopyLabel("copy");};
 const scan=async()=>{
   if(busy||!url.trim())return;setBusy(true);setReport(null);
   try{setReport(await scanFreeSeoTool({url,toolId:id}));}
   catch{setReport({ok:false,error:fr?"Impossible d’analyser la page pour le moment.":"Unable to scan the page right now."});}
   finally{setBusy(false);}
 };
 return <div className="space-y-6">
   <div role="group" aria-label={fr?"Filtrer les outils gratuits":"Filter free tools"} className="flex flex-wrap gap-2">
    {(["All",...SEO_CATEGORIES] as Group[]).map(c=><button key={c} type="button" onClick={()=>setGroup(c)} aria-pressed={group===c} className={"rounded-full border px-3 py-2 text-xs font-semibold "+(group===c?"border-blue-700 bg-blue-700 text-white":"border-slate-200 bg-white text-slate-700 hover:border-blue-400")}>{c==="All"?(fr?"Tous les outils":"All tools"):cat(c)}</button>)}
   </div>
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {matches.map(t=><button key={t.id} type="button" onClick={()=>choose(t)} aria-pressed={id===t.id} className={"rounded-2xl border p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 "+(id===t.id?"border-blue-600 bg-blue-50":"border-slate-200 bg-white hover:border-blue-400")}>
     <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{cat(t.category)}</span><span className={"rounded-full px-2 py-1 text-[10px] font-semibold "+(t.mode==="provider"?"bg-slate-100 text-slate-600":"bg-emerald-50 text-emerald-700")}>{t.mode==="provider"?(fr?"Source de données requise":"Provider required"):(fr?"Gratuit":"Free")}</span></div>
     <h2 className="mt-2 text-sm font-bold text-slate-950">{name(t)}</h2>
     <p className="mt-2 text-xs leading-5 text-slate-600">{about(t)}</p>
    </button>)}
   </div>
   <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg" aria-label={fr?"Outil SEO choisi":"Selected SEO checker"}>
    <header className="border-b bg-slate-50 px-6 py-5"><p className="text-xs font-bold uppercase tracking-wider text-blue-700">{cat(tool.category)}</p><h2 className="mt-1 text-xl font-bold text-slate-950">{name(tool)}</h2><p className="mt-2 text-sm text-slate-600">{about(tool)}</p></header>
    <div className="space-y-4 p-5 sm:p-6">
     {tool.mode==="provider"?<div className="space-y-4">
       <p className="text-sm text-slate-700">{fr ? "Cette fonction demande un fournisseur vérifié ou des preuves enregistrées de recherche par IA. Nous n’inventons jamais d’indexation Google, de citations par l’IA, de nombres de liens entrants ni de classements de concurrents." : "This feature needs a verified provider or recorded AI-search evidence. We never invent Google indexing, AI citations, backlink counts or competitor rankings."}</p>
       {id==="google-index-checker"?<div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
         <p className="text-xs text-blue-950">{fr ? "Si votre espace a un site vérifié branché à Google Search Console, utilisez l’API officielle d’inspection d’URL de Google pour voir ses signaux d’indexation actuels." : "If your workspace has a verified website connected to Google Search Console, use the official Google URL Inspection API to check its current indexing signals."}</p>
         <form onSubmit={e=>{e.preventDefault();if(busy)return;setBusy(true);setGoogleReport(null);void inspectGoogleIndexForWorkspace(url).then(setGoogleReport).catch(()=>setGoogleReport({ok:false,error:fr?"L’inspection Google a échoué.":"Google inspection failed."})).finally(()=>setBusy(false));}} className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="google-index-url" className="sr-only">{fr ? "Adresse à inspecter dans Google" : "URL to inspect in Google"}</label>
          <input id="google-index-url" type="text" inputMode="url" required maxLength={1800} value={url} onChange={e=>setUrl(e.target.value)} className="min-w-0 flex-1 rounded-lg border bg-white p-3 text-sm" placeholder="https://your-verified-domain.ca/page"/>
          <button type="submit" disabled={busy} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy?(fr?"Inspection…":"Inspecting…"):(fr?"Inspecter l’adresse":"Inspect URL")}</button>
         </form>
         {googleReport?.ok===false?<p role="alert" className="text-sm text-rose-700">{fr?ERROR_FR[googleReport.error]??(googleReport.error.startsWith("Google inspection is unavailable")?"L’inspection Google est indisponible pour le moment.":googleReport.error):googleReport.error}</p>:null}
         {googleReport?.ok===true?<div aria-live="polite"><p className="mb-2 break-words text-xs font-semibold text-blue-900">{fr?"Propriété Search Console :":"Search Console property:"} {googleReport.property}</p><dl className="grid gap-2 sm:grid-cols-2">{Object.entries(googleReport.facts).map(([key,value])=><div className="rounded-lg bg-white p-3" key={key}><dt className="text-xs font-semibold text-slate-600">{pretty(key)}</dt><dd className="mt-1 break-words text-sm text-slate-900">{value||"Not supplied by Google"}</dd></div>)}</dl></div>:null}
       </div>:null}
       <Link href={["google-index-checker","missing-keywords","ai-overview-checker"].includes(id)?"/dashboard/seo/keywords":"/dashboard/seo/backlinks"} className="inline-flex rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">{fr?"Voir les connecteurs SEO TAKATAK →":"View TAKATAK SEO connectors →"}</Link>
      </div>:null}
     {tool.mode==="live"?<div className="space-y-4">
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={e=>{e.preventDefault();void scan();}}>
       <label htmlFor="seo-free-url" className="sr-only">{fr ? "Adresse publique du site" : "Public website URL"}</label><input id="seo-free-url" type="text" inputMode="url" value={url} maxLength={1800} onChange={e=>setUrl(e.target.value)} required placeholder="https://example.com" className="min-w-0 flex-1 rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:ring-2 focus:ring-blue-200"/>
       <button type="submit" disabled={busy} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">{busy?(fr?"Vérification…":"Checking…"):(fr?"Lancer la vérification gratuite":"Run free check")}</button>
      </form>
      {report?.ok===false?<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{fr?ERROR_FR[report.error]??frenchAuditText(report.error):report.error}</p>:null}
      {report?.ok===true?<div aria-live="polite" className="space-y-3"><p className="break-all text-xs text-slate-500">HTTP {report.status} · {report.finalUrl} · {new Date(report.inspectedAt).toLocaleString(fr?"fr-CA":"en-CA")}</p><dl className="grid gap-2 sm:grid-cols-2">{Object.entries(report.data).map(([name,value])=><div key={name} className="min-w-0 rounded-xl bg-slate-50 p-3"><dt className="text-[11px] font-semibold uppercase text-slate-500">{fr?FACT_FR[name]??pretty(name):pretty(name)}</dt><dd className="mt-1 break-words text-sm text-slate-900">{Array.isArray(value)?value.join(" · ")||(fr?"Aucun":"None"):typeof value==="boolean"?(value?(fr?"Oui":"Yes"):(fr?"Non":"No")):(fr?VALUE_FR[String(value)]??String(value):String(value))||(fr?"Introuvable":"Not found")}</dd></div>)}</dl><p className="text-xs text-slate-500">{fr ? "Préparation technique seulement, pas une preuve d’indexation Google ni de citation par l’IA. Les résultats du plan de site sont échantillonnés." : "Technical readiness only, not evidence of Google indexing or AI citation. Sitemap results are sampled."}</p></div>:null}
      {["geo-audit","ai-seo-audit"].includes(id)?<Link href="/dashboard/seo" className="text-sm font-semibold text-blue-700 hover:underline">{fr?"Lancer l’audit complet et noté du site →":"Run the full scored website audit →"}</Link>:null}
     </div>:null}
     {tool.mode==="generator"?<div className="space-y-4">
      {id!=="serp-snippet-preview"?<label className="block text-xs font-semibold text-slate-700">{fr ? "Votre domaine public" : "Your public domain"}<input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com" className="mt-2 w-full rounded-xl border p-3 text-sm"/></label>:null}
      {["serp-snippet-preview","llms-generator","schema-generator"].includes(id)?<>
       <label className="block text-xs font-semibold text-slate-700">{fr ? "Titre / nom de l’entreprise" : "Title / business name"}<input maxLength={200} value={title} onChange={e=>setTitle(e.target.value)} className="mt-2 w-full rounded-xl border p-3 text-sm" placeholder={fr?"Le titre de votre page":"Your page title"}/></label>
       <label className="block text-xs font-semibold text-slate-700">{fr ? "Description factuelle" : "Factual description"}<textarea maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border p-3 text-sm" placeholder={fr?"Décrivez la page":"Describe the page"}/></label>
      </>:null}
      {id==="robots-generator"?<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={blockAi} onChange={e=>setBlockAi(e.target.checked)}/> {fr?"Ajouter les directives facultatives qui bloquent les robots d’IA":"Add optional AI crawler blocking directives"}</label>:null}
      {id==="schema-generator"?<label className="block text-xs font-semibold text-slate-700">{fr ? "Type de schéma" : "Schema type"}<select value={kind} onChange={e=>setKind(e.target.value)} className="mt-2 block rounded-xl border px-3 py-2 text-sm"><option>{fr ? "Organisation" : "Organization"}</option><option>WebSite</option></select></label>:null}
      {id === "serp-snippet-preview" ? (
        <div className="space-y-2 rounded-xl border p-4">
          <p className="text-xs text-slate-500">
            {fr ? "Extrait de recherche approximatif (Google peut le réécrire)" : "Approximate search snippet (Google may rewrite)"}
          </p>
          <p className="text-sm text-emerald-700">{origin(url) || "https://example.com"}</p>
          <p className="break-words text-lg text-blue-700">
            {title.slice(0, 65) || (fr ? "Votre titre" : "Your title here")}
          </p>
          <p className="break-words text-sm text-slate-700">
            {description.slice(0, 160) || (fr ? "Ajoutez une description" : "Add a description")}
          </p>
          <p className="text-xs text-slate-500">
            {fr ? `Titre : ${title.length} caractères · description : ${description.length} caractères` : `Title ${title.length} characters · description ${description.length} characters`}
          </p>
          <label className="block text-xs text-slate-600">
            {fr ? "Adresse d’aperçu" : "Preview URL"}
            <input value={url} onChange={(event) => setUrl(event.target.value)} className="mt-2 w-full rounded-xl border p-2 text-sm" />
          </label>
        </div>
      ) : <>
       <textarea aria-label={fr?"Document généré":"Generated document"} readOnly value={draft} rows={10} className="w-full rounded-xl border bg-slate-50 p-4 font-mono text-xs"/>
       <button type="button" onClick={()=>{void navigator.clipboard.writeText(draft).then(()=>setCopyLabel("copied")).catch(()=>setCopyLabel("unavailable"));}} className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">{COPY_LABEL[copyLabel]}</button>
      </>}
      <p className="text-xs text-slate-500">{fr ? "Vérifiez chaque champ et chaque lien avant de publier. llms.txt est facultatif et n’est pas une exigence universelle d’indexation par l’IA." : "Review every field and link before publishing. llms.txt is optional and not a universal AI indexing requirement."}</p>
     </div>:null}
     {tool.mode==="text"?<div className="space-y-3">
      <label htmlFor="seo-text" className="text-sm font-semibold text-slate-700">{fr ? "Coller le contenu" : "Paste content"}</label><textarea id="seo-text" value={content} maxLength={50000} onChange={e=>setContent(e.target.value)} rows={8} className="w-full rounded-xl border p-4 text-sm" placeholder={id==="llms-validator"?"# Website\n\n> Summary\n\n## Important pages\n- [Home](https://example.com/)":(fr?"Collez votre article ou le contenu de la page":"Paste your article or page content")}/>
      {id==="llms-validator"?<div className="space-y-2 rounded-xl border p-4 text-sm"><p>{/^# .+/m.test(content)?(fr?"✓ Titre H1 présent":"✓ H1 present"):(fr?"• Ajoutez un titre #":"• Add a # heading")}</p><p>{/^## .+/m.test(content)?(fr?"✓ Titres de section présents":"✓ Section headings present"):(fr?"• Ajoutez des sections ##":"• Add ## sections")}</p><p>{/\[[^\]]+\]\(https:\/\/[^)]+\)/i.test(content)?(fr?"✓ Lien Markdown HTTPS complet présent":"✓ Absolute HTTPS Markdown link present"):(fr?"• Ajoutez au moins un lien Markdown HTTPS":"• Add at least one Markdown HTTPS link")}</p><p className="text-xs text-slate-500">{fr?"Vérifications Markdown de base seulement ; il n’existe pas de norme llms.txt obligatoire partout.":"Basic Markdown checks only; no universally mandated llms.txt standard."}</p></div>:null}
      {id==="keyword-density-checker"?<div className="space-y-2"><p className="text-xs text-slate-500">{fr?`${frequencies.total} mots · expressions de 1 à 4 mots les plus répétées dans le texte collé`:`${frequencies.total} words · top repeated 1–4 word phrases, based on pasted text`}</p><div className="max-h-64 overflow-auto rounded-xl border"><table className="w-full text-left text-xs"><thead><tr><th className="p-2">Phrase</th><th className="p-2">{fr ? "Nombre" : "Count"}</th><th className="p-2">{fr ? "Occurrences / 100 mots" : "Occurrences / 100 words"}</th></tr></thead><tbody>{frequencies.top.map(([phrase,count])=><tr key={phrase} className="border-t"><td className="p-2">{phrase}</td><td className="p-2">{count}</td><td className="p-2">{frequencies.total?((count/frequencies.total)*100).toFixed(1):"0"}</td></tr>)}</tbody></table></div></div>:null}
     </div>:null}
    </div>
   </section>
   <p className="text-xs text-slate-500">{fr ? "Tous les outils sont dans TAKATAK Auth. La visibilité dans les réponses d’IA et le classement naturel ne sont jamais garantis." : "All tools are inside TAKATAK Auth. AI answer visibility and organic rankings are never guaranteed."}</p>
 </div>;
}
