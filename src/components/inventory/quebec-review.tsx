"use client";

import { useWord } from "@/components/dashboard/use-word";
import Link from "next/link";
import {
  QUEBEC_REQUIREMENTS_REVIEWED_ON,
  quebecRequirements,
  quebecReviewIssues,
  type QuebecReview,
  type QuebecReviewStatus,
} from "@/lib/inventory/quebec-requirements";

export function QuebecReviewEditor({
  value,
  onChange,
}: {
  value: QuebecReview;
  onChange: (next: QuebecReview) => void;
}) {
  const w = useWord();
  const remaining = quebecReviewIssues(value).length;
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="font-bold text-[#0B1B3D]">
        {w("Dossier de vente du miel au Québec · Québec honey sales file")}
      </h2>
      <Link
        href="/dashboard/inventory/quebec"
        className="text-sm text-blue-700 underline"
      >
        {w("Consulter les exigences et les sources officielles · See the requirements and official sources")}
      </Link>
      <label className="flex gap-2 text-sm">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
        />
        {w("Suivre le dossier Québec pour ce miel · Track the Québec file for this honey")}
      </label>
      {value.enabled ? (
        <>
          <p className="text-xs leading-5 text-slate-600">
            {w("Référencer les pièces conservées dans votre dossier : document, version/date et responsable de la vérification. Une exemption doit avoir sa justification. Les références se sauvegardent avec le bouton Save product layout. Les pièces communes peuvent renvoyer au même dossier d’entreprise. · Reference the documents kept in your file: document, version/date and who checked it. An exemption needs its justification. References are saved with the Save product layout button. Shared documents can point to the same business file.")}
          </p>
          <p role="status" className="text-sm font-medium text-blue-900">
            {w(`${quebecRequirements.length - remaining}/${quebecRequirements.length} rubriques référencées. Ce suivi ne délivre aucun permis ni certification de conformité. · ${quebecRequirements.length - remaining}/${quebecRequirements.length} items referenced. This tracking issues no permit or compliance certification.`)}
          </p>
          {quebecRequirements.map((item) => {
            const row = value.items[item.key];
            const update = (patch: Partial<typeof row>) =>
              onChange({
                ...value,
                items: { ...value.items, [item.key]: { ...row, ...patch } },
              });
            return (
              <fieldset
                key={item.key}
                className="space-y-2 border-t border-slate-100 pt-3"
              >
                <legend className="text-sm font-semibold text-slate-900">
                  {w(item.title)}
                </legend>
                <p className="text-xs text-slate-500">{item.kind}</p>
                <label className="block text-xs text-slate-700">
                  {w("Statut — · Status —")}{" "}{w(item.title)}
                  <select
                    aria-label={`Statut — ${item.title}`}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    value={row.status}
                    onChange={(e) =>
                      update({ status: e.target.value as QuebecReviewStatus })
                    }
                  >
                    <option value="pending">{w("À vérifier · To check")}</option>
                    <option value="recorded">{w("Pièce référencée · Document referenced")}</option>
                    {item.allowNotApplicable ? (
                      <option value="not_applicable">
                        {w("Non applicable — justification requise · Not applicable — reason required")}
                      </option>
                    ) : null}
                  </select>
                </label>
                <label className="block text-xs text-slate-700">
                  {w("Référence — · Reference —")}{" "}{w(item.title)}
                  <textarea
                    aria-label={`Référence — ${item.title}`}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    rows={2}
                    maxLength={600}
                    value={row.reference}
                    placeholder={item.evidence}
                    onChange={(e) => update({ reference: e.target.value })}
                  />
                </label>
              </fieldset>
            );
          })}
          <p className="text-xs leading-5 text-slate-500">
            {w(`Sources consultées le ${QUEBEC_REQUIREMENTS_REVIEWED_ON}. Le PDF reste une épreuve si des rubriques, le poids net, le lot ou les autres vérifications de l’étiquette sont incomplets. Réexaminer le dossier après changement de recette, d’origine, de lieu ou de circuit de vente. · Sources checked on ${QUEBEC_REQUIREMENTS_REVIEWED_ON}. The PDF stays a proof while items, net weight, lot or the other label checks are incomplete. Review the file again after a change of recipe, origin, site or sales channel.`)}
          </p>
        </>
      ) : null}
    </section>
  );
}
