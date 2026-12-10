import type { Prisma } from "@prisma/client";
import { Download, Folder } from "lucide-react";
import Link from "next/link";

import { CopyWorkspaceFileLink, WorkspaceFileActions } from "@/components/workspace-files/file-actions";
import { accountSay, getAccountLanguage } from "@/lib/dashboard/account-language";
import { getPrisma } from "@/lib/db/prisma";
import type { BrandRestriction } from "@/lib/security/brand-access-policy";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { brandIdFilter } from "@/lib/security/member-brand-access";
import type { ClientScopedAccess } from "@/lib/security/workspace-guard";
import { isUuid } from "@/lib/validation/common";
import { privateWorkspaceFileStorage, workspaceFilesBucket } from "@/lib/workspace-files/storage";

type Query = Record<string, string | string[] | undefined>;
const PAGE_SIZE = 50;
const fileSelect = { id: true, originalName: true, sizeBytes: true, createdAt: true } satisfies Prisma.WorkspaceFileSelect;

function queryId(value: Query[string]) {
  return typeof value === "string" && isUuid(value) ? value : undefined;
}

function libraryUrl(brand: string, folder?: string | null, file?: string, older?: string) {
  const query = new URLSearchParams({ brand });
  if (folder) query.set("folder", folder);
  if (file) query.set("file", file);
  if (older) query.set("older", older);
  return `/dashboard/files?${query.toString()}#library`;
}

async function loadLibrary(scope: { clientId: string; businessBrandId: string }, query: Query) {
  const prisma = getPrisma();
  if (!prisma) return null;
  const folderId = queryId(query.folder);
  const folders = await prisma.workspaceFileFolder.findMany({
    where: scope,
    select: { id: true, name: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  const folder = folders.find((entry) => entry.id === folderId);
  if (query.folder && !folder) return { folders, folder, missing: true, files: [], next: undefined };

  const where = { ...scope, folderId: folder?.id ?? null };
  const linkedId = queryId(query.file);
  const older = queryId(query.older);
  const anchor = older ? await prisma.workspaceFile.findFirst({
    where: { ...where, id: older },
    select: { id: true, createdAt: true },
  }) : null;
  const files = await prisma.workspaceFile.findMany({
    where: {
      ...where,
      ...(linkedId ? { id: linkedId } : {}),
      ...(anchor ? {
        OR: [{ createdAt: { lt: anchor.createdAt } }, { createdAt: anchor.createdAt, id: { lt: anchor.id } }],
      } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    select: fileSelect,
  });
  return {
    folders, folder, missing: Boolean(query.file && (!linkedId || files.length === 0)),
    files: files.slice(0, PAGE_SIZE), next: files.length > PAGE_SIZE ? files[PAGE_SIZE - 1]?.id : undefined,
  };
}

export async function WorkspaceFileLibrary({ access, restriction, query }: {
  access: ClientScopedAccess;
  restriction: BrandRestriction;
  query: Query;
}) {
  const [say, language] = await Promise.all([accountSay(), getAccountLanguage()]);
  const prisma = getPrisma();
  const clientId = access.activeClientId;
  const brands = await prisma?.businessBrand.findMany({
    where: { clientId, ...brandIdFilter(restriction) },
    select: { id: true, name: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  }).catch(() => null);
  const brandId = queryId(query.brand);
  const brand = query.brand ? brands?.find((entry) => entry.id === brandId) : brands?.[0];
  const library = brand ? await loadLibrary({ clientId, businessBrandId: brand.id }, query).catch(() => null) : null;
  const format = new Intl.NumberFormat(say("fr-CA · en-CA"), { maximumFractionDigits: 1 });
  const canWrite = Boolean(library && !library.missing && !query.file && hasEffectivePermission(access, "edit_content"));
  const canUpload = canWrite && Boolean(await privateWorkspaceFileStorage(workspaceFilesBucket()).catch(() => null));

  return (
    <section id="library" aria-labelledby="workspace-files-heading" className="space-y-4">
      <h2 id="workspace-files-heading" className="text-lg font-semibold text-slate-950">{say("Fichiers de l’espace · Workspace files")}</h2>
      {!!brands?.length && (
        <form method="get" action="/dashboard/files#library" className="flex flex-wrap items-center gap-2">
          <label htmlFor="files-brand" className="text-sm font-medium text-slate-700">{say("Marque · Brand")}</label>
          <select id="files-brand" name="brand" key={brand?.id} defaultValue={brand?.id} className="rounded-md border border-slate-300 px-3 py-2 text-sm">
            {brands.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
          </select>
          <button type="submit" className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold">{say("Afficher · Show")}</button>
        </form>
      )}
      {brand && library ? (
        <>
          {library.folder || query.file || query.folder ? (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Link href={libraryUrl(brand.id)} className="font-medium text-blue-700 hover:underline">{say("Tous les dossiers · All folders")}</Link>
              {library.folder && <Link href={libraryUrl(brand.id, library.folder.id)} className="font-medium text-blue-700 hover:underline">{library.folder.name}</Link>}
            </div>
          ) : library.folders.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {library.folders.map((folder) => (
                <li key={folder.id}>
                  <Link href={libraryUrl(brand.id, folder.id)} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 hover:border-blue-500">
                    <Folder aria-hidden className="h-4 w-4 text-blue-700" />
                    {folder.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {canWrite && (
            <WorkspaceFileActions
              key={`${brand.id}:${library.folder?.id ?? ""}`}
              brandId={brand.id}
              folderId={library.folder?.id ?? null}
              language={language}
              canUpload={canUpload}
            />
          )}
          {library.files.length ? (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {library.files.map((file) => (
                <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="break-all font-medium text-slate-900">{file.originalName}</p>
                    <p className="text-xs text-slate-600">{format.format(file.sizeBytes / 1024)} {say("Kio · KiB")}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <a href={`/api/workspace-files/${file.id}`} className="inline-flex items-center gap-2 font-medium text-blue-700 hover:underline">
                      <Download aria-hidden className="h-4 w-4" />
                      {say("Télécharger · Download")}
                    </a>
                    <CopyWorkspaceFileLink href={libraryUrl(brand.id, library.folder?.id, file.id)} language={language} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">{library.missing
              ? say("Ce dossier ou ce fichier est indisponible dans cet espace. · This folder or file is unavailable in this workspace.")
              : say("Aucun fichier ici. · No files here.")}</p>
          )}
          {(query.older || library.next) && (
            <nav aria-label={say("Parcourir les fichiers · Browse files")} className="flex flex-wrap gap-4 text-sm font-medium text-blue-700">
              {query.older && <Link href={libraryUrl(brand.id, library.folder?.id)} className="hover:underline">{say("Fichiers récents · Recent files")}</Link>}
              {library.next && <Link href={libraryUrl(brand.id, library.folder?.id, undefined, library.next)} className="hover:underline">{say("Fichiers plus anciens · Older files")}</Link>}
            </nav>
          )}
        </>
      ) : (
        <p className="text-sm text-slate-600">{brands?.length === 0 && !query.brand
          ? say("Ajoutez une marque à cet espace pour y classer des fichiers. · Add a brand to this workspace to organize files.")
          : say("Les fichiers de l’espace sont indisponibles. · Workspace files are unavailable.")}</p>
      )}
    </section>
  );
}
