import { Download, FolderOpen } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/saas/empty-state";
import { accountSay } from "@/lib/dashboard/account-language";
import { getPrisma } from "@/lib/db/prisma";
import { businessBrandIdFilter, loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";

export const dynamic = "force-dynamic";

export default async function FilesPage() {
  const access = await requireWorkspacePermission("view_dashboard", "/dashboard/files");
  const [say, restriction] = await Promise.all([accountSay(), loadBrandRestriction(access)]);
  const prisma = getPrisma();
  const files = prisma
    ? await prisma.leadAttachment.findMany({
        where: {
          clientId: access.activeClientId,
          status: "quarantined",
          lead: { clientId: access.activeClientId, ...businessBrandIdFilter(restriction) },
        },
        select: { id: true, leadId: true, originalName: true, sizeBytes: true, createdAt: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 50,
      }).catch(() => null)
    : null;
  const dateFormat = new Intl.DateTimeFormat(say("fr-CA · en-CA"), {
    dateStyle: "medium",
    timeZone: "America/Toronto",
  });
  const sizeFormat = new Intl.NumberFormat(say("fr-CA · en-CA"), { maximumFractionDigits: 1 });

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">{say("Fichiers · Files")}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {say("Les 50 pièces jointes les plus récentes reçues avec les demandes de votre site. · The 50 most recent files attached to your website requests.")}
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
          title={files === null ? say("Fichiers indisponibles · Files unavailable") : say("Aucun fichier reçu · No files received")}
          description={files === null
            ? say("Réessayez dans quelques instants. · Try again in a moment.")
            : say("Les pièces jointes reçues avec vos demandes apparaîtront ici. · Attachments sent with your website requests will appear here.")}
        />
      )}
    </section>
  );
}
