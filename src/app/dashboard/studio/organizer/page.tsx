import Link from "next/link";
import { OrganizerSettingsPanel } from "@/components/studio/organizer-settings-panel";
import { OrganizerFilingInbox } from "@/components/studio/organizer-filing-inbox";
import { hasOrganizerEntitlement } from "@/lib/ai-file-organizer/studio-existing-records";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Studio — Classement de fichiers IA · Studio — AI File Organizer"), robots: { index: false, follow: false } };
}

export default async function StudioOrganizerPage() {
  const say = await accountSay();
  const access = await requireWorkspacePermission(
    "manage_settings", "/dashboard/studio/organizer",
  );
  const entitled = await hasOrganizerEntitlement(access.activeClientId);
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <Link href="/dashboard/studio" className="text-sm font-semibold text-blue-700 hover:underline">
        {say("← TAKATAKSTUDIO")}
      </Link>
      {entitled ? (
        <OrganizerSettingsPanel />
      ) : (
        <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h1 className="text-2xl font-bold text-slate-900">{say("AI File Organizer")}</h1>
          <p className="mt-3 text-slate-700">
            {say("Cet espace n’a pas de projet pilote de l’Organisateur activé. Les brouillons et fichiers du Studio restent accessibles par leurs outils habituels. Aucun traitement par IA ni frais d’organisateur n’ont été activés. · This workspace does not have an enabled Organizer pilot. Existing Studio drafts and files remain accessible through their normal tools. No AI processing or organizer charges have been enabled.")}
          </p>
        </section>
        {process.env.TAKATAK_AI_FILE_ORGANIZER_ENABLED === "true" && (
          <OrganizerFilingInbox
            language="en" projects={[]} outputs={[]} allowedDestinationIds={[]}
            canPropose={false} historyOnly
          />
        )}
        </div>
      )}
    </main>
  );
}
