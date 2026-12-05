"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  FolderOpen,
  Loader2,
  Music,
  Pencil,
  Search,
  Trash2,
  Upload,
} from "lucide-react";

import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import {
  FILE_INPUT_ACCEPT,
  MAX_FILE_BYTES,
  UPLOAD_REFUSAL_MESSAGES,
  folderTree,
  formatBytes,
  normalizeFolder,
} from "@/lib/files/workspace-file-rules";

interface FileRow {
  id: string;
  folder: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  uploadedByMe: boolean;
}

interface Snapshot {
  files: FileRow[];
  folders: string[];
  usedBytes: number;
  fileCount: number;
  quotaBytes: number;
  maxFiles: number;
}

const T = {
  title: { fr: "Fichiers", en: "Files" },
  intro: {
    fr: "Vos documents, photos et vidéos d’affaires, classés en dossiers et réservés aux membres de votre compte. Chaque téléchargement passe par un lien privé valable une minute.",
    en: "Your business documents, photos and videos, organized in folders and visible only to members of your workspace. Every download uses a private link valid for one minute.",
  },
  upload: { fr: "Téléverser des fichiers", en: "Upload files" },
  drop: { fr: "Glissez vos fichiers ici ou cliquez pour choisir", en: "Drop files here or click to choose" },
  limits: {
    fr: "25 Mo par fichier · PDF, images, Office, OpenDocument, TXT, CSV, MP4, MOV, MP3",
    en: "25 MB per file · PDF, images, Office, OpenDocument, TXT, CSV, MP4, MOV, MP3",
  },
  folderLabel: { fr: "Dossier de destination", en: "Destination folder" },
  folderHint: { fr: "Vide = dossier principal. Sous-dossier : Factures/2026", en: "Empty = main folder. Subfolder: Invoices/2026" },
  allFiles: { fr: "Tous les fichiers", en: "All files" },
  mainFolder: { fr: "Dossier principal", en: "Main folder" },
  search: { fr: "Rechercher un fichier", en: "Search files" },
  empty: { fr: "Aucun fichier ici pour le moment.", en: "No files here yet." },
  emptySearch: { fr: "Aucun fichier ne correspond à la recherche.", en: "No file matches your search." },
  name: { fr: "Nom", en: "Name" },
  size: { fr: "Taille", en: "Size" },
  added: { fr: "Ajouté le", en: "Added" },
  actions: { fr: "Actions", en: "Actions" },
  download: { fr: "Télécharger", en: "Download" },
  rename: { fr: "Renommer ou déplacer", en: "Rename or move" },
  remove: { fr: "Supprimer", en: "Delete" },
  confirmDelete: { fr: "Supprimer définitivement « {name} » ?", en: "Permanently delete “{name}”?" },
  usage: { fr: "{used} utilisés sur {quota} · {count} fichier(s)", en: "{used} used of {quota} · {count} file(s)" },
  uploading: { fr: "Téléversement : {name}", en: "Uploading: {name}" },
  uploaded: { fr: "{count} fichier(s) ajouté(s).", en: "{count} file(s) added." },
  loadError: { fr: "Les fichiers sont injoignables pour le moment. Réessayez dans un instant.", en: "Files cannot be reached right now. Try again in a moment." },
  genericError: { fr: "L’action n’a pas pu être faite. Réessayez.", en: "The action could not be completed. Try again." },
  invalidFolder: {
    fr: "Nom de dossier invalide : lettres, chiffres, espaces, - _ . & et au plus 4 niveaux.",
    en: "Invalid folder name: letters, digits, spaces, - _ . & and at most 4 levels.",
  },
  renameName: { fr: "Nouveau nom (même extension)", en: "New name (same extension)" },
  renameFolder: { fr: "Dossier", en: "Folder" },
  save: { fr: "Enregistrer", en: "Save" },
  cancel: { fr: "Annuler", en: "Cancel" },
  readOnly: {
    fr: "Votre rôle permet de consulter et télécharger les fichiers. Un gestionnaire peut vous donner le droit d’en ajouter.",
    en: "Your role can view and download files. A manager can give you the right to add files.",
  },
} as const;

type Lang = "fr" | "en";
const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

function iconFor(mimeType: string) {
  if (mimeType.startsWith("image/")) return FileImage;
  if (mimeType.startsWith("video/")) return FileVideo;
  if (mimeType.startsWith("audio/")) return Music;
  if (mimeType.includes("sheet") || mimeType.includes("excel") || mimeType === "text/csv") return FileSpreadsheet;
  return FileText;
}

