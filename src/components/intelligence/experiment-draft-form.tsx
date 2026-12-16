"use client";

import { useActionState } from "react";

import { createDraftExperimentAction, type ExperimentFormState } from "@/app/dashboard/growth/experiments/actions";
import { useWord } from "@/components/dashboard/use-word";

const initialState: ExperimentFormState = { ok: null };
const inputClass =
  "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export function ExperimentDraftForm({
  sites,
  goals,
}: {
  sites: Array<{ id: string; name: string; domain: string }>;
  goals: Array<{ key: string; label: string }>;
}) {
  const w = useWord();
  const [state, formAction, pending] = useActionState(createDraftExperimentAction, initialState);
  return (
    <form action={formAction} className="grid gap-3 md:grid-cols-2">
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {w("Nom de l’expérience * · Experiment name *")}
        <input name="name" required minLength={2} maxLength={100} className={inputClass} />
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {w("Site vérifié * · Verified website *")}
        <select name="siteId" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            {w("Choisir un site · Choose a website")}
          </option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.domain})
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700">
        {w("Objectif principal * · Primary goal *")}
        <select name="goalKey" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            {w("Choisir un objectif · Choose a goal")}
          </option>
          {goals.map((g) => (
            <option key={g.key} value={g.key}>
              {w(g.label)}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-xs font-medium text-slate-700 md:col-span-2">
        {w("Hypothèse · Hypothesis")}
        <textarea name="hypothesis" maxLength={2000} rows={3} className={inputClass} />
      </label>
      <div className="flex items-center gap-3 md:col-span-2">
        <button
          type="submit"
          disabled={pending || sites.length === 0}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {pending ? w("Création… · Creating…") : w("Créer le brouillon · Create draft")}
        </button>
        {state.ok === true ? <p className="text-xs text-emerald-700">{w(state.message)}</p> : null}
        {state.ok === false ? (
          <p role="alert" className="text-xs text-rose-700">
            {w(state.error)}
          </p>
        ) : null}
      </div>
    </form>
  );
}
