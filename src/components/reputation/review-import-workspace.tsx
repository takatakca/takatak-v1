"use client";

import { useWord } from "@/components/dashboard/use-word";
import { useActionState, useState, useRef, type FormEvent } from "react";
import { Upload, Mail, ClipboardList } from "lucide-react";
import { importReviewedReviewsAction } from "@/app/dashboard/growth/reviews/import-actions";
import {
  IMPORTABLE_REVIEW_SOURCES,
  parseReviewCSV,
  parseReviewImport,
  type ReviewImportResult,
} from "@/lib/reputation/import-model";
import { reviewSource } from "@/lib/reputation/sources";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

type ImportLocations = Array<{
  id: string;
  name: string;
  city: string | null;
  platformName: string;
}>;
const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600";

function CommitImport({
  preview,
}: {
  preview: Extract<ReviewImportResult, { ok: true }>;
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const [state, action, pending] = useActionState(importReviewedReviewsAction, {
    ok: null,
  });
  return (
    <form
      action={action}
      aria-busy={pending}
      className="mt-4 space-y-3 border-t border-slate-200 pt-4"
    >
      <input
        type="hidden"
        name="payload"
        value={JSON.stringify({
          listingId: preview.listingId,
          provenance: preview.provenance,
          rows: preview.rows,
        })}
      />
      <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
        <input
          type="checkbox"
          name="confirmed"
          required
          disabled={pending || state.ok === true}
          className="mt-1"
        />
        {fr ? "Je suis autorisé à conserver ces avis pour cette entreprise. J’ai vérifié la source et retiré les renseignements personnels sans rapport." : "I am authorized to store these reviews for this business. I checked the source and removed unrelated personal information."}
      </label>
      <button
        type="submit"
        disabled={pending || state.ok === true}
        className="rounded-lg bg-[#1565D8] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {pending
          ? w("Saving…")
          : state.ok === true
            ? w("Import saved")
            : `Save ${preview.rows.length} reviewed record${preview.rows.length === 1 ? "" : "s"}`}
      </button>
      {state.ok === true && (
        <p role="status" className="text-sm text-emerald-800">
          {state.created}{" "}{w("saved ·")}{" "}{state.skipped}{" "}{w("already present. Records appear in the inbox as operator imports, excluded from verified-source rating averages. No public reply was sent.")}
        </p>
      )}
      {state.ok === false && (
        <p role="alert" className="text-sm text-rose-700">
          {state.error}
        </p>
      )}
    </form>
  );
}

