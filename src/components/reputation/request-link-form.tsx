"use client";

import { useWord } from "@/components/dashboard/use-word";
import { useActionState, useState } from "react";

import { createReviewRequestAction, type RequestLinkState } from "@/app/dashboard/growth/reviews/actions";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

const initialState: RequestLinkState = { ok: null };
const inputClass =
  "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export function RequestLinkForm({
  profiles,
  smsReady = false,
  whatsappReady = false,
}: {
  profiles: Array<{ id: string; name: string }>;
  smsReady?: boolean;
  whatsappReady?: boolean;
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const [state, formAction, pending] = useActionState(createReviewRequestAction, initialState);
  const [copied, setCopied] = useState(false);
  const [profileId, setProfileId] = useState(profiles[0]?.id ?? "");
  const [channel, setChannel] = useState("sms");
  const [sendNow, setSendNow] = useState(false);
  const autoReady = (channel === "sms" && smsReady) || (channel === "whatsapp" && whatsappReady);

  const message =
    state.ok === true
      ? `Bonjour${state.recipientName ? ` ${state.recipientName}` : ""} ! Merci d’avoir choisi ${state.profileName}. Auriez-vous 30 secondes pour nous donner votre avis ? ${state.url}`
      : "";

  return (
    <div className="space-y-3">
      <form action={formAction} className="grid gap-3 md:grid-cols-4">
        <label className="space-y-1 text-xs font-medium text-slate-700 md:col-span-2">
          {fr ? "Page d’avis" : "Review page"}
          <select name="profileId" value={profileId} onChange={(e) => setProfileId(e.target.value)} className={inputClass}>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-700">
          {fr ? "Prénom du client" : "Customer first name"}
          <input name="recipientName" maxLength={40} placeholder={w("Marie")} className={inputClass} />
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-700">
          {fr ? "Envoyé par" : "Sent by"}
          <select name="channel" value={channel} onChange={(e) => setChannel(e.target.value)} className={inputClass}>
            <option value="sms">SMS</option>
            <option value="whatsapp">{w("WhatsApp")}</option>
            <option value="email">{fr ? "Courriel" : "Email"}</option>
            <option value="link">{fr ? "Lien / autre" : "Link / other"}</option>
          </select>
        </label>
        {autoReady ? (
          <div className="flex flex-wrap items-end gap-3 md:col-span-4">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input type="checkbox" name="sendNow" checked={sendNow} onChange={(e) => setSendNow(e.target.checked)} />
              {w("Send it for me by")}{" "}{channel === "sms" ? "SMS" : w("WhatsApp")}
            </label>
            {sendNow ? (
              <label className="space-y-1 text-xs font-medium text-slate-700">
                {fr ? "Cellulaire du client" : "Customer mobile"}
                <input name="phone" inputMode="tel" maxLength={24} required placeholder="514 555 0123" className={inputClass} />
              </label>
            ) : null}
            <span className="text-[11px] text-slate-400">{fr ? "Le numéro sert une seule fois à l’envoi et n’est pas conservé." : "The number is used once to send and is not stored."}</span>
          </div>
        ) : null}
        <div className="md:col-span-4">
          <button type="submit" disabled={pending || !profileId} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {pending ? w("Creating…") : w("Create tracked request link")}
          </button>
        </div>
      </form>

      {state.ok === false ? (
        <p role="alert" className="text-xs text-rose-700">
          {state.error}
        </p>
      ) : null}

      {state.ok === true ? (
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          {state.delivery?.sent ? (
            <p className="text-sm font-semibold text-emerald-900">{w("Sent to")}{" "}{state.delivery.to}. ✓</p>
          ) : state.delivery ? (
            <p className="text-sm font-semibold text-amber-800">{w("Automatic send failed (")}{state.delivery.reason}{w("). Send it manually below.")}</p>
          ) : null}
          <p className="break-all font-mono text-xs text-emerald-900">{state.url}</p>
          <p className="text-xs text-emerald-900">{message}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(message);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {
                  setCopied(false);
                }
              }}
              className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900"
            >
              {copied ? w("Copied") : w("Copy message")}
            </button>
            <a href={`sms:?&body=${encodeURIComponent(message)}`} className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900">
              SMS
            </a>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer noopener"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              {w("WhatsApp")}
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent("Votre avis compte · Your feedback")}&body=${encodeURIComponent(message)}`}
              className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900"
            >
              {fr ? "Courriel" : "Email"}
            </a>
          </div>
          <p className="text-[11px] text-emerald-800">{fr ? "Chaque lien fonctionne une fois et expire dans 30 jours. Les ouvertures et les notes sont suivies ci-dessous." : "Each link works once and expires in 30 days. Opens and ratings are tracked below."}</p>
        </div>
      ) : null}
    </div>
  );
}
