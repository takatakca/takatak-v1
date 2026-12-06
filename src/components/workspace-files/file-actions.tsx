"use client";

import { Check, Link2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { ACCEPTED_EXTENSIONS, MAX_ATTACHMENT_BYTES } from "@/lib/website-leads/attachment-rules";

type Language = "fr" | "en";

export function WorkspaceFileActions({ brandId, folderId, language, canUpload }: {
  brandId: string;
  folderId: string | null;
  language: Language;
  canUpload: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const fr = language === "fr";

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.size) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setMessage(fr ? "Le fichier dépasse 10 Mio." : "The file exceeds 10 MiB.");
      return;
    }

    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/workspace-files", {
        method: "POST",
        headers: {
          "x-file-name": encodeURIComponent(file.name),
          "x-brand-id": brandId,
          ...(folderId ? { "x-folder-id": folderId } : {}),
        },
        body: file,
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        if (result?.code === "quota_reached") {
          setMessage(fr ? "La limite de stockage de la marque est atteinte." : "This brand has reached its storage limit.");
        } else if (response.status === 422 || response.status === 415) {
          setMessage(fr ? "Ce fichier est interdit ou son format ne correspond pas à son extension." : "This file is blocked or its format does not match its extension.");
        } else {
          setMessage(fr ? "Le fichier n’a pas pu être ajouté." : "The file could not be uploaded.");
        }
        return;
      }
      form.reset();
      setMessage(fr ? "Fichier ajouté." : "File added.");
      router.refresh();
    } catch {
      setMessage(fr ? "Le fichier n’a pas pu être ajouté." : "The file could not be uploaded.");
    } finally {
      setPending(false);
    }
  }

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = new FormData(form).get("name");
    if (typeof name !== "string" || !name.trim()) return;

    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/workspace-files/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessBrandId: brandId, name }),
      });
      if (!response.ok) {
        setMessage(response.status === 409
          ? (fr ? "Un dossier porte déjà ce nom." : "A folder already uses this name.")
          : (fr ? "Le dossier n’a pas pu être créé." : "The folder could not be created."));
        return;
      }
      form.reset();
      setMessage(fr ? "Dossier créé." : "Folder created.");
      router.refresh();
    } catch {
      setMessage(fr ? "Le dossier n’a pas pu être créé." : "The folder could not be created.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {canUpload && (
          <form className="flex flex-wrap items-center gap-2" onSubmit={upload}>
            <input
              type="file"
              name="file"
              aria-label={fr ? "Fichier à ajouter" : "File to add"}
              accept={ACCEPTED_EXTENSIONS.join(",")}
              required
              disabled={pending}
              className="max-w-full text-sm text-slate-700 file:mr-2 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-medium"
            />
            <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              <Upload aria-hidden className="h-4 w-4" />
              {fr ? "Ajouter un fichier" : "Add a file"}
            </button>
          </form>
        )}
        {folderId === null && (
          <form className="flex flex-wrap items-center gap-2" onSubmit={createFolder}>
            <input
              name="name"
              aria-label={fr ? "Nom du dossier" : "Folder name"}
              placeholder={fr ? "Nom du dossier" : "Folder name"}
              maxLength={100}
              required
              disabled={pending}
              className="max-w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-950"
            />
            <button type="submit" disabled={pending} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 disabled:opacity-50">
              {fr ? "Créer un dossier" : "Create a folder"}
            </button>
          </form>
        )}
      </div>
      {!canUpload && <p className="text-sm text-slate-700">{fr ? "Le stockage de fichiers est indisponible." : "File storage is unavailable."}</p>}
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
    </div>
  );
}

export function CopyWorkspaceFileLink({ href, language }: { href: string; language: Language }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const fr = language === "fr";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).href);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="space-y-1">
      <button type="button" onClick={copyLink} className="inline-flex items-center gap-2 font-medium text-blue-700 hover:underline">
        {status === "copied" ? <Check aria-hidden className="h-4 w-4" /> : <Link2 aria-hidden className="h-4 w-4" />}
        {fr ? "Copier le lien" : "Copy link"}
      </button>
      {status !== "idle" && (
        <p role="status" className="text-xs text-slate-700">
          {status === "copied"
            ? (fr ? "Lien copié." : "Link copied.")
            : (fr ? "Le lien n’a pas pu être copié." : "The link could not be copied.")}
        </p>
      )}
    </div>
  );
}
