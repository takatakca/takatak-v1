import Link from "next/link";

import { AiHeader } from "@/components/ai-studio/ai-header";
import { AiSourceBanner } from "@/components/ai-studio/ai-source-banner";
import { SavedOutputCard } from "@/components/ai-studio/saved-output-card";
import { EmptyState } from "@/components/saas/empty-state";
import { handoffNotice } from "@/lib/ai/handoff";
import { getHandoffTargetOptions, getSavedOutputsData } from "@/lib/ai/ai-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function SavedOutputsPage({
  searchParams,
}: {
  searchParams: Promise<{ handoff?: string | string[] }>;
}) {
  const say = await accountSay();
  const params = await searchParams;
  const raw = Array.isArray(params.handoff) ? params.handoff[0] : params.handoff;
  const notice = handoffNotice(raw);
  const [data, targets] = await Promise.all([getSavedOutputsData(), getHandoffTargetOptions()]);
  const canSend = data.source === "database";

  return (
    <div className="space-y-5">
      <AiHeader
        title={say("Saved Outputs")}
        subtitle={say("Brouillons enregistrés, avec leur origine indiquée : modèle TAKATAK, texte manuel ou brouillon généré par IA. Un envoi crée une publication en attente d'approbation. Rien n'est publié tout seul. · Saved drafts, with their origin shown: TAKATAK template, manual text or AI-generated draft. Sending one creates a post awaiting approval. Nothing is published on its own.")}
        badges={[{ label: "Origine indiquée" }, { label: "Jamais publié tout seul" }]}
        actions={
          <Link href="/dashboard/ai-studio/usage" className="text-sm font-medium text-indigo-700 hover:text-indigo-500">
            {say("Utilisation et coût · Usage and cost")}
          </Link>
        }
      />
      <AiSourceBanner source={data.source} label={data.sourceLabel} />
      {notice ? (
        <p
          className={
            notice.tone === "ok"
              ? "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              : "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          }
        >
          {notice.fr}
          <span className="mt-1 block text-xs opacity-80">{notice.en}</span>
        </p>
      ) : null}
      {data.outputs.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.outputs.map((output) => (
            <SavedOutputCard key={output.id} output={output} canSend={canSend} targets={targets} />
          ))}
        </div>
      ) : (
        <EmptyState title={say("No saved outputs yet")} description={say("Templates and saved content appear here.")} />
      )}
      <p className="text-xs text-slate-400">
        {say("Les brouillons de la base peuvent être envoyés à l’approbation sociale. Les modèles hors base restent locaux. · Database drafts can be sent to social approval. Templates outside the database stay local.")}
      </p>
    </div>
  );
}
