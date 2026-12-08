"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type RequestStatus = "received" | "processing" | "fulfilled" | "rejected";
type RequestAction = "access" | "rectification" | "deletion" | "consent_withdrawal";

export function PrivacyRequestActions({ requestId, currentStatus, action }: { requestId: string; currentStatus: RequestStatus; action: RequestAction }) {
  const router = useRouter();
  const [status, setStatus] = useState<"processing" | "fulfilled" | "rejected">("processing");
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (currentStatus === "fulfilled" || currentStatus === "rejected") {
    return <p className="text-sm text-slate-600">Demande fermée · Request closed ({currentStatus}).</p>;
  }

  async function save() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/v1/privacy/requests", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ requestId, status, note, completionConfirmed: confirmed }),
        cache: "no-store",
      });
      const result = await response.json().catch(() => null) as { ok?: boolean; code?: string } | null;
      if (!response.ok || result?.ok !== true) {
        setError(result?.code === "completion_confirmation_required"
          ? "Confirmez l'exécution réelle et ajoutez une note détaillée."
          : "Mise à jour impossible. Vérifiez vos permissions et réessayez.");
        return;
      }
      router.refresh();
    } catch {
      setError("Service indisponible. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="grid gap-2 sm:grid-cols-[12rem_1fr]">
        <label className="text-sm font-medium" htmlFor={`privacy-status-${requestId}`}>Statut / Status</label>
        <select id={`privacy-status-${requestId}`} value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="processing">En traitement / Processing</option>
          <option value="fulfilled">Traité / Fulfilled</option>
          <option value="rejected">Refusé / Rejected</option>
        </select>
      </div>
      <label className="block text-sm font-medium" htmlFor={`privacy-note-${requestId}`}>Note d&apos;historique / Audit note</label>
      <textarea id={`privacy-note-${requestId}`} rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" placeholder="Action effectuée, motif ou prochaine étape…" />
      {status === "fulfilled" && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-1" />
          <span>{action === "access"
            ? "Je confirme que l'ensemble des renseignements demandés a été remis à la personne concernée."
            : action === "deletion"
              ? "Je confirme que la suppression a réellement été exécutée, y compris les copies applicables, avant de fermer la demande."
              : action === "rectification"
                ? "Je confirme que la rectification a réellement été exécutée dans les systèmes concernés avant de fermer la demande."
                : "Je confirme que le retrait du consentement a été appliqué à toutes les utilisations concernées."}</span>
        </label>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="button" onClick={save} disabled={busy || note.trim().length < 10 || (status === "fulfilled" && (!confirmed || note.trim().length < 30))} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? "Enregistrement…" : "Enregistrer le suivi"}
      </button>
    </div>
  );
}