async function readError(response: Response, lang: Lang): Promise<string> {
  const body = (await response.json().catch(() => null)) as { fieldErrors?: Record<string, string>; message?: string } | null;
  const reason = body?.fieldErrors?.file ?? body?.message;
  if (reason && reason in UPLOAD_REFUSAL_MESSAGES) return UPLOAD_REFUSAL_MESSAGES[reason as keyof typeof UPLOAD_REFUSAL_MESSAGES][lang];
  if (body?.fieldErrors?.folder) return T.invalidFolder[lang];
  if (response.status === 413) return UPLOAD_REFUSAL_MESSAGES.too_large[lang];
  return T.genericError[lang];
}

export function FilesWorkspace({ canUpload, canEdit }: { canUpload: boolean; canEdit: boolean }) {
  const lang = useDashboardLanguage();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [destination, setDestination] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [editing, setEditing] = useState<{ id: string; name: string; folder: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/files", { cache: "no-store" });
      if (!response.ok) throw new Error("load");
      const body = (await response.json()) as Snapshot & { ok: boolean };
      setSnapshot(body);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const folders = useMemo(() => folderTree(snapshot?.folders ?? []), [snapshot]);

  const visible = useMemo(() => {
    const files = snapshot?.files ?? [];
    const needle = query.trim().toLocaleLowerCase(lang === "fr" ? "fr-CA" : "en-CA");
    return files.filter((file) => {
      if (selected !== null && selected !== "" && file.folder !== selected && !file.folder.startsWith(`${selected}/`)) return false;
      if (selected === "" && file.folder !== "") return false;
      if (needle && !file.name.toLocaleLowerCase().includes(needle) && !file.folder.toLocaleLowerCase().includes(needle)) return false;
      return true;
    });
  }, [snapshot, selected, query, lang]);

  const uploadFiles = useCallback(
    async (list: FileList | File[]) => {
      const files = Array.from(list);
      if (!files.length) return;
      const folder = normalizeFolder(destination);
      if (folder === null) {
        setNotice({ kind: "error", text: T.invalidFolder[lang] });
        return;
      }
      setNotice(null);
      let added = 0;
      for (const file of files) {
        if (file.size > MAX_FILE_BYTES) {
          setNotice({ kind: "error", text: `${file.name} — ${UPLOAD_REFUSAL_MESSAGES.too_large[lang]}` });
          continue;
        }
        setBusy(fill(T.uploading[lang], { name: file.name }));
        const form = new FormData();
        form.append("file", file);
        form.append("folder", folder);
        const response = await fetch("/api/files", { method: "POST", body: form }).catch(() => null);
        if (!response || !response.ok) {
          const text = response ? await readError(response, lang) : T.genericError[lang];
          setNotice({ kind: "error", text: `${file.name} — ${text}` });
          continue;
        }
        added += 1;
      }
      setBusy(null);
      if (added) {
        setNotice({ kind: "ok", text: fill(T.uploaded[lang], { count: added }) });
        if (folder) setSelected(folder);
      }
      if (inputRef.current) inputRef.current.value = "";
      await load();
    },
    [destination, lang, load],
  );

  const remove = useCallback(
    async (file: FileRow) => {
      if (!window.confirm(fill(T.confirmDelete[lang], { name: file.name }))) return;
      setBusy(file.name);
      const response = await fetch(`/api/files/${file.id}`, { method: "DELETE" }).catch(() => null);
      setBusy(null);
      if (!response?.ok) {
        setNotice({ kind: "error", text: response ? await readError(response, lang) : T.genericError[lang] });
        return;
      }
      await load();
    },
    [lang, load],
  );

  const saveEdit = useCallback(async () => {
    if (!editing) return;
    const folder = normalizeFolder(editing.folder);
    if (folder === null) {
      setNotice({ kind: "error", text: T.invalidFolder[lang] });
      return;
    }
    setBusy(editing.name);
    const response = await fetch(`/api/files/${editing.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: editing.name, folder }),
    }).catch(() => null);
    setBusy(null);
    if (!response?.ok) {
      setNotice({ kind: "error", text: response ? await readError(response, lang) : T.genericError[lang] });
      return;
    }
    setEditing(null);
    await load();
  }, [editing, lang, load]);

  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(lang === "fr" ? "fr-CA" : "en-CA", { dateStyle: "medium", timeStyle: "short" }),
    [lang],
  );

  return (
    <div className="space-y-5">
      <datalist id="workspace-file-folders">
        {folders.map((folder) => (
          <option key={folder} value={folder} />
        ))}
      </datalist>
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{T.title[lang]}</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">{T.intro[lang]}</p>
        {snapshot ? (
          <div className="mt-3 max-w-md">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
              <div
                className="h-full rounded-full bg-blue-700"
                style={{ width: `${Math.min(100, (snapshot.usedBytes / snapshot.quotaBytes) * 100).toFixed(1)}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {fill(T.usage[lang], {
                used: formatBytes(snapshot.usedBytes, lang),
                quota: formatBytes(snapshot.quotaBytes, lang),
                count: snapshot.fileCount,
              })}
            </p>
          </div>
        ) : null}
      </div>

      {notice ? (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={
            notice.kind === "error"
              ? "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
              : "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          }
        >
          {notice.text}
        </p>
      ) : null}

      {loadFailed ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{T.loadError[lang]}</p>
      ) : null}

      {canUpload ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">{T.upload[lang]}</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-[1fr_260px]">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void uploadFiles(event.dataTransfer.files);
              }}
              disabled={busy !== null}
              className={`flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center text-sm transition ${
                dragging ? "border-blue-500 bg-blue-50" : "border-slate-200 bg-slate-50 hover:border-blue-300"
              }`}
            >
              {busy ? <Loader2 className="animate-spin text-blue-700" size={22} aria-hidden /> : <Upload className="text-blue-700" size={22} aria-hidden />}
              <span className="font-medium text-slate-900">{busy ?? T.drop[lang]}</span>
              <span className="text-xs text-slate-500">{T.limits[lang]}</span>
            </button>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">{T.folderLabel[lang]}</span>
              <input
                list="workspace-file-folders"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder={T.mainFolder[lang]}
                maxLength={200}
              />
              <span className="mt-1 block text-xs text-slate-500">{T.folderHint[lang]}</span>
            </label>
          </div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={FILE_INPUT_ACCEPT}
            className="hidden"
            onChange={(event) => event.target.files && void uploadFiles(event.target.files)}
          />
        </section>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">{T.readOnly[lang]}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <nav aria-label={T.renameFolder[lang]} className="space-y-1 rounded-2xl border border-slate-200 bg-white p-2 text-sm">
          {[{ key: null as string | null, label: T.allFiles[lang], depth: 0 }, { key: "", label: T.mainFolder[lang], depth: 0 }, ...folders.map((folder) => ({ key: folder, label: folder.split("/").pop() ?? folder, depth: folder.split("/").length }))].map((item) => {
            const active = selected === item.key;
            const Icon = active ? FolderOpen : Folder;
            return (
              <button
                key={item.key ?? "__all"}
                type="button"
                onClick={() => setSelected(item.key)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left ${active ? "bg-blue-50 font-semibold text-blue-800" : "text-slate-700 hover:bg-slate-50"}`}
                style={{ paddingLeft: `${8 + Math.max(0, item.depth - 1) * 14}px` }}
                title={item.key ?? undefined}
              >
                <Icon size={15} aria-hidden className="shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 border-b border-slate-100 p-3">
            <Search size={15} className="text-slate-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={T.search[lang]}
              aria-label={T.search[lang]}
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          {!snapshot && !loadFailed ? (
            <div className="flex items-center gap-2 p-6 text-sm text-slate-500">
              <Loader2 size={16} className="animate-spin" aria-hidden />
            </div>
          ) : visible.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{query ? T.emptySearch[lang] : T.empty[lang]}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {visible.map((file) => {
                const Icon = iconFor(file.mimeType);
                const isEditing = editing?.id === file.id;
                return (
                  <li key={file.id} className="p-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <Icon size={20} className="shrink-0 text-blue-700" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {file.folder || T.mainFolder[lang]} · {formatBytes(file.sizeBytes, lang)} · {dateFormat.format(new Date(file.createdAt))}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <a
                          href={`/api/files/${file.id}/download`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300"
                          rel="noreferrer"
                        >
                          <Download size={14} aria-hidden /> {T.download[lang]}
                        </a>
                        {canEdit ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditing(isEditing ? null : { id: file.id, name: file.name, folder: file.folder })}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-blue-300"
                              aria-label={`${T.rename[lang]} — ${file.name}`}
                              title={T.rename[lang]}
                            >
                              <Pencil size={14} aria-hidden />
                            </button>
                            <button
                              type="button"
                              onClick={() => void remove(file)}
                              disabled={busy !== null}
                              className="rounded-lg border border-slate-200 p-1.5 text-red-600 hover:border-red-300"
                              aria-label={`${T.remove[lang]} — ${file.name}`}
                              title={T.remove[lang]}
                            >
                              <Trash2 size={14} aria-hidden />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                    {isEditing && editing ? (
                      <form
                        className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_auto]"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void saveEdit();
                        }}
                      >
                        <label className="text-xs text-slate-600">
                          {T.renameName[lang]}
                          <input
                            value={editing.name}
                            onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900"
                            maxLength={200}
                            required
                          />
                        </label>
                        <label className="text-xs text-slate-600">
                          {T.renameFolder[lang]}
                          <input
                            list="workspace-file-folders"
                            value={editing.folder}
                            onChange={(event) => setEditing({ ...editing, folder: event.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900"
                            placeholder={T.mainFolder[lang]}
                            maxLength={200}
                          />
                        </label>
                        <div className="flex items-end gap-2">
                          <button type="submit" className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-800">
                            {T.save[lang]}
                          </button>
                          <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700">
                            {T.cancel[lang]}
                          </button>
                        </div>
                      </form>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
