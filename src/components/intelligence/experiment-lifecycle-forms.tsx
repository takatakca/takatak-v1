"use client";

import { useActionState } from "react";

import { addVariantAction, transitionAction, type ExperimentFormState } from "@/app/dashboard/growth/experiments/actions";
import { useWord } from "@/components/dashboard/use-word";

const initialState: ExperimentFormState = { ok: null };
const inputClass =
  "w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

function Feedback({ state }: { state: ExperimentFormState }) {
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

const STEP_LABELS: Record<string, string> = {
  approve: "Approuver · Approve",
  launch: "Lancer · Launch",
  pause: "Mettre en pause · Pause",
  resume: "Reprendre · Resume",
  complete: "Terminer · Complete",
};

export function ExperimentStepForm({ experimentId, steps }: { experimentId: string; steps: string[] }) {
  const w = useWord();
  const [state, formAction, pending] = useActionState(transitionAction, initialState);
  if (steps.length === 0) return null;
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="experimentId" value={experimentId} />
      {steps.map((step) => (
        <button
          key={step}
          type="submit"
          name="action"
          value={step}
          disabled={pending}
          className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {w(STEP_LABELS[step] ?? step)}
        </button>
      ))}
      <Feedback state={state} />
    </form>
  );
}

export function ExperimentVariantForm({ experimentId }: { experimentId: string }) {
  const w = useWord();
  const [state, formAction, pending] = useActionState(addVariantAction, initialState);
  return (
    <form action={formAction} className="grid gap-2 md:grid-cols-6">
      <input type="hidden" name="experimentId" value={experimentId} />
      <input name="key" required maxLength={32} placeholder={w("clé · key")} aria-label={w("Clé · Key")} className={inputClass} />
      <input name="name" required maxLength={80} placeholder={w("Nom · Name")} aria-label={w("Nom · Name")} className={inputClass} />
      <input name="weightPercent" required inputMode="decimal" placeholder="50" aria-label={w("Poids % · Weight %")} className={inputClass} />
      <input name="headline" maxLength={160} placeholder={w("Titre · Headline")} aria-label={w("Titre · Headline")} className={inputClass} />
      <input name="ctaLabel" maxLength={60} placeholder={w("Bouton · Button")} aria-label={w("Bouton · Button")} className={inputClass} />
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1 text-xs text-slate-700">
          <input type="checkbox" name="isControl" /> {w("Témoin · Control")}
        </label>
        <button type="submit" disabled={pending} className="rounded-lg bg-indigo-600 px-2 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {w("Ajouter · Add")}
        </button>
      </div>
      <div className="md:col-span-6">
        <Feedback state={state} />
      </div>
    </form>
  );
}
