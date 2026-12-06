import { notFound } from "next/navigation";

import { GrowthHeader, HonestyNote } from "@/components/growth/growth-header";
import { ExperimentDraftForm } from "@/components/intelligence/experiment-draft-form";
import { ExperimentStepForm, ExperimentVariantForm } from "@/components/intelligence/experiment-lifecycle-forms";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { requireGrowthAccess } from "@/lib/growth/access";
import { bi } from "@/lib/growth/growth-fr";
import { growthReadsFrench } from "@/lib/growth/language";
import { experimentsManagerEnabled } from "@/lib/intelligence/experiments/flags";
import {
  listExperiments,
  listExperimentSites,
  type ExperimentListItem,
  type ExperimentSiteOption,
} from "@/lib/intelligence/experiments/service";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";

export const dynamic = "force-dynamic";

const GOALS = [
  { key: "lead_submit", label: "Formulaire envoyé · Form submitted" },
  { key: "call_click", label: "Clic pour appeler · Call click" },
  { key: "booking_request", label: "Demande de réservation · Booking request" },
  { key: "purchase", label: "Achat · Purchase" },
  { key: "signup", label: "Inscription · Sign-up" },
];

const STATUS: Record<string, string> = {
  draft: "Brouillon · Draft",
  approved: "Approuvée · Approved",
  running: "En cours · Running",
  paused: "En pause · Paused",
  completed: "Terminée · Completed",
};

// TAKATAK Intelligence OS — P1b experiments manager. Hidden (404) unless
// TAKATAK_EXPERIMENTS_MANAGER=on. Drafts only: 0% traffic, no assignment,
// no event collection, no website change. Signed: Taktak
export default async function GrowthExperimentsPage() {
  if (!experimentsManagerEnabled()) notFound();
  const { access } = await requireGrowthAccess("/dashboard/growth/experiments");
  const fr = await growthReadsFrench(access);
  const scoped = access.mode === "client_scoped" && hasEffectivePermission(access, "view_reports");
  const canManage = access.mode === "client_scoped" && hasEffectivePermission(access, "manage_services");
  const canApprove = access.mode === "client_scoped" && hasEffectivePermission(access, "approve_content");
  // Buttons only offer steps the role may try; the server re-checks everything (P0 policy).
  const stepsFor = (status: string): string[] => {
    const steps: string[] = [];
    if (status === "draft" && canApprove) steps.push("approve");
    if (status === "approved" && canManage) steps.push("launch");
    if (status === "running" && canManage) steps.push("pause", "complete");
    if (status === "paused" && canManage) steps.push("resume", "complete");
    return steps;
  };

  let experiments: ExperimentListItem[] = [];
  let sites: ExperimentSiteOption[] = [];
  let unavailable = false;
  if (scoped) {
    try {
      const restriction = await loadBrandRestriction(access);
      [experiments, sites] = await Promise.all([
        listExperiments(access.activeClientId, restriction),
        listExperimentSites(access.activeClientId, restriction),
      ]);
    } catch {
      unavailable = true;
      console.error("[experiments] list unavailable");
    }
  }
  const verifiedSites = sites.filter((site) => site.verified);

  return (
    <div className="space-y-6">
      <GrowthHeader
        fr={fr}
        title={bi("Expériences · Experiments", fr)}
        description={bi(
          "Tests A/B sur vos propres sites vérifiés, avec approbation et consentement · A/B tests on your own verified websites, with approval and consent.",
          fr,
        )}
      />

      {!scoped ? (
        <HonestyNote>{bi("Choisissez un espace client pour gérer ses expériences · Select a client workspace to manage its experiments.", fr)}</HonestyNote>
      ) : unavailable ? (
        <HonestyNote>
          {bi("La base des expériences est injoignable : rien n’est affiché plutôt qu’inventé · The experiments database is not reachable; nothing is shown rather than guessed.", fr)}
        </HonestyNote>
      ) : (
        <>
          {canManage ? (
            <Card>
              <CardHeader
                title={bi("Nouveau brouillon · New draft", fr)}
                subtitle={bi(
                  "Un brouillon reçoit 0 % du trafic. Le lancement exige une approbation séparée · A draft gets 0% of traffic. Launch requires a separate approval.",
                  fr,
                )}
              />
              <CardBody>
                {verifiedSites.length === 0 ? (
                  <HonestyNote>
                    {bi("Aucun site vérifié : vérifiez la propriété du domaine dans Statistiques · No verified website: verify domain ownership in Analytics.", fr)}
                  </HonestyNote>
                ) : null}
                <ExperimentDraftForm sites={verifiedSites} goals={GOALS} />
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title={bi("Expériences de cet espace · Experiments in this workspace", fr)} />
            <CardBody>
              {experiments.length === 0 ? (
                <p className="text-sm text-slate-500">{bi("Aucune expérience pour l’instant · No experiments yet.", fr)}</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {experiments.map((experiment) => (
                    <li key={experiment.id} className="space-y-2 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{experiment.name}</p>
                        <p className="text-xs text-slate-500">
                          {experiment.siteName} · {experiment.siteDomain} · {bi(GOALS.find((g) => g.key === experiment.primaryGoalKey)?.label ?? experiment.primaryGoalKey, fr)}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600">
                        {bi(STATUS[experiment.status] ?? experiment.status, fr)} · {(experiment.allocationBps / 100).toFixed(0)} % · r{experiment.revision} · {experiment.variantCount} {bi("variantes · variants", fr)}
                      </p>
                      </div>
                      <ExperimentStepForm experimentId={experiment.id} steps={stepsFor(experiment.status)} />
                      {experiment.status === "draft" && canManage && experiment.variantCount < 5 ? (
                        <ExperimentVariantForm experimentId={experiment.id} />
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
