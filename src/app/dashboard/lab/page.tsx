import { Card, CardBody } from "@/components/ui/card";
import { resolveLabOrigin } from "@/lib/lab/config";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

/**
 * Lab: the client's AI workspace (Open WebUI) opened inside the dashboard, so
 * they work without leaving it. The Lab keeps its own sign-in until single
 * sign-on is configured on the Lab server; the new-tab link is the fallback
 * when a browser or the Lab server refuses to show it inside a frame.
 */
export default async function LabPage() {
  const say = await accountSay();
  await requireWorkspacePermission("create_content", "/dashboard/lab");
  const origin = resolveLabOrigin();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Lab</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            {say("Votre espace de travail IA : discutez avec les moteurs, préparez vos textes et vos analyses, sans quitter TAKATAK. · Your AI workspace: chat with the engines and prepare your copy and analyses without leaving TAKATAK.")}
          </p>
        </div>
        <a
          href={origin}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-indigo-300"
        >
          {say("Ouvrir dans un onglet · Open in a tab")} ↗
        </a>
      </div>
      <Card>
        <CardBody className="p-0">
          <iframe
            title="TAKATAK Lab"
            src={origin}
            className="h-[78vh] min-h-[560px] w-full rounded-xl border-0"
            allow="clipboard-read; clipboard-write; microphone"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </CardBody>
      </Card>
      <p className="text-xs text-slate-500">
        {say("Si la fenêtre reste vide, votre navigateur ou le serveur du Lab bloque l’affichage intégré : utilisez « Ouvrir dans un onglet ». · If the window stays blank, your browser or the Lab server blocks embedding: use “Open in a tab”.")}
      </p>
    </div>
  );
}
