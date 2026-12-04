import { ModerationQueue } from "@/components/contributions/moderation-queue";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Modération du contenu — TAKATAK · Content moderation — TAKATAK"), robots: { index: false, follow: false } };
}

export default async function ContributionsPage() {
  const say = await accountSay();
  await requireWorkspacePermission("approve_content", "/dashboard/contributions");

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-orange-600">
          {say("TAKATAK Community Content Engine")}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          {say("Modération du contenu · Content moderation")}
        </h1>
        <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600">
          {say("Révisez les modifications proposées par la communauté pour les publications, nouvelles, photos, galeries, arénas, équipes, pages et horaires AHMV. L’abonnement payant change seulement la priorité de révision. Chaque changement accepté reste approuvé par une personne, versionné et vérifiable. · Review community-proposed edits for AHMV posts, news, photos, galleries, arenas, teams, pages and schedules. Paid membership changes review priority only. Every accepted change remains human-approved, versioned and auditable.")}
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{say("Standard")}</p>
          <p className="mt-1 text-xl font-semibold text-slate-950">{say("1–7 days")}</p>
        </div>
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">{say("Membre payant · Paid member")}</p>
          <p className="mt-1 text-xl font-semibold text-orange-950">{say("48 hours")}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{say("Autorité · Authority")}</p>
          <p className="mt-1 text-xl font-semibold text-slate-950">{say("Approbation humaine · Human approval")}</p>
        </div>
      </section>

      <ModerationQueue />
    </div>
  );
}
