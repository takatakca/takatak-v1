import { Star, ShieldCheck, ClipboardList, Lock, ExternalLink } from "lucide-react";
import { AccountText } from "@/components/dashboard/account-text";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { accountSay } from "@/lib/dashboard/account-language";
export const dynamic="force-dynamic";

export default async function Beh4viorDashboardPage(){
  const say = await accountSay();
  const raw=process.env.TAKATAK_BEH4VIOR_URL || "";
  let appUrl:string | null=null;
  try{
    const url=new URL(raw);
    if(url.protocol==="https:" || process.env.NODE_ENV!=="production" && ["localhost","127.0.0.1"].includes(url.hostname)){
      appUrl=url.origin;
    }
  }catch{}
  return <div className="space-y-6">
    <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 p-7 text-white">
      <div className="mb-4 flex items-center gap-3"><Star className="h-9 w-9 text-sky-300"/><span className="text-xs font-bold uppercase tracking-widest text-blue-200">{say("GROUPE TAKATAK / FAMILY")}</span></div>
      <h1 className="text-3xl font-bold">BEH4VIOR</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100"><AccountText text="Transformez la feuille que votre enfant rapporte de l’école en cinq bonnes actions pour demain, chacune vaut 20 %. En test privé. · Turn the sheet your child brings home from school into five good things for tomorrow. Each one is worth 20%. In private testing." /></p>
      {appUrl?<a className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 font-semibold text-white hover:bg-blue-400" href={appUrl+"/auth/start"}><AccountText text="Ouvrir BEH4VIOR · Open BEH4VIOR" /> <ExternalLink className="h-4 w-4"/></a>:<div className="mt-4 rounded-lg border border-amber-400/50 bg-amber-950/40 px-4 py-3 text-sm"><AccountText text="BEH4VIOR n’est pas encore branché à son domaine ; aucune connexion directe n’est active ici pour l’instant. · BEH4VIOR has not been connected to its deployment domain. No login bridge is active here yet." /></div>}
    </div>
    <section className="grid gap-4 md:grid-cols-3">
      <Card><CardHeader title={<AccountText text="La feuille de l’école · The school sheet" />} subtitle={<AccountText text="Les visages de chaque moment de la journée · Faces for each part of the day" />} /><CardBody><ClipboardList className="mb-3 h-7 w-7 text-blue-600"/><p className="text-sm text-slate-600"><AccountText text="Recopiez les visages de la feuille. Les cinq actions du lendemain partent d’abord des moments difficiles. · Copy the faces from the sheet. The next day’s five are built from the hard moments first." /></p></CardBody></Card>
      <Card><CardHeader title={<AccountText text="Une seule identité sécurisée · One secure identity" />} subtitle={<AccountText text="Gérée par TAKATAK-V1 · Managed by TAKATAK-V1" />} /><CardBody><ShieldCheck className="mb-3 h-7 w-7 text-blue-600"/><p className="text-sm text-slate-600"><AccountText text="Vous vous connectez ici. BEH4VIOR ne reçoit qu’un accès de courte durée pour votre compte. · You sign in here. BEH4VIOR receives only short-lived access context for your account." /></p></CardBody></Card>
      <Card><CardHeader title={<AccountText text="Les données de votre enfant restent là-bas · Your child’s data stays there" />} subtitle={<AccountText text="Jamais gardées dans ce tableau de bord · Never stored in this dashboard" />} /><CardBody><Lock className="mb-3 h-7 w-7 text-blue-600"/><p className="text-sm text-slate-600"><AccountText text="Les noms, les fiches et les résultats restent dans BEH4VIOR, visibles seulement par votre compte. · Names, sheets and scores are kept in BEH4VIOR, visible only to your account." /></p></CardBody></Card>
    </section>
  </div>;
}
