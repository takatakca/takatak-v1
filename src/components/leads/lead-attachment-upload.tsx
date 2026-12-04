"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import { ACCEPTED_EXTENSIONS, MAX_ATTACHMENT_BYTES } from "@/lib/website-leads/attachment-rules";

const messages: Record<string, [string, string]> = {
  too_large: ["Le fichier dépasse 10 Mio.", "The file exceeds 10 MiB."],
  too_many_files: ["La demande contient déjà le maximum de fichiers.", "This request already has the maximum number of files."],
  lead_quota_exceeded: ["Cette demande dépasse sa limite totale de fichiers.", "This request exceeds its total file size limit."],
  unsupported_type: ["Ce format de fichier n’est pas accepté.", "This file format is unsupported."],
  content_mismatch: ["Le contenu ne correspond pas à l’extension du fichier.", "The contents do not match the file extension."],
  infected: ["Le contrôle de sécurité a refusé le fichier.", "The security check rejected the file."],
  empty: ["Le fichier est vide.", "The file is empty."],
};

export function LeadAttachmentUpload({ leadId }: { leadId: string }) {
  const fr = useDashboardLanguage() === "fr";
  const router = useRouter();
  const inFlight = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const generic = fr ? "Le dépôt a échoué. Réessayez." : "The upload failed. Try again.";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File) || !file.size) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setMessage(messages.too_large[fr ? 0 : 1]);
      return;
    }

    inFlight.current = true;
    setUploading(true);
    setMessage("");
    try {
      const response = await fetch(`/api/leads/${leadId}/attachments`, { method: "POST", body: data });
      const result = await response.json().catch(() => null) as { ok?: boolean; code?: string } | null;
      if (response.ok && result?.ok) {
        form.reset();
        setMessage(fr ? "Pièce jointe ajoutée." : "Attachment added.");
        router.refresh();
      } else {
        setMessage((result?.code && messages[result.code]?.[fr ? 0 : 1]) || generic);
      }
    } catch {
      setMessage(generic);
    } finally {
      setUploading(false);
      inFlight.current = false;
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-lg border border-slate-200 p-3">
      <label className="block text-xs font-semibold text-slate-700">
        {fr ? "Ajouter une pièce jointe (10 Mio max.)" : "Add an attachment (10 MiB max.)"}
        <input type="file" name="file" accept={ACCEPTED_EXTENSIONS.join(",")} required disabled={uploading} className="mt-2 block w-full text-sm" />
      </label>
      <button type="submit" disabled={uploading} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {uploading ? (fr ? "Dépôt en cours…" : "Uploading…") : (fr ? "Déposer le fichier" : "Upload file")}
      </button>
      {message ? <p role="status" className="text-xs text-slate-600">{message}</p> : null}
    </form>
  );
}
