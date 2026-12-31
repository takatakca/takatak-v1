"use client";

import { useWord } from "@/components/dashboard/use-word";
import { useMemo, useState } from "react";
import {
  auditCitations, exportCitationAuditCsv, parseCitationCsv,
  type CitationReference, type CitationReferenceProfile, type FieldFinding,
} from "@/lib/local-listings/citation-audit";
import { FRESHNESS_LABELS } from "@/lib/local-listings/quality";
import {
  citationEvidenceMatchesProfile, type SavedCitationEvidence,
} from "@/lib/local-listings/citation-evidence";
import { buildCitationProfileChoices } from "@/lib/local-listings/citation-profile-choices";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

const EMPTY: CitationReference = { name: "", address: "", phone: "", website: "" };
const FIELDS = ["name", "address", "phone", "website"] as const;
const FIELD_NAMES: Record<(typeof FIELDS)[number], string> = {
  name: "Business name", address: "Full street address", phone: "Phone number", website: "Website",
};
const CHECK_LABEL: Record<FieldFinding, string> = {
  match: "Matches", mismatch: "Different", missing_in_citation: "Not supplied", reference_missing: "No reference",
};
// The same names in French (account language).
const FIELD_NAMES_FR: Record<(typeof FIELDS)[number], string> = {
  name: "Nom de l’entreprise", address: "Adresse complète", phone: "Numéro de téléphone", website: "Site Web",
};
const CHECK_LABEL_FR: Record<FieldFinding, string> = {
  match: "Identique", mismatch: "Différent", missing_in_citation: "Non fourni", reference_missing: "Aucune référence",
};