export function ReviewImportWorkspace({
  locations,
}: {
  locations: ImportLocations;
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const fileReadVersion = useRef(0);
  const [mode, setMode] = useState<"manual" | "email" | "csv">("manual");
  const [preview, setPreview] = useState<ReviewImportResult | null>(null);
  const [csv, setCSV] = useState("");
  const [fileError, setFileError] = useState("");
  const [source, setSource] = useState("google");
  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    let rows: unknown[];
    if (mode === "csv") {
      const parsed = parseReviewCSV(csv);
      if (!parsed.ok) {
        setPreview(parsed);
        return;
      }
      rows = parsed.rows;
    } else {
      const date = String(form.get("reviewedAt") || "");
      const rating = String(form.get("rating") || "");
      rows = [
        {
          source,
          externalId: String(form.get("externalId") || ""),
          author: String(form.get("author") || ""),
          text: String(form.get("text") || ""),
          rating: rating ? Number(rating) : null,
          reviewedAt: date ? `${date}T12:00:00.000Z` : "",
          url: String(form.get("url") || ""),
        },
      ];
    }
    setPreview(
      parseReviewImport({
        listingId: form.get("listingId"),
        provenance: mode,
        rows,
      }),
    );
  }
  return (
    <Card>
      <section aria-label={w("Review import workspace")}>
        <CardHeader
          title={w("Bring your reviews into TAKATAK")}
          subtitle={w("Review an email notification, record a source review, or import an authorized CSV export.")}
        />
        <CardBody>
          <div
            role="group"
            aria-label={w("Import method")}
            className="flex flex-wrap gap-2"
          >
            {[
              { id: "manual", label: w("Add a review"), icon: ClipboardList },
              { id: "email", label: w("From an email"), icon: Mail },
              { id: "csv", label: w("CSV import"), icon: Upload },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => {
                  fileReadVersion.current++;
                  setMode(id as typeof mode);
                  setPreview(null);
                  setFileError("");
                }}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${mode === id ? "border-[#1565D8] bg-blue-50 text-[#1565D8]" : "border-slate-200 text-slate-600"}`}
              >
                <Icon aria-hidden className="h-4 w-4" />
                {w(label)}
              </button>
            ))}
          </div>
          <p className="mt-4 text-xs leading-6 text-slate-500">
            {mode === "email"
              ? w("Copy only the review fields from a notification you are authorized to use. Do not paste an entire email, mailbox, password or private conversation. This records the review; it does not connect your mailbox.")
              : w("Imports are operator records, not a live API connection. They retain their source and cannot publish replies automatically.")}
          </p>
          {!locations.length ? (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {fr ? "Créez une fiche d’entreprise active dans Fiches locales avant d’importer des avis. Les fiches de démonstration, prévues ou archivées ne reçoivent pas d’importation." : "Create an active business listing in Local Listings before importing reviews. Demo, planned and archived listings cannot receive imports."}
            </p>
          ) : (
            <>
              <form
                onSubmit={prepare}
                onChange={() => setPreview(null)}
                className="mt-4 space-y-4"
              >
                <label className="block text-xs font-medium text-slate-700">
                  {fr ? "Fiche d’entreprise de destination" : "Destination business listing"}
                  <select name="listingId" required className={inputClass}>
                    <option value="">{w("Choose a listing…")}</option>
                    {locations.map((listing) => (
                      <option key={listing.id} value={listing.id}>
                        {listing.name}
                        {listing.city ? ` · ${listing.city}` : ""} ·{" "}
                        {listing.platformName} · {listing.id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </label>
                {mode === "csv" ? (
                  <div className="space-y-3">
                    <label className="block text-xs font-medium text-slate-700">
                      {fr ? "Fichier CSV (jusqu’à 50 avis, 128 Ko)" : "CSV file (up to 50 reviews, 128 KB)"}
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        className={inputClass}
                        onChange={async (event) => {
                          const version = ++fileReadVersion.current;
                          const file = event.target.files?.[0];
                          setPreview(null);
                          setFileError("");
                          setCSV("");
                          if (!file) return;
                          if (file.size > 128 * 1024) {
                            setFileError("CSV must be smaller than 128 KB.");
                            return;
                          }
                          try {
                            const text = await file.text();
                            if (version === fileReadVersion.current)
                              setCSV(text);
                          } catch {
                            if (version === fileReadVersion.current)
                              setFileError("This file could not be read.");
                          }
                        }}
                      />
                    </label>
                    <p className="break-words text-xs leading-6 text-slate-500">
                      {fr ? "Colonnes requises : source, externalId, text, reviewedAt (date et heure ISO). Facultatives : author, rating, url. Les virgules entre guillemets et les commentaires sur plusieurs lignes sont acceptés. Réutilisez les identifiants de source pour éviter les doublons." : "Required columns: source, externalId, text, reviewedAt (ISO date/time). Optional: author, rating, url. Quoted commas and multiline comments are supported. Reuse source IDs to prevent duplicates."}
                    </p>
                    <a
                      href="data:text/csv;charset=utf-8,source%2CexternalId%2Cauthor%2Ctext%2Crating%2CreviewedAt%2Curl%0A"
                      download="takatak-review-import-template.csv"
                      className="text-xs font-semibold text-[#1565D8]"
                    >
                      {fr ? "Télécharger le modèle CSV vide" : "Download blank CSV template"}
                    </a>
                    {fileError && (
                      <p role="alert" className="text-xs text-rose-700">
                        {fileError}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="text-xs font-medium text-slate-700">
                        {fr ? "Plateforme d’avis" : "Review platform"}
                        <select
                          name="source"
                          value={source}
                          onChange={(event) => setSource(event.target.value)}
                          className={inputClass}
                        >
                          {IMPORTABLE_REVIEW_SOURCES.map((id) => (
                            <option key={id} value={id}>
                              {reviewSource(id)?.name || id}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-medium text-slate-700">
                        {fr ? "Identifiant de l’avis à la source" : "Source review ID"}
                        <input
                          name="externalId"
                          required
                          maxLength={256}
                          className={inputClass}
                          placeholder={w("Stable ID from the source or your export")}
                        />
                      </label>
                      <label className="text-xs font-medium text-slate-700">
                        {fr ? "Nom affiché de l’auteur" : "Reviewer display name"}
                        <input
                          name="author"
                          maxLength={120}
                          className={inputClass}
                        />
                      </label>
                      <label className="text-xs font-medium text-slate-700">
                        {fr ? "Date de l’avis" : "Review date"}
                        <input
                          name="reviewedAt"
                          type="date"
                          required
                          className={inputClass}
                        />
                      </label>
                      <label className="text-xs font-medium text-slate-700">
                        {fr ? "Note en étoiles" : "Star rating"}
                        <select
                          name="rating"
                          disabled={
                            source === "facebook" || source === "booking"
                          }
                          className={inputClass}
                        >
                          <option value="">{fr ? "Sans note" : "Not star-rated"}</option>
                          {[5, 4, 3, 2, 1].map((rating) => (
                            <option key={rating} value={rating}>
                              {rating} stars
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-medium text-slate-700">
                        {fr ? "Lien de l’avis à la source (facultatif)" : "Source review link (optional)"}
                        <input
                          name="url"
                          type="url"
                          maxLength={2048}
                          className={inputClass}
                          placeholder="https://…"
                        />
                      </label>
                    </div>
                    <label className="block text-xs font-medium text-slate-700">
                      {fr ? "Texte de l’avis" : "Review text"}
                      <textarea
                        name="text"
                        required
                        rows={4}
                        maxLength={5000}
                        className={inputClass}
                      />
                    </label>
                  </>
                )}
                <button
                  type="submit"
                  disabled={mode === "csv" && (!csv || !!fileError)}
                  className="rounded-lg border border-[#1565D8] px-4 py-2 text-sm font-semibold text-[#1565D8] disabled:opacity-50"
                >
                  {fr ? "Aperçu de l’importation" : "Preview import"}
                </button>
              </form>
              {preview && !preview.ok && (
                <p role="alert" className="mt-4 text-sm text-rose-700">
                  {preview.error}
                </p>
              )}
              {preview?.ok && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {w("Review before saving ·")}{" "}{preview.rows.length}{" "}
                    {preview.rows.length === 1 ? "record" : "records"}
                  </h3>
                  <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto">
                    {preview.rows.map((row, index) => (
                      <li
                        key={`${row.source}-${row.externalId}-${index}`}
                        className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
                      >
                        <p className="font-semibold text-slate-900">
                          {reviewSource(row.source)?.name} ·{" "}
                          {row.author || "Customer"} ·{" "}
                          {row.rating === null
                            ? w("Not star-rated")
                            : `${row.rating}/5`}
                        </p>
                        <p className="mt-1 text-slate-500">
                          {row.reviewedAt.slice(0, 10)} · {row.externalId}
                        </p>
                        <p className="mt-2 whitespace-pre-wrap break-words leading-5 text-slate-700">
                          {row.text}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <CommitImport
                    key={JSON.stringify(preview)}
                    preview={preview}
                  />
                </div>
              )}
            </>
          )}
        </CardBody>
      </section>
    </Card>
  );
}
