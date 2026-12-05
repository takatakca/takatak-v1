"use client";

import { useWord } from "@/components/dashboard/use-word";
import { useActionState } from "react";

import { createAudienceAction, createSiteAction, linkGoogleAction, verifySiteAction, type AnalyticsFormState } from "@/app/dashboard/growth/analytics/actions";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

const initialState: AnalyticsFormState = { ok: null };
const inputClass =
  "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

function Feedback({ state }: { state: AnalyticsFormState }) {
  const w = useWord();
  if (state.ok === true) return <p className="text-xs text-emerald-700">{w(state.message)}</p>;
  if (state.ok === false)
    return (
      <p role="alert" className="text-xs text-rose-700">
        {w(state.error)}
      </p>
    );
  return null;
}

export function CreateSiteForm({ brands, brandRequired }: { brands: Array<{ id: string; name: string }>; brandRequired: boolean }) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const [state, formAction, pending] = useActionState(createSiteAction, initialState);
  return (
    <form action={formAction} className="grid gap-3 md:grid-cols-4">
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {w("Website name *")}
        <input name="name" required maxLength={80} placeholder={w("Garage Verdun")} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {w("Domain *")}
        <input name="domain" required maxLength={253} placeholder="garageverdun.ca" className={inputClass} />
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {brandRequired ? w("Marque * · Brand *") : fr ? "Marque (facultatif)" : "Brand (optional)"}
        <select name="businessBrandId" defaultValue="" required={brandRequired} className={inputClass}>
          <option value="" disabled={brandRequired}>{brandRequired ? w("Choisir une marque · Choose a brand") : w("— None —")}</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-end gap-3">
        <button type="submit" disabled={pending} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {pending ? w("Adding…") : w("Add website")}
        </button>
      </div>
      <div className="md:col-span-4">
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function CreateAudienceForm({ sites }: { sites: Array<{ id: string; name: string }> }) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const [state, formAction, pending] = useActionState(createAudienceAction, initialState);
  return (
    <form action={formAction} className="grid gap-3 md:grid-cols-4">
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {w("Audience name *")}
        <input name="name" required maxLength={80} placeholder={w("Viewed pricing, no call")} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {fr ? "Site Web" : "Website"}
        <select name="siteId" className={inputClass}>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {fr ? "Pages visitées qui commencent par" : "Visited pages starting with"}
        <input name="pathPrefixes" maxLength={500} placeholder="/pricing, /booking" className={inputClass} />
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {fr ? "Ou les événements « did »" : "Or did events"}
        <input name="eventNames" maxLength={500} placeholder={w("form_submit, call_click")} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {fr ? "Dans les derniers (jours)" : "In the last (days)"}
        <input name="lookbackDays" type="number" min={1} max={540} defaultValue={30} className={inputClass} />
      </label>
      <div className="flex items-end gap-3 md:col-span-3">
        <button type="submit" disabled={pending} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {pending ? w("Saving…") : w("Save audience")}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function LinkGoogleForm({
  siteId,
  ga4PropertyId,
  searchConsoleProperty,
}: {
  siteId: string;
  ga4PropertyId: string | null;
  searchConsoleProperty: string | null;
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const [state, formAction, pending] = useActionState(linkGoogleAction, initialState);
  return (
    <form action={formAction} className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
      <input type="hidden" name="siteId" value={siteId} />
      <label className="space-y-1 text-[11px] font-medium text-slate-600">
        {fr ? "Identifiant de propriété GA4" : "GA4 property ID"}
        <input name="ga4PropertyId" defaultValue={ga4PropertyId ?? ""} placeholder="123456789" inputMode="numeric" maxLength={30} className={inputClass} />
      </label>
      <label className="space-y-1 text-[11px] font-medium text-slate-600">
        {fr ? "Propriété Search Console" : "Search Console property"}
        <input name="searchConsoleProperty" defaultValue={searchConsoleProperty ?? ""} placeholder="sc-domain:example.com" maxLength={300} className={inputClass} />
      </label>
      <div className="flex items-end">
        <button type="submit" disabled={pending} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 disabled:opacity-60">
          {pending ? w("Saving…") : w("Save Google links")}
        </button>
      </div>
      <div className="md:col-span-3">
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function VerifySiteForm({ siteId, verified }: { siteId: string; verified: boolean }) {
  const w = useWord();
  const [state, formAction, pending] = useActionState(verifySiteAction, initialState);
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="siteId" value={siteId} />
      <button type="submit" disabled={pending} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 disabled:opacity-60">
        {pending ? w("Checking…") : verified ? w("Check again") : w("Verify ownership")}
      </button>
      <Feedback state={state} />
    </form>
  );
}
