"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useWord } from "@/components/dashboard/use-word";

type CampaignStatus = "draft" | "active" | "paused" | "completed" | "canceled";
type CreativeStatus = "draft" | "active" | "paused" | "rejected" | "archived";

type ControlsProps = {
  campaignId: string;
  status: string;
  creatives: Array<{ id: string; name: string; headline: string; status: string }>;
};

type ApiResponse = { ok?: boolean; message?: string };

/**
 * Working controls for one TAKATAK ADS campaign: activate/pause a creative and
 * launch/pause/resume/cancel the campaign. Every call goes to the guarded PATCH
 * routes, which re-check the subscription, budget, creative and placement
 * rules on the server; the server message is shown as is.
 */
export function AdsCampaignControls({ campaignId, status, creatives }: ControlsProps) {
  const w = useWord();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function patch(url: string, next: string) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(url, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = (await response.json().catch(() => ({}))) as ApiResponse;
      if (response.ok && data.ok) {
        setMessage({ ok: true, text: w("Mis à jour · Updated") });
        router.refresh();
      } else {
        setMessage({ ok: false, text: data.message ?? w("Action impossible · Action failed") });
      }
    } catch {
      setMessage({ ok: false, text: w("Réseau indisponible · Network unavailable") });
    } finally {
      setBusy(false);
    }
  }

  const setCampaign = (next: CampaignStatus) => patch(`/api/ads/campaigns/${campaignId}`, next);
  const setCreative = (id: string, next: CreativeStatus) => patch(`/api/ads/creatives/${id}`, next);

  const btn =
    "min-h-9 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 disabled:opacity-50";
  const primary =
    "min-h-9 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50";
  const open = status !== "completed" && status !== "canceled";

  return (
    <div className="col-span-full space-y-2 border-t border-slate-100 pt-3">
      {creatives.length ? (
        <ul className="space-y-1.5">
          {creatives.map((creative) => (
            <li key={creative.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-700">
                {creative.headline || creative.name} · <span className="text-slate-500">{creative.status}</span>
              </span>
              {open ? (
                creative.status === "active" ? (
                  <button type="button" disabled={busy} className={btn} onClick={() => setCreative(creative.id, "paused")}>
                    {w("Mettre en pause · Pause")}
                  </button>
                ) : (
                  <button type="button" disabled={busy} className={btn} onClick={() => setCreative(creative.id, "active")}>
                    {w("Activer le créatif · Activate creative")}
                  </button>
                )
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-slate-500">{w("Aucun créatif · No creative")}</p>
      )}
      {open ? (
        <div className="flex flex-wrap gap-2">
          {status === "active" ? (
            <button type="button" disabled={busy} className={btn} onClick={() => setCampaign("paused")}>
              {w("Mettre la campagne en pause · Pause campaign")}
            </button>
          ) : (
            <button type="button" disabled={busy} className={primary} onClick={() => setCampaign("active")}>
              {status === "paused" ? w("Reprendre · Resume") : w("Lancer la campagne · Launch campaign")}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            className={btn}
            onClick={() => {
              if (window.confirm(w("Annuler cette campagne ? · Cancel this campaign?"))) void setCampaign("canceled");
            }}
          >
            {w("Annuler · Cancel")}
          </button>
        </div>
      ) : null}
      {message ? (
        <p role="status" className={`text-xs ${message.ok ? "text-emerald-700" : "text-red-700"}`}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