export function CitationAuditWorkbench({
  profiles, savedEvidence,
}: {
  profiles: CitationReferenceProfile[];
  savedEvidence: SavedCitationEvidence[];
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const fieldName = (field: (typeof FIELDS)[number]) => (fr ? FIELD_NAMES_FR[field] : FIELD_NAMES[field]);
  const [reference, setReference] = useState<CitationReference>(EMPTY);
  const [selectedProfile, setSelectedProfile] = useState("");
  const [csv, setCsv] = useState("");
  const [evidenceMode, setEvidenceMode] = useState<"csv" | "saved">("csv");
  const [fileError, setFileError] = useState("");
  const parsed = useMemo(() => {
    try { return { data: parseCitationCsv(csv), error: "" }; }
    catch (error) { return { data: { rows: [], warnings: [] }, error: error instanceof Error ? error.message : fr ? "CSV invalide" : "Invalid CSV" }; }
  }, [csv, fr]);
  const selected = profiles.find(profile => profile.id === selectedProfile);
  const linkedEvidence = useMemo(() => selected
    ? savedEvidence.filter(item => citationEvidenceMatchesProfile(selected, item)) : [],
    [selected, savedEvidence]);
  const comparisonRows = evidenceMode === "saved"
    ? linkedEvidence.map(item => item.row) : parsed.data.rows;
  const results = useMemo(
    () => auditCitations(reference, comparisonRows),
    [reference, comparisonRows],
  );
  const ready = FIELDS.some(f => reference[f].trim()) &&
    results.summary.total > 0 && (evidenceMode === "saved" || !parsed.error);
  const hasEnoughReference = FIELDS.every(f => reference[f].trim());
  const hasCategory = results.findings.some(item => item.categoryCheck !== null);
  const hasDate = results.findings.some(item => item.freshness !== null);
  const checkLabels = fr ? CHECK_LABEL_FR : CHECK_LABEL;
  const profileChoices = useMemo(() => buildCitationProfileChoices(profiles), [profiles]);
  const hasSameNameProfiles = profileChoices.some(choice => choice.sharesName);

  function exportReport() {
    if (!ready) return;
    const csvText = exportCitationAuditCsv(results.findings);
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "takatak-local-citation-audit.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  async function loadFile(file: File | undefined) {
    setFileError("");
    if (!file) return;
    if (file.size > 250_000) { setFileError(fr ? "Le CSV ne doit pas dépasser 250 Ko." : "Maximum CSV size is 250 KB."); return; }
    try { setCsv(await file.text()); setEvidenceMode("csv"); }
    catch { setFileError(fr ? "Impossible de lire ce fichier." : "Could not read this file."); }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">
        <strong>{fr ? "Vérification privée de vos preuves — pas un analyseur d’annuaires en ligne." : "Private evidence check — not an online directory scanner."}</strong>
        <p className="mt-1">{fr ? "Comparez votre propre CSV, ou les citations TAKATAK enregistrées et les instantanés Google branchés, aux informations de référence. Aucune nouvelle requête n’est faite aux annuaires, aucune fiche n’est modifiée et les données CSV saisies restent dans le navigateur." : "Compare your own CSV or saved TAKATAK citations and connected Google snapshots against the reference details. No fresh publisher API requests are made, no listings are changed, and manually entered CSV data stays in the browser."}</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="business-reference-title">
        <h2 id="business-reference-title" className="text-lg font-semibold text-slate-900">{fr ? "1. Coordonnées officielles de l’entreprise" : "1. Official business details"}</h2>
        <p className="mb-4 text-sm text-slate-500">{fr ? "Utilisez vos coordonnées complètes (nom, adresse, téléphone) comme référence. Un champ vide ne peut pas être validé." : "Use your full NAP details as the source of truth. Fields left blank cannot be validated."}</p>
        {profiles.length > 0 && <label className="mb-4 block text-sm font-medium text-slate-800">
          {fr ? "Partir d’un profil d’entreprise enregistré dans l’espace" : "Start with a saved workspace business profile"}
          <select className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" value={selectedProfile}
            onChange={event => {
              setSelectedProfile(event.target.value);
              const match = profiles.find(item => item.id === event.target.value);
              setReference(match ? { ...match.nap } : EMPTY);
              if (!match || !savedEvidence.some(item => citationEvidenceMatchesProfile(match, item))) {
                setEvidenceMode("csv");
              }
            }}>
            <option value="">{fr ? "Saisir les informations à la main" : "Enter information manually"}</option>
            {profileChoices.map(choice => <option key={choice.id} value={choice.id}>{w(choice.label)}</option>)}
          </select>
          <span className="mt-1 block text-xs font-normal text-slate-500">{fr ? "Les profils sont des instantanés TAKATAK ou Google déjà enregistrés, pas des données d’annuaire vérifiées en direct." : "Profiles are previously stored TAKATAK or connected Google snapshots, not newly verified live publisher data."}</span>
          {hasSameNameProfiles && <span role="status" className="mt-2 block text-xs font-normal text-amber-800">{fr ? "Plusieurs profils enregistrés ont le même nom d’entreprise. Comparez la source, l’adresse et la référence avant de choisir. Aucune fiche n’a été fusionnée ni supprimée." : "More than one saved profile shares a business name. Compare the source, address and reference before selecting. No record has been merged or deleted."}</span>}
        </label>}
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(field => (
            <label key={field} className="block text-sm font-medium text-slate-800">
              {fieldName(field)}
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                autoComplete="off"
                value={reference[field]}
                maxLength={500}
                placeholder={field === "phone" ? "+1 514 555 0100" : field === "website" ? "https://example.ca" : ""}
                onChange={event => setReference(previous => ({ ...previous, [field]: event.target.value }))}
              />
            </label>
          ))}
          {evidenceMode === "csv" && <label className="block text-sm font-medium text-slate-800">
            {fr ? "Catégorie de référence (facultatif)" : "Reference category (optional)"}
            <input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              autoComplete="off" maxLength={500} value={reference.category ?? ""}
              placeholder={fr ? "Ex. Boulangerie" : "e.g. Bakery"}
              onChange={event => setReference(previous => ({ ...previous, category: event.target.value }))}
            />
            {hasCategory && !reference.category?.trim() && <span className="mt-1 block text-xs text-amber-800">
              {fr ? "Ajoutez une catégorie pour la comparer à celle du CSV." : "Enter a category to compare it with the CSV."}
            </span>}
          </label>}
        </div>
        {!hasEnoughReference && <p className="mt-3 text-xs text-amber-800">{fr ? "Pour une comparaison complète, remplissez les quatre champs de référence." : "For a complete comparison, fill in all four reference fields."}</p>}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="evidence-title">
        <h2 id="evidence-title" className="text-lg font-semibold text-slate-900">{fr ? "2. Importer les preuves de citations" : "2. Import citation evidence"}</h2>
        <p className="mb-3 text-sm text-slate-500">{fr ? "Choisissez des fiches enregistrées de cette entreprise ou de cet emplacement, ou comparez votre propre CSV. Les fiches enregistrées sont des preuves historiques, pas une vérification en direct des annuaires." : "Choose saved records from this business/location or compare your own CSV. Saved records are historical evidence, not live directory verification."}</p>
        <div className="mb-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setEvidenceMode("csv")}
            aria-pressed={evidenceMode === "csv"}
            className={evidenceMode === "csv" ? "rounded-lg bg-blue-700 px-3 py-2 text-sm font-medium text-white" : "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"}>
            {fr ? "Mes preuves CSV" : "My CSV evidence"}
          </button>
          <button type="button" onClick={() => setEvidenceMode("saved")}
            disabled={!selected || linkedEvidence.length === 0}
            aria-pressed={evidenceMode === "saved"}
            className={evidenceMode === "saved" ? "rounded-lg bg-blue-700 px-3 py-2 text-sm font-medium text-white" : "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"}>
            {fr ? "Preuves enregistrées liées" : "Linked saved evidence"} ({linkedEvidence.length})
          </button>
        </div>
        {evidenceMode === "saved" && (
          <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            <p>{fr ? `${linkedEvidence.length} citation(s) enregistrée(s) ou relevé(s) Google Business utilisé(s). Les coordonnées non vérifiées ou manquantes seront marquées « à vérifier ».` : `Using ${linkedEvidence.length} saved citation or Google Business snapshot record(s). Unverified or missing NAP fields will be marked as needing verification.`}</p>
            <ul className="mt-2 space-y-1">
              {linkedEvidence.slice(0, 10).map(item => (
                <li key={item.id}>{item.row.directory} — {item.sourceLabel}
                  {item.observedAt ? (fr ? " (enregistré le " : " (saved ") + item.observedAt.slice(0, 10) + ")" : fr ? " (date inconnue)" : " (date unknown)"}</li>
              ))}
              {linkedEvidence.length > 10 && <li>{fr ? `Et ${linkedEvidence.length - 10} autre(s) relevé(s) enregistré(s).` : `And ${linkedEvidence.length - 10} more saved records.`}</li>}
            </ul>
          </div>
        )}
        <p className="text-xs text-slate-600">{fr
          ? "Le CSV accepte directory, name, address, phone, website et listing_url. Limite de 500 lignes et 250 Ko."
          : "CSV columns include directory, name, address, phone, website and listing_url. Limit of 500 rows and 250 KB."}</p>
        <p className="mb-3 mt-1 text-xs text-slate-600">{fr
          ? "Pour comparer les catégories et repérer les vérifications à refaire, ajoutez category et last_checked_at (AAAA-MM-JJ). Les cellules vides de ces colonnes seront signalées."
          : "Add category and last_checked_at (YYYY-MM-DD) to compare categories and spot checks due for renewal. Blank cells in these columns are flagged."}</p>
        <label className="mb-3 block text-sm font-medium text-slate-800">
          {fr ? "Choisir un fichier CSV local" : "Select a local CSV file"}
          <input className="mt-1 block w-full text-sm" type="file" accept=".csv,text/csv" onChange={event => void loadFile(event.target.files?.[0])} />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          {fr ? "Ou collez un CSV" : "Or paste CSV"}
          <textarea className="mt-1 min-h-36 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-900"
            spellCheck={false} value={csv} onChange={event => { setCsv(event.target.value); setEvidenceMode("csv"); }}
            placeholder={"directory,name,address,phone,website,listing_url,category,last_checked_at\nExample Directory,My Business,123 Main St,+1 514 555 0100,https://example.ca,https://directory.example/my-business,Bakery,2026-12-01"}
          />
        </label>
        {(fileError || (evidenceMode === "csv" && parsed.error)) && <p role="alert" className="mt-2 text-sm text-red-700">{fileError || parsed.error}</p>}
        {evidenceMode === "csv" && parsed.data.warnings.length > 0 && <ul className="mt-2 text-sm text-amber-800">
          {parsed.data.warnings.slice(0, 5).map((warning, index) => <li key={index}>{warning}</li>)}
        </ul>}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="findings-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="findings-title" className="text-lg font-semibold text-slate-900">{fr ? "3. Résultats des citations" : "3. Citation findings"}</h2>
            <p className="text-xs text-slate-500">{fr ? "« Cohérent » veut dire identique aux preuves enregistrées ou au CSV choisis seulement ; cela ne vérifie pas les données actuelles de l’annuaire." : "“Consistent” means a match against selected stored or CSV evidence only; it does not verify current publisher data."}</p>
          </div>
          <button disabled={!ready} type="button" onClick={exportReport}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
            {fr ? "Exporter le CSV de correction" : "Export correction CSV"}
          </button>
        </div>
        <div className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            [fr ? "Lignes" : "Rows", results.summary.total],
            [fr ? "Cohérentes" : "Consistent in evidence", ready ? results.summary.consistent : 0],
            [fr ? "À mettre à jour" : "Needs update", ready ? results.summary.needsUpdate : 0],
            [fr ? "À vérifier" : "Needs verification", ready ? results.summary.needsVerification : 0],
            [fr ? "Doublons possibles" : "Possible duplicates", ready ? results.summary.duplicates : 0],
          ].map(([label, number]) => (
            <div key={label} className="rounded-lg bg-slate-50 p-3 text-center">
              <p className="text-xl font-bold text-slate-900">{number}</p>
              <p className="text-xs text-slate-600">{w(String(label))}</p>
            </div>
          ))}
        </div>
        {!ready ? (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
            {fr ? "Choisissez une entreprise enregistrée avec des citations liées ou importez votre propre CSV, puis entrez les informations officielles à comparer." : "Select a saved business with linked citation evidence or import your own CSV, and enter official business details to compare."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            {hasDate && <p className="mb-3 text-xs text-slate-600">{fr
              ? "Dates en UTC. À jour jusqu’à 30 jours, à revoir bientôt de 31 à 90 jours, puis périmée. Vérifiez toute date manquante, invalide ou future."
              : "Dates use UTC. Up to 30 days is current, 31–90 days is due soon, and older checks are out of date. Review missing, invalid or future dates."}</p>}
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-600">
                <tr><th className="p-2">{fr ? "Annuaire" : "Directory"}</th><th className="p-2">{fr ? "Résultat" : "Result"}</th>
                  {hasCategory && <th className="p-2">{fr ? "Catégorie" : "Category"}</th>}
                  {hasDate && <th className="p-2">{fr ? "Dernière vérification" : "Last checked"}</th>}
                  {FIELDS.map(field => <th className="p-2" key={field}>{fieldName(field)}</th>)}
                </tr>
              </thead>
              <tbody>
                {results.findings.map((item, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="p-2 font-medium text-slate-900">
                      {item.directory}
                      {item.listingUrl && <a className="block break-all text-xs text-blue-700 underline" href={item.listingUrl} target="_blank" rel="noreferrer noopener">{fr ? "Voir le lien fourni" : "View supplied link"}</a>}
                      {item.duplicate && <span className="block text-xs text-amber-700">{fr ? "Doublon possible" : "Possible duplicate"}</span>}
                    </td>
                    <td className="p-2">{item.status === "needs_update" ? (fr ? "À mettre à jour" : "Needs update") : item.status === "needs_verification" ? (fr ? "À vérifier" : "Needs verification") : fr ? "Cohérente avec les preuves fournies" : "Consistent in supplied evidence"}</td>
                    {hasCategory && <td className="max-w-48 break-words p-2">
                      <span className="block text-xs text-slate-600">{item.category || "—"}</span>
                      <span className={item.categoryCheck === "mismatch" ? "font-medium text-red-700" : "text-slate-800"}>
                        {item.categoryCheck === "match" ? (fr ? "Même catégorie" : "Same category")
                          : item.categoryCheck ? checkLabels[item.categoryCheck] : "—"}
                      </span>
                    </td>}
                    {hasDate && <td className="max-w-48 break-words p-2">
                      <span className="block text-xs text-slate-600">{item.lastCheckedAt || "—"}</span>
                      <span className={item.freshness === "fresh" ? "text-green-700" : "text-amber-800"}>
                        {item.freshness === "invalid" ? (fr ? "Date invalide ou future" : "Invalid or future date")
                          : item.freshness === "never" ? (fr ? "Date manquante" : "Date missing")
                          : item.freshness ? w(FRESHNESS_LABELS[item.freshness]) : "—"}
                      </span>
                    </td>}
                    {FIELDS.map(field => <td key={field} className="p-2">
                      <span className={item.fields[field] === "mismatch" ? "font-medium text-red-700" : item.fields[field] === "match" ? "text-green-700" : "text-slate-500"}>
                        {checkLabels[item.fields[field]]}
                      </span>
                    </td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
