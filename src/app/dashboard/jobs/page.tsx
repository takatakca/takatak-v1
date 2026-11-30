import type { JobStatus, JobType, Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { DataTable, type Column } from "@/components/saas/data-table";
import { Badge, toneForStatus } from "@/components/ui/badge";
import { getDashboardLanguage } from "@/lib/dashboard/language";
import { getPrisma } from "@/lib/db/prisma";
import { getServerAccessContext } from "@/lib/security/access-context";
import { businessBrandIdFilter, loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";

export const dynamic = "force-dynamic";

const jobFields = {
  id: true,
  type: true,
  status: true,
  attempts: true,
  updatedAt: true,
} satisfies Prisma.JobSelect;

type WorkspaceJob = Prisma.JobGetPayload<{ select: typeof jobFields }>;

const TYPES: Record<JobType, [string, string]> = {
  create_campaign: ["Création de campagne", "Create campaign"],
  generate_content: ["Génération de contenu", "Generate content"],
  approve_post: ["Approbation de publication", "Approve post"],
  send_to_metricool: ["Envoi à Metricool", "Send to Metricool"],
  sync_analytics: ["Synchronisation des statistiques", "Sync analytics"],
  generate_report: ["Génération de rapport", "Generate report"],
  send_notification: ["Envoi de notification", "Send notification"],
  provision_hosting: ["Configuration de l’hébergement", "Provision hosting"],
  sync_domain_status: ["Synchronisation des domaines", "Sync domain status"],
  retry_integration_task: ["Relance d’une intégration", "Retry integration"],
};

const STATUSES: Record<JobStatus, [string, string]> = {
  planned: ["Planifiée", "Planned"],
  queued: ["En file d’attente", "Queued"],
  running: ["En cours", "Running"],
  completed: ["Terminée", "Completed"],
  failed: ["Échec", "Failed"],
  cancelled: ["Annulée", "Cancelled"],
  retrying: ["Nouvelle tentative", "Retrying"],
};

export default async function JobsPage() {
  const context = await getServerAccessContext();
  if (context.access.mode === "platform_admin") redirect("/dashboard/admin/jobs");

  const access = await requireWorkspacePermission("manage_jobs", "/dashboard/jobs");
  const [restriction, language] = await Promise.all([
    loadBrandRestriction(access),
    getDashboardLanguage(access.profileId),
  ]);
  const fr = language === "fr";
  const title = fr ? "Tâches" : "Jobs";
  const prisma = getPrisma();
  const jobs = prisma
    ? await prisma.job.findMany({
        where: {
          clientId: access.activeClientId,
          ...businessBrandIdFilter(restriction),
          // Draft plans have never entered the worker queue.
          status: { not: "planned" },
        },
        select: jobFields,
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: 50,
      }).catch(() => null)
    : null;

  const formatDate = new Intl.DateTimeFormat(fr ? "fr-CA" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Toronto",
  });
  const columns: Column<WorkspaceJob>[] = [
    { key: "type", header: fr ? "Tâche" : "Job", render: (job) => TYPES[job.type][fr ? 0 : 1] },
    {
      key: "status",
      header: fr ? "État" : "Status",
      render: (job) => <Badge tone={toneForStatus(job.status)}>{STATUSES[job.status][fr ? 0 : 1]}</Badge>,
    },
    { key: "attempts", header: fr ? "Tentatives" : "Attempts", render: (job) => job.attempts },
    {
      key: "updated",
      header: fr ? "Dernière mise à jour (HE)" : "Last updated (ET)",
      render: (job) => <time dateTime={job.updatedAt.toISOString()}>{formatDate.format(job.updatedAt)}</time>,
    },
  ];

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {fr ? "Les 50 dernières tâches mises en file d’attente ou traitées pour votre espace." : "The 50 most recent jobs queued or processed for your workspace."}
        </p>
      </div>
      {jobs?.length ? (
        <DataTable rows={jobs} columns={columns} rowKey={(job) => job.id} caption={title} />
      ) : (
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          {jobs === null
            ? (fr ? "Impossible de charger les tâches pour le moment." : "Jobs are temporarily unavailable.")
            : (fr ? "Aucune tâche dans cet espace pour le moment." : "There are no jobs in this workspace yet.")}
        </p>
      )}
    </section>
  );
}
