import type { Prisma } from "@prisma/client";
import { Download, FolderOpen } from "lucide-react";
import Link from "next/link";
import { FilesWorkspace } from "@/components/files/files-workspace";
import { EmptyState } from "@/components/saas/empty-state";
import { accountSay } from "@/lib/dashboard/account-language";
import { getPrisma } from "@/lib/db/prisma";
import { businessBrandIdFilter, loadBrandRestriction } from "@/lib/security/member-brand-access";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { isUuid } from "@/lib/validation/common";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

async function loadFiles(where: Prisma.LeadAttachmentWhereInput, before: string | string[] | undefined) {
  const prisma = getPrisma();
  if (!prisma) return null;

  const anchor = typeof before === "string" && isUuid(before)
    ? await prisma.leadAttachment.findFirst({ where: { ...where, id: before }, select: { id: true, createdAt: true } })
    : null;
  const rows = await prisma.leadAttachment.findMany({
    where: anchor ? {
      ...where,
      OR: [
        { createdAt: { lt: anchor.createdAt } },
        { createdAt: anchor.createdAt, id: { lt: anchor.id } },
      ],
    } : where,
    select: { id: true, leadId: true, originalName: true, sizeBytes: true, createdAt: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
  });
  const files = rows.slice(0, PAGE_SIZE);
  return { files, older: rows.length > PAGE_SIZE ? files.at(-1)?.id : undefined };
}

export default async function FilesPage({ searchParams }: { searchParams: Promise<{ before?: string | string[] }> }) {
  const access = await requireWorkspacePermission("view_dashboard", "/dashboard/files");
  const [say, restriction, { before }] = await Promise.all([accountSay(), loadBrandRestriction(access), searchParams]);
  const page = await loadFiles({
    clientId: access.activeClientId,
    status: "quarantined",
    lead: { clientId: access.activeClientId, ...businessBrandIdFilter(restriction) },
  }, before).catch(() => null);
  const files = page?.files;
  const dateFormat = new Intl.DateTimeFormat(say("fr-CA · en-CA"), {
    dateStyle: "medium",
    timeZone: "America/Toronto",
  });
  const sizeFormat = new Intl.NumberFormat(say("fr-CA · en-CA"), { maximumFractionDigits: 1 });
  // Shared workspace files belong to no brand, so a member limited to some
  // brands does not see them (same rule as other unbranded records).
  const sharedDrive = restriction === null;

  return (
    <div className="space-y-8">
      {sharedDrive ? (
        <FilesWorkspace
          canUpload={hasEffectivePermission(access, "create_content")}
          canEdit={hasEffectivePermission(access, "edit_content")}
        />
      ) : (
        <header>
          <h1 className="text-2xl font-bold text-slate-950">{say("Fichiers · Files")}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {say(
              "Les fichiers partagés de l’espace sont réservés aux membres qui ont accès à toutes les marques. Voici les pièces jointes des demandes de vos marques. · Shared workspace files are for members with access to every brand. Here are the attachments from your brands’ requests.",
            )}
          </p>
        </header>
      )}

      <section className="space-y-4" aria-labelledby="request-attachments-title">
        <header>
          <h2 id="request-attachments-title" className="text-lg font-semibold text-slate-950">
            {say("Pièces jointes des demandes · Request attachments")}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {say("Les pièces jointes des demandes de cet espace. · Attachments from requests in this workspace.")}
          </p>
        </header>
        {files?.length ? (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {files.map((file) => (
              <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium text-slate-900">{file.originalName}</p>
                  <p className="text-xs text-slate-600">
                    <time dateTime={file.createdAt.toISOString()}>{dateFormat.format(file.createdAt)}</time>
                    {" · "}
                    {sizeFormat.format(file.sizeBytes / 1024)} {say("Kio · KiB")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <Link href={`/dashboard/leads/${file.leadId}`} className="font-medium text-blue-700 hover:underline">
                    {say("Voir la demande · View request")}
                  </Link>
                  <a href={`/api/leads/attachments/${file.id}`} className="inline-flex items-center gap-2 font-medium text-blue-700 hover:underline">
                    <Download aria-hidden className="h-4 w-4" />
                    {say("Télécharger · Download")}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={FolderOpen}
            title={page === null ? say("Fichiers indisponibles · Files unavailable") : say("Aucune pièce jointe sur cette page · No attachments on this page")}
            description={page === null
              ? say("Réessayez dans quelques instants. · Try again in a moment.")
              : say("Les fichiers reçus ou ajoutés aux demandes apparaissent ici. · Files received with or added to requests appear here.")}
          />
        )}
        {(before || page?.older) && (
          <nav aria-label={say("Parcourir les pièces jointes · Browse attachments")} className="flex flex-wrap gap-4 text-sm font-medium text-blue-700">
            {before && <Link href="/dashboard/files" className="hover:underline">{say("Pièces jointes récentes · Recent attachments")}</Link>}
            {page?.older && <Link href={`/dashboard/files?before=${page.older}`} className="hover:underline">{say("Pièces jointes plus anciennes · Older attachments")}</Link>}
          </nav>
        )}
      </section>
    </div>
  );
}
